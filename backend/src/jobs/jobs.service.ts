import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { formatDate, formatMoney, pickTranslation } from '../common/i18n';
import { env } from '../config/env';
import { PrismaService } from '../prisma/prisma.service';
import { ReportsService, startOfDay, TZ } from '../modules/admin/reports.service';
import { CartService } from '../modules/cart/cart.service';
import { ProductsService } from '../modules/catalog/products.service';
import { available } from '../modules/catalog/storefront.service';
import { NotifyService } from '../modules/core/notify.service';
import { QueueService } from '../modules/core/queue.service';
import { SettingsService } from '../modules/core/settings.service';
import { InventoryService } from '../modules/inventory/inventory.service';
import { MarketingService } from '../modules/marketing/marketing.service';
import { LifecycleService } from '../modules/orders/lifecycle.service';
import { TO_SHIP } from '../modules/orders/orders.service';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

export const JOB_NAMES = ['release-reservations', 'publish', 'campaigns', 'abandoned-carts', 'review-requests', 'back-in-stock', 'price-drops', 'unshipped', 'daily-summary', 'clearance', 'compliance', 'cleanup'] as const;
export type JobName = (typeof JOB_NAMES)[number];

/**
 * Taches automatiques. Chaque execution prend un verrou en base : meme avec plusieurs
 * instances, un message n'est envoye qu'une fois.
 */
@Injectable()
export class JobsService implements OnModuleInit {
  private readonly logger = new Logger('Jobs');

  constructor(
    private readonly db: PrismaService, private readonly queue: QueueService, private readonly lifecycle: LifecycleService, private readonly products: ProductsService,
    private readonly marketing: MarketingService, private readonly notify: NotifyService, private readonly settings: SettingsService,
    private readonly inventory: InventoryService, private readonly carts: CartService, private readonly reports: ReportsService,
  ) {}

  onModuleInit() {
    if (this.active) this.queue.startWorker();
  }

  private get active() {
    if (env().NODE_ENV === 'test') return false;
    return process.env.KLS_ROLE === 'worker' || env().RUN_JOBS_IN_API;
  }

  private async once(key: string) {
    return this.db.processedEvent.create({ data: { id: `cron:${key}`, source: 'cron' } }).then(() => true, () => false);
  }

  private async scheduled(name: JobName, slotMs: number) {
    if (!this.active) return;
    if (!(await this.once(`${name}:${Math.floor(Date.now() / slotMs)}`))) return;
    await this.run(name).catch((e) => this.logger.error(`${name} : ${(e as Error).message}`));
  }

  @Cron('0 * * * * *') async everyMinute() {
    for (const n of ['release-reservations', 'publish', 'campaigns'] as const) await this.scheduled(n, 60_000);
  }

  @Cron('0 10 * * * *') async everyHour() {
    for (const n of ['abandoned-carts', 'review-requests', 'back-in-stock', 'price-drops', 'unshipped', 'daily-summary'] as const) await this.scheduled(n, HOUR);
  }

  @Cron('0 20 3 * * *', { timeZone: TZ }) async everyNight() {
    for (const n of ['clearance', 'compliance', 'cleanup'] as const) await this.scheduled(n, DAY);
  }

  async run(name: JobName): Promise<{ job: JobName; handled: number }> {
    const work: Record<JobName, () => Promise<number>> = {
      'release-reservations': () => this.lifecycle.releaseExpired(),
      publish: () => this.publish(),
      campaigns: () => this.campaigns(),
      'abandoned-carts': () => this.abandonedCarts(),
      'review-requests': () => this.reviewRequests(),
      'back-in-stock': () => this.backInStock(),
      'price-drops': () => this.priceDrops(),
      unshipped: () => this.unshipped(),
      'daily-summary': () => this.dailySummary(),
      clearance: () => this.inventory.applyClearance(),
      compliance: () => this.compliance(),
      cleanup: () => this.cleanup(),
    };
    return { job: name, handled: await work[name]() };
  }

  private async publish() {
    const products = await this.products.publishScheduled();
    const pages = await this.db.page.updateMany({ where: { status: 'scheduled', publishAt: { lte: new Date() }, deletedAt: null }, data: { status: 'published' } });
    return products + pages.count;
  }

