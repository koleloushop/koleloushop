import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { pickTranslation } from '../../common/i18n';
import { paged, PageQuery, paging } from '../../common/pagination';
import { PrismaService } from '../../prisma/prisma.service';
import { NotifyService } from '../core/notify.service';
import { SettingsService } from '../core/settings.service';
import { clearanceFor } from './clearance';

type Tx = Prisma.TransactionClient;

@Injectable()
export class InventoryService {
  constructor(private readonly db: PrismaService, private readonly notify: NotifyService, private readonly settings: SettingsService) {}

  /** Toute variation de stock passe ici et laisse une trace. */
  async move(tx: Tx, variantId: string, delta: number, reason: string, reference?: string, userId?: string) {
    const v = await tx.variant.update({ where: { id: variantId }, data: { stock: { increment: delta } } });
    await tx.stockMovement.create({ data: { variantId, delta, after: v.stock, reason, reference, userId } });
    return v;
  }

  /** Vente : les lots qui expirent en premier partent en premier. */
  async consumeLots(tx: Tx, variantId: string, quantity: number) {
    const lots = await tx.lot.findMany({ where: { variantId, quantity: { gt: 0 } }, orderBy: [{ expiresAt: { sort: 'asc', nulls: 'last' } }, { receivedAt: 'asc' }] });
    let rest = quantity;
    for (const lot of lots) {
      if (rest <= 0) break;
      const take = Math.min(rest, lot.quantity);
      await tx.lot.update({ where: { id: lot.id }, data: { quantity: { decrement: take } } });
      rest -= take;
    }
  }

  async warnLowStock(variantIds: string[]) {
    const rows = await this.db.variant.findMany({ where: { id: { in: variantIds }, trackStock: true }, include: { product: { include: { translations: true } } } });
    for (const v of rows) {
      const left = v.stock - v.reserved;
      if (left > v.lowStockAt) continue;
      const name = pickTranslation(v.product.translations, 'fr')?.name ?? v.sku;
      await this.notify.staff('admin.low_stock', { vars: { product: `${name} (${v.sku})`, stock: Math.max(0, left) }, path: '/admin/inventory' });
    }
  }

  async overview(q: PageQuery, filter?: string) {
    const where: Prisma.VariantWhereInput = {
      deletedAt: null, product: { deletedAt: null }, trackStock: true,
      OR: q.q ? [{ sku: { contains: q.q, mode: 'insensitive' } }, { barcode: q.q }, { product: { translations: { some: { name: { contains: q.q, mode: 'insensitive' } } } } }] : undefined,
    };
    if (filter === 'out') where.stock = { lte: this.db.variant.fields.reserved };
    if (filter === 'low') where.id = { in: (await this.db.$queryRaw<{ id: string }[]>`SELECT id FROM "Variant" WHERE "trackStock" AND "deletedAt" IS NULL AND stock - reserved <= "lowStockAt"`).map((r) => r.id) };
    const [rows, total] = await Promise.all([
      this.db.variant.findMany({ where, include: { product: { include: { translations: true } }, lots: { where: { quantity: { gt: 0 } }, orderBy: { expiresAt: 'asc' } } }, orderBy: { stock: 'asc' }, ...paging(q) }),
      this.db.variant.count({ where }),
    ]);
    return paged(rows.map((v) => ({
      variantId: v.id, productId: v.productId, sku: v.sku, barcode: v.barcode, name: pickTranslation(v.product.translations, 'fr')?.name, options: v.options,
      stock: v.stock, reserved: v.reserved, available: v.stock - v.reserved, lowStockAt: v.lowStockAt, nextExpiry: v.lots.find((l) => l.expiresAt)?.expiresAt ?? null,
      stockValueCents: (v.costCents ?? 0) * v.stock,
    })), total, q);
  }

  private async variant(id: string) {
    const v = await this.db.variant.findFirst({ where: { id, deletedAt: null } });
    if (!v) throw new NotFoundException('Variante introuvable');
    return v;
  }

  async adjust(variantId: string, delta: number, reason: string, userId: string) {
    const v = await this.variant(variantId);
    if (v.stock + delta < v.reserved) throw new BadRequestException('Impossible : des unites sont reservees par des paiements en cours');
    const out = await this.db.$transaction((tx) => this.move(tx, variantId, delta, reason, undefined, userId));
    await this.warnLowStock([variantId]);
    return out;
  }

  /** Inventaire : on saisit la quantite reellement comptee. */
  async count(items: { variantId?: string; code?: string; counted: number }[], userId: string) {
    const results = [];
    for (const item of items) {
      const v = await this.db.variant.findFirst({ where: { deletedAt: null, ...(item.variantId ? { id: item.variantId } : { OR: [{ barcode: item.code ?? '' }, { sku: item.code ?? '' }] }) } });
      if (!v) {
        results.push({ ...item, found: false });
        continue;
      }
      const delta = item.counted - v.stock;
      if (delta) await this.db.$transaction((tx) => this.move(tx, v.id, delta, 'count', undefined, userId));
      results.push({ variantId: v.id, sku: v.sku, found: true, before: v.stock, counted: item.counted, delta });
    }
    return results;
  }

  async receive(d: { variantId: string; code: string; quantity: number; supplierId?: string; expiresAt?: string; unitCostCents?: number }, userId: string) {
    await this.variant(d.variantId);
    const rules = await this.settings.get('inventory');
    const expiresAt = d.expiresAt ? new Date(d.expiresAt) : null;
    const lot = await this.db.$transaction(async (tx) => {
      const created = await tx.lot.create({ data: { variantId: d.variantId, supplierId: d.supplierId || null, code: d.code, quantity: d.quantity, expiresAt, clearancePct: rules.clearanceEnabled ? clearanceFor(expiresAt, rules.clearanceRules) : 0 } });
      await this.move(tx, d.variantId, d.quantity, 'reception', d.code, userId);
      if (d.unitCostCents !== undefined) await tx.variant.update({ where: { id: d.variantId }, data: { costCents: d.unitCostCents } });
      return created;
    });
    return lot;
  }

  movements(variantId: string) {
    return this.db.stockMovement.findMany({ where: { variantId }, orderBy: { createdAt: 'desc' }, take: 200 });
  }

  async expiring(days = 120) {
    const rows = await this.db.lot.findMany({
      where: { quantity: { gt: 0 }, expiresAt: { lte: new Date(Date.now() + days * 86_400_000) } },
      include: { supplier: true, variant: { include: { product: { include: { translations: true } } } } }, orderBy: { expiresAt: 'asc' }, take: 500,
    });
    return rows.map((l) => ({ id: l.id, code: l.code, quantity: l.quantity, expiresAt: l.expiresAt, expired: l.expiresAt! < new Date(), clearancePct: l.clearancePct, sku: l.variant.sku, productId: l.variant.productId, name: pickTranslation(l.variant.product.translations, 'fr')?.name, supplier: l.supplier?.name ?? null }));
  }

  /** Remise automatique selon le temps restant avant expiration. */
  async applyClearance() {
    const rules = await this.settings.get('inventory');
    const lots = await this.db.lot.findMany({ where: { quantity: { gt: 0 }, expiresAt: { not: null } } });
    let changed = 0;
    for (const lot of lots) {
      const pct = rules.clearanceEnabled ? clearanceFor(lot.expiresAt, rules.clearanceRules) : 0;
      if (pct !== lot.clearancePct) {
        await this.db.lot.update({ where: { id: lot.id }, data: { clearancePct: pct } });
        changed++;
      }
    }
    return changed;
  }
}
