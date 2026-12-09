import { Injectable, NotFoundException } from '@nestjs/common';
import { OrderStatus, Prisma } from '@prisma/client';
import { paged, PageQuery, paging } from '../../common/pagination';
import { PrismaService } from '../../prisma/prisma.service';
import { SettingsService } from '../core/settings.service';
import { LifecycleService } from './lifecycle.service';
import { customerOrder, isSimulated, orderInclude } from './order.view';
import { packingSlips, PdfStore } from './pdf';
import { remaining } from './shipments.service';

export const TO_SHIP: OrderStatus[] = ['PAID', 'PREPARING', 'PARTIALLY_SHIPPED'];

@Injectable()
export class OrdersService {
  constructor(private readonly db: PrismaService, private readonly lifecycle: LifecycleService, private readonly settings: SettingsService) {}

  async mine(userId: string, q: PageQuery) {
    const where: Prisma.OrderWhereInput = { userId, OR: [{ paidAt: { not: null } }, { status: 'PENDING_PAYMENT' }] };
    const [rows, total] = await Promise.all([this.db.order.findMany({ where, include: orderInclude, orderBy: { createdAt: 'desc' }, ...paging(q) }), this.db.order.count({ where })]);
    return paged(rows.map(customerOrder), total, q);
  }

  /**
   * Historique des transactions du client : paiements (réussis, refusés, en cours) et remboursements,
   * du plus récent au plus ancien, avec les totaux. Jamais d'identifiant chez le prestataire.
   */
  async transactions(userId: string) {
    const [payments, refunds] = await Promise.all([
      this.db.payment.findMany({ where: { order: { userId } }, include: { order: { select: { id: true, number: true, status: true } } }, orderBy: { updatedAt: 'desc' }, take: 200 }),
      this.db.refund.findMany({ where: { order: { userId } }, include: { order: { select: { id: true, number: true, payments: { where: { status: 'SUCCEEDED' }, select: { provider: true, method: true }, take: 1 } } } }, orderBy: { createdAt: 'desc' }, take: 200 }),
    ]);
    const items = [
      // une tentative restée « en cours » n'est montrée que si la commande attend encore son paiement
      ...payments.filter((p) => p.status !== 'PENDING' || p.order.status === 'PENDING_PAYMENT').map((p) => ({
        id: p.id, kind: 'payment' as const, orderId: p.order.id, orderNumber: p.order.number, provider: p.provider, method: p.method,
        status: p.status, amountCents: p.amountCents, at: p.updatedAt, simulated: p.provider === 'fake',
      })),
      ...refunds.map((r) => ({
        id: r.id, kind: 'refund' as const, orderId: r.order.id, orderNumber: r.order.number, provider: r.order.payments[0]?.provider ?? null, method: r.order.payments[0]?.method ?? null,
        status: r.status === 'succeeded' ? 'SUCCEEDED' : r.status === 'failed' ? 'FAILED' : 'PENDING', amountCents: r.amountCents, at: r.createdAt, simulated: r.order.payments[0]?.provider === 'fake',
      })),
    ].sort((a, b) => +b.at - +a.at);
    const ok = (k: string) => items.filter((i) => i.kind === k && i.status === 'SUCCEEDED').reduce((n, i) => n + i.amountCents, 0);
    return { items, totals: { paidCents: ok('payment'), refundedCents: ok('refund'), count: items.length, failed: items.filter((i) => i.status === 'FAILED').length } };
  }

  /** Controle d'acces : un client ne voit que ses propres commandes. */
  async owned(id: string, userId: string) {
    const o = await this.db.order.findFirst({ where: { id, userId }, include: orderInclude });
    if (!o) throw new NotFoundException('Commande introuvable');
    return o;
  }

  async byAccessToken(token: string) {
    const o = await this.db.order.findUnique({ where: { accessToken: token }, include: orderInclude });
    if (!o) throw new NotFoundException('Commande introuvable');
    return customerOrder(o);
  }

  async lookup(number: string, email: string) {
    const o = await this.db.order.findFirst({ where: { number: number.trim().toUpperCase(), email: email.trim().toLowerCase() }, include: orderInclude });
    if (!o) throw new NotFoundException('Aucune commande ne correspond');
    const view = customerOrder(o);
    // sans compte, on ne redonne pas l'adresse complete
    return { number: view.number, status: view.status, timeline: view.timeline, shipments: view.shipments, promisedShipAt: view.promisedShipAt };
  }

  where(f: { status?: string; q?: string; from?: string; to?: string; late?: string; toShip?: string }): Prisma.OrderWhereInput {
    const q = f.q?.trim();
    const date = (v?: string) => (v && !Number.isNaN(Date.parse(v)) ? new Date(v) : undefined);
    return {
      status: f.toShip ? { in: TO_SHIP } : f.status && f.status in OrderStatus ? (f.status as OrderStatus) : undefined,
      createdAt: date(f.from) || date(f.to) ? { gte: date(f.from), lte: date(f.to) } : undefined,
      ...(f.late ? { status: { in: TO_SHIP }, promisedShipAt: { lt: new Date() } } : {}),
      OR: q ? [{ number: { contains: q.toUpperCase() } }, { email: { contains: q.toLowerCase() } }, { shippingAddress: { path: ['lastName'], string_contains: q } }, { shipments: { some: { trackingNumber: { contains: q.toUpperCase() } } } }] : undefined,
    };
  }

  async list(q: PageQuery, filters: Record<string, string | undefined>) {
    const where = this.where({ ...filters, q: q.q });
    const [rows, total, counts] = await Promise.all([
      this.db.order.findMany({ where, include: { items: true, shipments: { include: { carrier: true } }, payments: { where: { provider: 'fake', status: 'SUCCEEDED' }, select: { provider: true, status: true } } }, orderBy: { createdAt: 'desc' }, ...paging(q) }),
      this.db.order.count({ where }),
      this.db.order.groupBy({ by: ['status'], _count: true }),
    ]);
    return { ...paged(rows.map(({ payments, ...o }) => ({ ...o, simulated: isSimulated({ payments }) })), total, q), counts: Object.fromEntries(counts.map((c) => [c.status, c._count])) };
  }

  async detail(id: string) {
    const o = await this.lifecycle.get(id);
    const margin = o.items.every((i) => i.costCents !== null) ? o.subtotalCents - o.discountCents - o.items.reduce((n, i) => n + (i.costCents ?? 0) * i.quantity, 0) - o.shipments.reduce((n, s) => n + (s.costCents ?? 0), 0) + o.shippingCents : null;
    const previous = await this.db.order.count({ where: { email: o.email, paidAt: { not: null }, id: { not: id } } });
    return { ...o, accessToken: undefined, toShip: remaining(o), marginCents: margin, previousOrders: previous, simulated: isSimulated(o) };
  }

  async setPreparing(id: string, userId: string) {
    await this.lifecycle.get(id);
    const claimed = await this.db.order.updateMany({ where: { id, status: 'PAID' }, data: { status: 'PREPARING' } });
    if (claimed.count) await this.lifecycle.event(id, 'preparing', '', { userId });
  }

  async slips(ids: string[]) {
    const orders = await this.db.order.findMany({ where: { id: { in: ids } }, include: { items: true }, orderBy: { createdAt: 'asc' } });
    if (!orders.length) throw new NotFoundException();
    return packingSlips(orders, (await this.settings.get('store')) as unknown as PdfStore);
  }
}