  private async campaigns() {
    const due = await this.db.campaign.findMany({ where: { status: 'scheduled', scheduledAt: { lte: new Date() } } });
    for (const c of due) await this.marketing.send(c.id);
    return due.length;
  }

  private async abandonedCarts() {
    if (!(await this.settings.enabled('abandoned_cart'))) return 0;
    const hours = Number((await this.settings.get('notifications')).abandonedCartHours) || 24;
    const carts = await this.db.cart.findMany({
      where: { convertedAt: null, remindedAt: null, items: { some: {} }, updatedAt: { lte: new Date(Date.now() - hours * HOUR), gte: new Date(Date.now() - 7 * DAY) }, OR: [{ userId: { not: null } }, { email: { not: null } }] },
      take: 100,
    });
    let sent = 0;
    for (const cart of carts) {
      const claimed = await this.db.cart.updateMany({ where: { id: cart.id, remindedAt: null }, data: { remindedAt: new Date(), updatedAt: cart.updatedAt } });
      if (!claimed.count) continue;
      const view = await this.carts.view(cart, cart.locale);
      if (!view.count) continue;
      await this.notify.send('cart.abandoned', { userId: cart.userId, email: cart.email, locale: cart.locale, path: '/cart', vars: { items: view.items.filter((i) => i.quantity > 0).map((i) => i.name).slice(0, 4).join(', ') } });
      sent++;
    }
    return sent;
  }

  /** Demande d'avis 5 a 12 jours apres la livraison, une seule fois par commande, aux clientes avec compte. */
  private async reviewRequests() {
    if (!(await this.settings.enabled('reviews'))) return 0;
    const orders = await this.db.order.findMany({
      where: { status: 'DELIVERED', userId: { not: null }, deliveredAt: { lte: new Date(Date.now() - 5 * DAY), gte: new Date(Date.now() - 12 * DAY) } },
      take: 100,
    });
    let sent = 0;
    for (const o of orders) {
      if (!(await this.once(`review-request:${o.id}`))) continue;
      await this.lifecycle.notifyCustomer(o, 'review.request');
      sent++;
    }
    return sent;
  }

  private async backInStock() {
    if (!(await this.settings.enabled('stock_alerts'))) return 0;
    const alerts = await this.db.stockAlert.findMany({ where: { notifiedAt: null }, include: { user: true, variant: { include: { product: { include: { translations: true } } } } }, orderBy: { createdAt: 'asc' }, take: 500 });
    let sent = 0;
    for (const a of alerts) {
      const p = a.variant.product;
      if (p.status !== 'PUBLISHED' || p.deletedAt || a.variant.deletedAt || !a.variant.isActive || available(a.variant) <= 0) continue;
      const claimed = await this.db.stockAlert.updateMany({ where: { userId: a.userId, variantId: a.variantId, notifiedAt: null }, data: { notifiedAt: new Date() } });
      if (!claimed.count) continue;
      const t = pickTranslation(p.translations, a.user.locale)!;
      await this.notify.send('stock.back', { userId: a.userId, path: `/products/${t.slug}`, vars: { product: t.name } });
      sent++;
    }
    return sent;
  }

  private async priceDrops() {
    if (!(await this.settings.enabled('wishlist'))) return 0;
    const items = await this.db.wishlistItem.findMany({ where: { product: { status: 'PUBLISHED', deletedAt: null }, priceAtAddCents: { gt: 0 } }, include: { user: true, product: { include: { translations: true } } }, take: 5000 });
    let sent = 0;
    for (const w of items) {
      const price = w.product.minPriceCents;
      // seulement une vraie baisse (au moins 5 %)
      if (!price || price > w.priceAtAddCents * 0.95) continue;
      const claimed = await this.db.wishlistItem.updateMany({ where: { userId: w.userId, productId: w.productId, priceAtAddCents: w.priceAtAddCents }, data: { priceAtAddCents: price } });
      if (!claimed.count) continue;
      const t = pickTranslation(w.product.translations, w.user.locale)!;
      await this.notify.send('price.drop', { userId: w.userId, path: `/products/${t.slug}`, vars: { product: t.name, price: formatMoney(price, w.user.locale) } });
      sent++;
    }
    return sent;
  }

