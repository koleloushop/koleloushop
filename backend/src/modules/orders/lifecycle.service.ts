import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Order, Prisma } from '@prisma/client';
import { addBusinessDays } from '../../common/business-days';
import { formatDate, formatMoney } from '../../common/i18n';
import { asObject, json } from '../../common/json';
import { PrismaService } from '../../prisma/prisma.service';
import { NotifyService } from '../core/notify.service';
import { RealtimeGateway } from '../core/realtime.gateway';
import { SettingsService } from '../core/settings.service';
import { InventoryService } from '../inventory/inventory.service';
import { ShippingService } from '../shipping/shipping.service';
import { FullOrder, orderInclude } from './order.view';
import { PaymentsService } from './payments.service';
import { invoicePdf, PdfStore } from './pdf';

type Tx = Prisma.TransactionClient;

export const orderPath = (o: { id: string; userId: string | null; accessToken: string }) => (o.userId ? `/account/orders/${o.id}` : `/orders/${o.accessToken}`);

@Injectable()
export class LifecycleService {
  private readonly logger = new Logger('Orders');

  constructor(
    private readonly db: PrismaService, private readonly payments: PaymentsService, private readonly inventory: InventoryService,
    private readonly notify: NotifyService, private readonly settings: SettingsService, private readonly realtime: RealtimeGateway,
    private readonly shipping: ShippingService,
  ) {}

  async get(id: string): Promise<FullOrder> {
    const o = await this.db.order.findUnique({ where: { id }, include: orderInclude });
    if (!o) throw new NotFoundException('Commande introuvable');
    return o;
  }

  event(orderId: string, type: string, message = '', options: { isPublic?: boolean; userId?: string; data?: unknown; tx?: Tx } = {}) {
    return (options.tx ?? this.db).orderEvent.create({ data: { orderId, type, message, isPublic: options.isPublic ?? true, userId: options.userId, data: json(options.data ?? {}) } });
  }

  async notifyCustomer(order: Order, event: string, vars: Record<string, unknown> = {}, extra: { path?: string; url?: string; attachments?: { filename: string; content: string; contentType: string }[] } = {}) {
    await this.notify.send(event, {
      userId: order.userId, email: order.email, locale: order.locale, path: extra.path ?? orderPath(order), url: extra.url, attachments: extra.attachments,
      vars: { name: asObject(order.shippingAddress).firstName, number: order.number, ...vars },
    });
    if (order.userId) this.realtime.toUser(order.userId, 'order.updated', { id: order.id });
  }

  async disputeAlert(order: Order) {
    await this.notify.staff('admin.dispute', { vars: { number: order.number }, path: `/admin/orders/${order.id}` });
  }

  async invoice(id: string) {
    const order = await this.get(id);
    if (!order.paidAt) throw new BadRequestException('Facture disponible apres le paiement');
    return { buffer: await invoicePdf(order, (await this.settings.get('store')) as unknown as PdfStore), name: `invoice-${order.number}.pdf` };
  }

  private async giftCredit(tx: Tx, code: string | null, cents: number) {
    if (code && cents > 0) await tx.giftCard.updateMany({ where: { code }, data: { balanceCents: { increment: cents } } });
  }

  private async couponRelease(tx: Tx, code: string | null) {
    if (code) await tx.coupon.updateMany({ where: { code, usedCount: { gt: 0 } }, data: { usedCount: { decrement: 1 } } });
  }

