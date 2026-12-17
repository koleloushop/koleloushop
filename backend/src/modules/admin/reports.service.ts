import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { stringify } from 'csv-stringify/sync';
import { pickTranslation } from '../../common/i18n';
import { asObject } from '../../common/json';
import { env } from '../../config/env';
import { PrismaService } from '../../prisma/prisma.service';
import { safeCell } from '../catalog/import.service';
import { SettingsService } from '../core/settings.service';
import { TO_SHIP } from '../orders/orders.service';
import { PaymentsService } from '../orders/payments.service';

export const TZ = 'America/New_York';
const DAY = 86_400_000;

/** Debut de journee dans le fuseau de la boutique. */
export function startOfDay(date = new Date(), timeZone = TZ) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(date).map((p) => [p.type, p.value]));
  return new Date(date.getTime() - ((+parts.hour * 3600 + +parts.minute * 60 + +parts.second) * 1000 + date.getMilliseconds()));
}

export const csv = (rows: Record<string, unknown>[]) => '﻿' + stringify(rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, safeCell(v)]))), { header: true });

@Injectable()
export class ReportsService {
  constructor(private readonly db: PrismaService, private readonly settings: SettingsService, private readonly payments: PaymentsService) {}

  private paid(from: Date, to = new Date()): Prisma.OrderWhereInput {
    return { paidAt: { gte: from, lte: to }, status: { notIn: ['CANCELLED'] } };
  }

  private async totals(from: Date, to = new Date()) {
    const a = await this.db.order.aggregate({ where: this.paid(from, to), _sum: { totalCents: true, giftCardCents: true, refundedCents: true }, _count: true });
    const sales = (a._sum.totalCents ?? 0) + (a._sum.giftCardCents ?? 0) - (a._sum.refundedCents ?? 0);
    return { orders: a._count, salesCents: sales, averageCents: a._count ? Math.round(sales / a._count) : 0 };
  }

  private daily(from: Date, to: Date) {
    return this.db.$queryRaw<{ day: string; orders: number; cents: number }[]>`
      SELECT to_char(("paidAt" AT TIME ZONE 'UTC') AT TIME ZONE ${TZ}, 'YYYY-MM-DD') AS day, COUNT(*)::int AS orders,
             SUM("totalCents" + "giftCardCents" - "refundedCents")::int AS cents
      FROM "Order" WHERE "paidAt" >= ${from} AND "paidAt" <= ${to} AND status <> 'CANCELLED'
      GROUP BY 1 ORDER BY 1`;
  }

  async dashboard(days: number) {
    const today = startOfDay();
    const from = new Date(today.getTime() - (days - 1) * DAY);
    const monthStart = new Date(today.getTime() - (Number(new Intl.DateTimeFormat('en-US', { timeZone: TZ, day: 'numeric' }).format(new Date())) - 1) * DAY);
    const [t, week, period, previous, month, series, toShip, late, unread, returns, reviews, low, expiring, recent, top, customers, searches, goal] = await Promise.all([
      this.totals(today), this.totals(new Date(today.getTime() - 6 * DAY)), this.totals(from), this.totals(new Date(from.getTime() - days * DAY), from), this.totals(monthStart),
      this.daily(from, new Date()),
      this.db.order.count({ where: { status: { in: TO_SHIP } } }),
      this.db.order.count({ where: { status: { in: TO_SHIP }, promisedShipAt: { lt: new Date() } } }),
      this.db.conversation.count({ where: { unreadByStaff: true } }),
      this.db.returnRequest.count({ where: { status: { in: ['REQUESTED', 'RECEIVED'] } } }),
      this.db.review.count({ where: { status: 'pending' } }),
      this.db.$queryRaw<{ n: number }[]>`SELECT COUNT(*)::int AS n FROM "Variant" v JOIN "Product" p ON p.id = v."productId" WHERE v."trackStock" AND v."deletedAt" IS NULL AND p."deletedAt" IS NULL AND v.stock - v.reserved <= v."lowStockAt"`,
      this.db.lot.count({ where: { quantity: { gt: 0 }, expiresAt: { lte: new Date(Date.now() + 90 * DAY) } } }),
      this.db.order.findMany({ where: { paidAt: { not: null } }, orderBy: { paidAt: 'desc' }, take: 8, select: { id: true, number: true, status: true, totalCents: true, paidAt: true, email: true, shippingAddress: true } }),
      this.topProducts(from, new Date(), 6),
      this.db.user.count({ where: { isStaff: false, createdAt: { gte: from } } }),
      this.db.searchLog.groupBy({ by: ['query'], where: { results: 0, createdAt: { gte: from } }, _count: true, orderBy: { _count: { query: 'desc' } }, take: 8 }),
      this.settings.get('dashboard'),
    ]);
    const byDay = new Map(series.map((s) => [s.day, s]));
    const format = new Intl.DateTimeFormat('en-CA', { timeZone: TZ });
    return {
      today: t, week, period, previous, month,
      goal: { targetCents: goal.monthlyGoalCents, percent: goal.monthlyGoalCents ? Math.round((month.salesCents / goal.monthlyGoalCents) * 100) : 0 },
      series: Array.from({ length: days }, (_, i) => { const day = format.format(new Date(from.getTime() + i * DAY + DAY / 2)); return byDay.get(day) ?? { day, orders: 0, cents: 0 }; }),
      todo: { toShip, late, unreadMessages: unread, returns, pendingReviews: reviews, lowStock: low[0]?.n ?? 0, expiringLots: expiring },
      recentOrders: recent.map((o) => ({ ...o, shippingAddress: undefined, customer: `${asObject(o.shippingAddress).firstName} ${asObject(o.shippingAddress).lastName}`, state: asObject(o.shippingAddress).state })),
      topProducts: top, newCustomers: customers,
      searchesWithoutResult: searches.map((s) => ({ query: s.query, count: s._count })),
    };
  }