  private async unshipped() {
    const hours = Number((await this.settings.get('notifications')).unshippedAlertHours) || 24;
    const orders = await this.db.order.findMany({ where: { status: { in: TO_SHIP }, promisedShipAt: { lte: new Date(Date.now() + hours * HOUR) } }, orderBy: { promisedShipAt: 'asc' }, take: 50 });
    if (!orders.length) return 0;
    // une seule alerte par jour pour ne pas harceler la vendeuse
    if (!(await this.once(`unshipped-alert:${startOfDay().toISOString()}`))) return 0;
    await this.notify.staff('admin.unshipped', { path: '/admin/orders?toShip=true', vars: { count: orders.length, numbers: orders.slice(0, 10).map((o) => o.number).join(', ') } });
    return orders.length;
  }

  /** Bilan hebdomadaire : envoye une fois par semaine, le jour et a l'heure choisis (lundi 8 h par defaut), heure de la boutique. */
  private async dailySummary() {
    const cfg = await this.settings.get('notifications');
    const day = Math.min(7, Math.max(1, Number(cfg.weeklySummaryDay ?? 1))); // 1 = lundi ... 7 = dimanche
    const target = Math.min(23, Math.max(0, Number(cfg.weeklySummaryHour ?? 8)));
    const now = new Date();
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'short', hour: '2-digit', hourCycle: 'h23' }).formatToParts(now).map((p) => [p.type, p.value]));
    const weekday = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(parts.weekday) + 1;
    if (weekday !== day || Number(parts.hour) < target || !(await this.once(`summary:week:${startOfDay().toISOString()}`))) return 0;
    const w = await this.reports.weeklySummary();
    const evolution = w.previous.salesCents > 0 ? Math.round(((w.current.salesCents - w.previous.salesCents) / w.previous.salesCents) * 100) : null;
    const period = `${formatDate(w.from, 'fr')} – ${formatDate(w.lastDay, 'fr')}`;
    await this.notify.staff('admin.daily_summary', {
      path: '/admin',
      vars: {
        date: period, period, orders: w.current.orders, sales: formatMoney(w.current.salesCents, 'fr'), toShip: w.toShip,
        average: formatMoney(w.current.averageCents, 'fr'),
        evolution: evolution === null ? '—' : `${evolution > 0 ? '+' : ''}${evolution} %`,
        previousSales: formatMoney(w.previous.salesCents, 'fr'),
        best: w.best ? `${w.best.name} (${w.best.units})` : '—',
        newCustomers: w.newCustomers,
      },
    });
    return 1;
  }

  private async compliance() {
    const due = await this.db.product.findMany({ where: { deletedAt: null, complianceDueAt: { lte: new Date(Date.now() + 30 * DAY) } }, include: { translations: true }, take: 100 });
    if (!due.length || !(await this.once(`compliance:${Math.floor(Date.now() / (7 * DAY))}`))) return 0;
    await this.notify.staff('admin.compliance_due', { path: '/admin/products', vars: { products: due.map((p) => pickTranslation(p.translations, 'fr')?.name).slice(0, 10).join(', ') } });
    return due.length;
  }

  private async cleanup() {
    const before = (days: number) => new Date(Date.now() - days * DAY);
    const results = await Promise.all([
      this.db.processedEvent.deleteMany({ where: { source: 'cron', createdAt: { lt: before(14) } } }),
      this.db.idempotencyKey.deleteMany({ where: { createdAt: { lt: before(7) } } }),
      this.db.verificationToken.deleteMany({ where: { expiresAt: { lt: before(7) } } }),
      this.db.session.deleteMany({ where: { OR: [{ expiresAt: { lt: before(7) } }, { revokedAt: { lt: before(30) } }] } }),
      this.db.cart.deleteMany({ where: { userId: null, convertedAt: null, updatedAt: { lt: before(60) } } }),
      this.db.searchLog.deleteMany({ where: { createdAt: { lt: before(180) } } }),
    ]);
    return results.reduce((n, r) => n + r.count, 0);
  }
}