  /** Annule une commande jamais payee et rend le stock, la carte cadeau et le code promo. */
  async release(orderId: string, reason: string) {
    const done = await this.db.$transaction(async (tx) => {
      const claimed = await tx.order.updateMany({ where: { id: orderId, status: 'PENDING_PAYMENT' }, data: { status: 'CANCELLED', cancelledAt: new Date(), reservedUntil: null } });
      if (!claimed.count) return false;
      const order = await tx.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: true } });
      for (const i of order.items) if (i.variantId) await tx.$executeRaw`UPDATE "Variant" SET reserved = GREATEST(reserved - ${i.quantity}, 0) WHERE id = ${i.variantId} AND "trackStock"`;
      await this.giftCredit(tx, order.giftCardCode, order.giftCardCents);
      await this.couponRelease(tx, order.couponCode);
      await this.event(orderId, 'cancelled', reason, { tx });
      return true;
    });
    if (done) {
      const pending = await this.db.payment.findMany({ where: { orderId, status: 'PENDING' } });
      for (const p of pending) await this.payments.cancel(p.provider, p.providerRef);
    }
    return done;
  }

  async releaseExpired() {
    const rows = await this.db.order.findMany({ where: { status: 'PENDING_PAYMENT', reservedUntil: { lt: new Date() } }, select: { id: true }, take: 200 });
    for (const r of rows) await this.release(r.id, 'Delai de paiement depasse');
    return rows.length;
  }

  /** Appele par les webhooks : sans effet si la commande est deja payee. */
  async markPaid(orderId: string, payment: { provider: string; providerRef: string; amountCents: number; method?: string }) {
    const before = await this.get(orderId);
    await this.db.payment.upsert({
      where: { provider_providerRef: { provider: payment.provider, providerRef: payment.providerRef } },
      create: { orderId, ...payment, status: 'SUCCEEDED' },
      update: { status: 'SUCCEEDED', method: payment.method },
    });
    if (payment.amountCents < before.totalCents) {
      await this.event(orderId, 'payment_mismatch', `Montant recu ${payment.amountCents} pour ${before.totalCents} attendus`, { isPublic: false });
      await this.notify.staff('admin.dispute', { vars: { number: before.number }, path: `/admin/orders/${orderId}` });
      return false;
    }
    const outcome = await this.db.$transaction(async (tx) => {
      const claimed = await tx.order.updateMany({ where: { id: orderId, status: 'PENDING_PAYMENT' }, data: { status: 'PAID', paidAt: new Date(), reservedUntil: null } });
      let late = false;
      if (!claimed.count) {
        // paiement arrive apres l'expiration : on reprend la commande si elle n'a jamais ete payee
        const revived = await tx.order.updateMany({ where: { id: orderId, status: 'CANCELLED', paidAt: null }, data: { status: 'PAID', paidAt: new Date(), cancelledAt: null } });
        if (!revived.count) return 'ignored' as const;
        late = true;
      }
      const order = await tx.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: true } });
      let short = false;
      for (const i of order.items) {
        if (!i.variantId) continue;
        const v = await tx.variant.findUnique({ where: { id: i.variantId } });
        if (!v) continue;
        if (v.trackStock) {
          if (!late) await tx.$executeRaw`UPDATE "Variant" SET reserved = GREATEST(reserved - ${i.quantity}, 0) WHERE id = ${i.variantId}`;
          else if (v.stock - v.reserved < i.quantity) short = true;
          await this.inventory.move(tx, i.variantId, -i.quantity, 'sale', order.number);
          await this.inventory.consumeLots(tx, i.variantId, i.quantity);
        }
        if (i.productId) await tx.product.updateMany({ where: { id: i.productId }, data: { salesCount: { increment: i.quantity } } });
      }
      if (order.cartId) await tx.cart.updateMany({ where: { id: order.cartId }, data: { convertedAt: new Date() } });
      if (late) {
        if (order.giftCardCode && order.giftCardCents) await tx.giftCard.updateMany({ where: { code: order.giftCardCode }, data: { balanceCents: { decrement: order.giftCardCents } } });
        if (order.couponCode) await tx.coupon.updateMany({ where: { code: order.couponCode }, data: { usedCount: { increment: 1 } } });
      }
      const handling = await this.shipping.handlingDays(Number(asObject(order.shippingMethod).productHandlingDays ?? 0));
      await tx.order.update({ where: { id: orderId }, data: { promisedShipAt: addBusinessDays(new Date(), handling) } });
      await this.event(orderId, 'paid', '', { tx });
      if (short) await this.event(orderId, 'stock_shortage', 'Paiement tardif : stock insuffisant, a verifier', { tx, isPublic: false });
      return 'paid' as const;
    });
    if (outcome !== 'paid') return false;
    await this.afterPaid(orderId);
    return true;
  }

  private async afterPaid(orderId: string) {
    try {
      const order = await this.get(orderId);
      const invoice = await this.invoice(orderId).catch(() => null);
      await this.notifyCustomer(order, 'order.confirmed', { total: formatMoney(order.totalCents, order.locale), shipBy: formatDate(order.promisedShipAt!, order.locale) },
        { attachments: invoice ? [{ filename: invoice.name, content: invoice.buffer.toString('base64'), contentType: 'application/pdf' }] : undefined });
      const address = asObject(order.shippingAddress);
      await this.notify.staff('admin.new_order', { vars: { number: order.number, total: formatMoney(order.totalCents, 'fr'), customer: `${address.firstName} ${address.lastName}` }, path: `/admin/orders/${orderId}` });
      await this.loyalty(order, 1);
      await this.inventory.warnLowStock(order.items.map((i) => i.variantId).filter((x): x is string => !!x));
    } catch (e) {
      this.logger.error(`Suites du paiement ${orderId} : ${(e as Error).message}`);
    }
  }

  private async loyalty(order: Order, sign: 1 | -1) {
    if (!order.userId || !(await this.settings.enabled('loyalty'))) return;
    const rate = Number((await this.settings.get('loyalty')).pointsPerDollar ?? 1);
    const points = Math.floor((order.subtotalCents - order.discountCents) / 100) * rate * sign;
    const reason = sign > 0 ? 'order' : 'order_cancelled';
    if (points) await this.db.loyaltyEntry.upsert({ where: { userId_reason_reference: { userId: order.userId, reason, reference: order.id } }, create: { userId: order.userId, points, reason, reference: order.id }, update: {} });
  }

  /**
   * Rembourse d'abord le moyen de paiement, puis la carte cadeau.
   * Le montant est reserve avant l'appel au prestataire : deux clics ne remboursent pas deux fois.
   */
  async refund(orderId: string, amountCents: number, reason: string, userId?: string, options: { silent?: boolean } = {}) {
    const order = await this.get(orderId);
    if (!order.paidAt) throw new BadRequestException('Commande non payee');
    const max = order.totalCents + order.giftCardCents - order.refundedCents;
    if (amountCents <= 0 || amountCents > max) throw new BadRequestException({ code: 'REFUND_AMOUNT', message: `Montant remboursable : ${(max / 100).toFixed(2)} $` });
    const claimed = await this.db.order.updateMany({ where: { id: orderId, refundedCents: order.refundedCents }, data: { refundedCents: { increment: amountCents } } });
    if (!claimed.count) throw new BadRequestException('Un autre remboursement est en cours, reessayez');

    const cardRefunded = order.refunds.filter((r) => r.providerRef !== 'gift_card').reduce((n, r) => n + r.amountCents, 0);
    const toProvider = Math.min(amountCents, order.totalCents - cardRefunded);
    const toGift = amountCents - toProvider;
    try {
      if (toProvider > 0) {
        const payment = order.payments.find((p) => p.status === 'SUCCEEDED' || p.status === 'DISPUTED');
        if (!payment) throw new BadRequestException('Aucun paiement a rembourser');
        const ref = await this.payments.refund(payment.provider, payment.providerRef, toProvider, `refund_${orderId}_${order.refundedCents}`, orderId);
        await this.db.refund.create({ data: { orderId, amountCents: toProvider, reason, providerRef: ref, userId } });
      }
    } catch (e) {
      await this.db.order.update({ where: { id: orderId }, data: { refundedCents: { decrement: amountCents } } });
      throw e;
    }
    if (toGift > 0) {
      await this.db.$transaction(async (tx) => {
        await this.giftCredit(tx, order.giftCardCode, toGift);
        await tx.refund.create({ data: { orderId, amountCents: toGift, reason, providerRef: 'gift_card', userId } });
      });
    }
    const full = amountCents === max;
    if (full) await this.db.order.updateMany({ where: { id: orderId, status: { notIn: ['CANCELLED'] } }, data: { status: 'REFUNDED' } });
    await this.event(orderId, 'refunded', `${(amountCents / 100).toFixed(2)} $${reason ? ` — ${reason}` : ''}`, { userId });
    if (full) await this.loyalty(order, -1);
    if (!options.silent) await this.notifyCustomer(order, 'order.refunded', { amount: formatMoney(amountCents, order.locale) });
    return this.get(orderId);
  }

  async restock(items: { orderItemId: string; quantity: number }[], reason: string, reference: string, userId?: string) {
    for (const i of items) {
      const item = await this.db.orderItem.findUnique({ where: { id: i.orderItemId }, include: { variant: true } });
      if (item?.variant?.trackStock) await this.db.$transaction((tx) => this.inventory.move(tx, item.variantId!, i.quantity, reason, reference, userId));
    }
  }

  /** Annulation avant expedition, avec remboursement integral et remise en stock. */
  async cancel(orderId: string, reason: string, userId?: string) {
    const order = await this.get(orderId);
    if (order.status === 'PENDING_PAYMENT') {
      await this.release(orderId, reason);
      return this.get(orderId);
    }
    if (!['PAID', 'PREPARING'].includes(order.status) || order.shipments.length) throw new BadRequestException({ code: 'NOT_CANCELLABLE', message: 'Cette commande ne peut plus etre annulee : passez par un retour' });
    const claimed = await this.db.order.updateMany({ where: { id: orderId, status: order.status }, data: { status: 'CANCELLED', cancelledAt: new Date() } });
    if (!claimed.count) throw new BadRequestException('La commande vient de changer, rechargez la page');
    try {
      const left = order.totalCents + order.giftCardCents - order.refundedCents;
      if (left > 0) await this.refund(orderId, left, reason, userId, { silent: true });
    } catch (e) {
      await this.db.order.update({ where: { id: orderId }, data: { status: order.status, cancelledAt: null } });
      throw e;
    }
    await this.restock(order.items.map((i) => ({ orderItemId: i.id, quantity: i.quantity })), 'cancel', order.number, userId);
    await this.db.$transaction((tx) => this.couponRelease(tx, order.couponCode));
    await this.loyalty(order, -1);
    await this.event(orderId, 'cancelled', reason, { userId });
    await this.notifyCustomer(order, 'order.cancelled');
    return this.get(orderId);
  }

  /** Regle FTC : si le delai promis ne peut pas etre tenu, le client accepte le nouveau delai ou est rembourse. */
  async delay(orderId: string, newDate: Date, userId?: string) {
    const order = await this.get(orderId);
    if (!['PAID', 'PREPARING', 'PARTIALLY_SHIPPED'].includes(order.status)) throw new BadRequestException('Commande deja expediee ou fermee');
    if (newDate <= new Date()) throw new BadRequestException('La nouvelle date doit etre future');
    await this.db.order.update({ where: { id: orderId }, data: { delayNotifiedAt: new Date(), delayResponse: null, promisedShipAt: newDate } });
    await this.event(orderId, 'delayed', formatDate(newDate, order.locale), { userId });
    await this.notifyCustomer(order, 'order.delayed', { newDate: formatDate(newDate, order.locale) });
    return this.get(orderId);
  }

  async delayResponse(orderId: string, accept: boolean) {
    const order = await this.get(orderId);
    if (!order.delayNotifiedAt || order.delayResponse) throw new BadRequestException('Aucune reponse attendue');
    await this.db.order.update({ where: { id: orderId }, data: { delayResponse: accept ? 'accepted' : 'refused' } });
    if (accept) {
      await this.event(orderId, 'delay_accepted');
      return this.get(orderId);
    }
    if (order.shipments.length) {
      const shipped = new Map<string, number>();
      for (const s of order.shipments) for (const i of s.items) shipped.set(i.orderItemId, (shipped.get(i.orderItemId) ?? 0) + i.quantity);
      const amount = order.items.reduce((n, i) => n + Math.round(((i.unitPriceCents * i.quantity - i.discountCents) * (i.quantity - (shipped.get(i.id) ?? 0))) / i.quantity), 0);
      if (amount > 0) await this.refund(orderId, Math.min(amount, order.totalCents + order.giftCardCents - order.refundedCents), 'Delai refuse');
      return this.get(orderId);
    }
    return this.cancel(orderId, 'Delai refuse par le client');
  }
}