  /** Bilan de la semaine ecoulee (7 jours pleins avant aujourd'hui) comparee a la precedente, pour l'e-mail du lundi. */
  async weeklySummary() {
    const today = startOfDay();
    const noon = DAY / 2; // midi : evite tout decalage lors d'un changement d'heure
    const from = startOfDay(new Date(today.getTime() - 7 * DAY + noon));
    const prevFrom = startOfDay(new Date(today.getTime() - 14 * DAY + noon));
    const to = new Date(today.getTime() - 1);
    const [current, previous, top, toShip, customers] = await Promise.all([
      this.totals(from, to), this.totals(prevFrom, new Date(from.getTime() - 1)), this.topProducts(from, to, 1),
      this.db.order.count({ where: { status: { in: TO_SHIP } } }),
      this.db.user.count({ where: { isStaff: false, createdAt: { gte: from, lte: to } } }),
    ]);
    return { from, lastDay: new Date(today.getTime() - noon), current, previous, best: top[0] ?? null, toShip, newCustomers: customers };
  }

  topProducts(from: Date, to: Date, limit: number) {
    return this.db.$queryRaw<{ productId: string; name: string; units: number; cents: number; costCents: number }[]>`
      SELECT i."productId", MAX(i.name) AS name, SUM(i.quantity)::int AS units,
             SUM(i."unitPriceCents" * i.quantity - i."discountCents")::int AS cents,
             SUM(COALESCE(i."costCents", 0) * i.quantity)::int AS "costCents"
      FROM "OrderItem" i JOIN "Order" o ON o.id = i."orderId"
      WHERE o."paidAt" >= ${from} AND o."paidAt" <= ${to} AND o.status NOT IN ('CANCELLED', 'REFUNDED')
      GROUP BY i."productId" ORDER BY cents DESC LIMIT ${limit}`;
  }

  async sales(from: Date, to: Date, group: string) {
    if (group === 'product') return this.topProducts(from, to, 1000);
    if (group === 'category') {
      const rows = await this.db.$queryRaw<{ categoryId: string; units: number; cents: number }[]>`
        SELECT pc."categoryId", SUM(i.quantity)::int AS units, SUM(i."unitPriceCents" * i.quantity - i."discountCents")::int AS cents
        FROM "OrderItem" i JOIN "Order" o ON o.id = i."orderId"
        JOIN LATERAL (SELECT "categoryId" FROM "ProductCategory" WHERE "productId" = i."productId" ORDER BY position LIMIT 1) pc ON TRUE
        WHERE o."paidAt" >= ${from} AND o."paidAt" <= ${to} AND o.status NOT IN ('CANCELLED', 'REFUNDED')
        GROUP BY 1 ORDER BY cents DESC`;
      const names = await this.db.categoryTranslation.findMany({ where: { categoryId: { in: rows.map((r) => r.categoryId) } } });
      return rows.map((r) => ({ ...r, name: pickTranslation(names.filter((n) => n.categoryId === r.categoryId), 'fr')?.name }));
    }
    if (group === 'state') {
      return this.db.$queryRaw`
        SELECT "shippingAddress"->>'state' AS state, COUNT(*)::int AS orders, SUM("totalCents" + "giftCardCents" - "refundedCents")::int AS cents
        FROM "Order" WHERE "paidAt" >= ${from} AND "paidAt" <= ${to} AND status <> 'CANCELLED' GROUP BY 1 ORDER BY cents DESC`;
    }
    return this.daily(from, to);
  }

  /** Taxes collectees par Etat et suivi des seuils declenchant une obligation fiscale (12 mois glissants). */
  async taxes(from: Date, to: Date) {
    const query = (a: Date, b: Date) => this.db.$queryRaw<{ state: string; orders: number; salesCents: number; taxCents: number }[]>`
      SELECT "shippingAddress"->>'state' AS state, COUNT(*)::int AS orders,
             SUM("subtotalCents" - "discountCents" + "shippingCents")::int AS "salesCents", SUM("taxCents")::int AS "taxCents"
      FROM "Order" WHERE "paidAt" >= ${a} AND "paidAt" <= ${b} AND status NOT IN ('CANCELLED', 'REFUNDED') GROUP BY 1 ORDER BY 1`;
    const [period, year, rates, shipping] = await Promise.all([query(from, to), query(new Date(Date.now() - 365 * DAY), new Date()), this.db.taxRate.findMany(), this.settings.get('shipping')]);
    const alerts = rates.filter((r) => r.thresholdCents && r.state !== shipping.originState).map((r) => {
      const sold = year.find((y) => y.state === r.state)?.salesCents ?? 0;
      return { state: r.state, soldCents: sold, thresholdCents: r.thresholdCents!, percent: Math.round((sold / r.thresholdCents!) * 100), collecting: r.isActive };
    }).filter((a) => a.percent >= 70 && !a.collecting);
    return { period, alerts };
  }

  async accounting(from: Date, to: Date) {
    const orders = await this.db.order.findMany({ where: { paidAt: { gte: from, lte: to } }, include: { payments: { where: { status: { in: ['SUCCEEDED', 'DISPUTED'] } } } }, orderBy: { paidAt: 'asc' }, take: 50000 });
    const d = (c: number) => (c / 100).toFixed(2);
    return csv(orders.map((o) => ({
      date: o.paidAt!.toISOString().slice(0, 10), order: o.number, status: o.status, email: o.email, state: asObject(o.shippingAddress).state,
      subtotal: d(o.subtotalCents), discount: d(o.discountCents), shipping: d(o.shippingCents), tax: d(o.taxCents), gift_card: d(o.giftCardCents), charged: d(o.totalCents), refunded: d(o.refundedCents),
      provider: o.payments[0]?.provider ?? '', payment_reference: o.payments[0]?.providerRef ?? '',
    })));
  }

  /** Liste de mise en service : ce qu'il reste a regler avant d'ouvrir la boutique. */
  async setup(userId: string) {
    const e = env();
    const [store, returns, providers, taxes, legal, products, demo, me, zones] = await Promise.all([
      this.settings.get('store'), this.settings.get('returns'), this.payments.available(),
      this.db.taxRate.count({ where: { isActive: true } }),
      this.db.page.count({ where: { type: 'legal', status: 'published' } }),
      this.db.product.count({ where: { status: 'PUBLISHED', isDemo: false, deletedAt: null } }),
      this.db.product.count({ where: { isDemo: true, deletedAt: null } }),
      this.db.user.findUniqueOrThrow({ where: { id: userId } }),
      this.db.shippingRate.count({ where: { isActive: true } }),
    ]);
    const steps = [
      { key: 'address', label: 'Adresse postale de la boutique', done: !/completer/i.test(String(store.postalAddress)) && !!store.postalAddress },
      { key: 'logo', label: 'Logo', done: !!store.logoUrl },
      { key: 'returns', label: 'Adresse de retour', done: !!returns.address },
      { key: 'products', label: 'Au moins un produit publie', done: products > 0 },
      { key: 'demo', label: 'Produits de demonstration retires', done: demo === 0 },
      { key: 'shipping', label: 'Tarifs de livraison', done: zones > 0 },
      { key: 'taxes', label: 'Taxe de vente activee pour votre Etat', done: taxes > 0 },
      { key: 'payments', label: 'Paiement reel (Stripe ou PayPal)', done: providers.some((p) => p !== 'fake') },
      { key: 'mail', label: 'Envoi des e-mails', done: e.MAIL_DRIVER !== 'console' },
      { key: 'push', label: 'Notifications push', done: !!e.VAPID_PUBLIC_KEY },
      { key: 'legal', label: 'Pages legales relues et publiees', done: legal >= 4 },
      { key: '2fa', label: 'Double authentification', done: !!me.twoFactorEnabledAt },
    ];
    return { done: steps.filter((s) => s.done).length, total: steps.length, steps };
  }
}
