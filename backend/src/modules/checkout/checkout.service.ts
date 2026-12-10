import { randomInt } from 'node:crypto';
import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AddressDto, cleanAddress, CleanAddress } from '../../common/address.dto';
import { randomToken } from '../../common/crypto';
import { pickTranslation } from '../../common/i18n';
import { json } from '../../common/json';
import { PrismaService } from '../../prisma/prisma.service';
import { CartOwner, CartService, CartView } from '../cart/cart.service';
import { SettingsService } from '../core/settings.service';
import { LifecycleService } from '../orders/lifecycle.service';
import { PaymentsService, Provider } from '../orders/payments.service';
import { allocate } from '../pricing/pricing.engine';
import { ShippingService } from '../shipping/shipping.service';

export interface CheckoutInput {
  addressId?: string;
  address?: AddressDto;
  billingAddress?: AddressDto;
  rateId?: string;
  provider?: Provider;
  email?: string;
  note?: string;
  saveAddress?: boolean;
  marketingConsent?: boolean;
}

@Injectable()
export class CheckoutService {
  constructor(
    private readonly db: PrismaService, private readonly carts: CartService, private readonly shipping: ShippingService,
    private readonly settings: SettingsService, private readonly payments: PaymentsService, private readonly orders: LifecycleService,
  ) {}

  private async identity(owner: CartOwner, email?: string) {
    const checkout = await this.settings.get('checkout');
    if (owner.userId) {
      const user = await this.db.user.findUniqueOrThrow({ where: { id: owner.userId } });
      if (checkout.requireVerifiedEmail && !user.emailVerifiedAt) throw new ForbiddenException({ code: 'EMAIL_NOT_VERIFIED', message: 'Confirmez votre adresse e-mail' });
      return { checkout, userId: user.id, email: user.email, isStaff: user.isStaff };
    }
    if (!checkout.guestEnabled) throw new ForbiddenException({ code: 'ACCOUNT_REQUIRED', message: 'Creez un compte ou connectez-vous pour commander' });
    return { checkout, userId: null, email: email?.toLowerCase() ?? null, isStaff: false };
  }

  private async address(userId: string | null, d: CheckoutInput): Promise<CleanAddress | null> {
    if (d.addressId) {
      const saved = userId ? await this.db.address.findFirst({ where: { id: d.addressId, userId } }) : null;
      if (!saved) throw new NotFoundException('Adresse introuvable');
      return cleanAddress({ ...saved, label: saved.label ?? undefined, company: saved.company ?? undefined, line2: saved.line2 ?? undefined, instructions: saved.instructions ?? undefined });
    }
    return d.address ? cleanAddress(d.address) : null;
  }

  private parcel(cart: CartView, address: CleanAddress) {
    return { country: address.country, state: address.state, zip: address.zip, weightGrams: cart.weightGrams, subtotalCents: cart.goodsCents, flammable: cart.items.some((i) => i.quantity && i.flammable), lithium: cart.items.some((i) => i.quantity && i.lithiumBattery), freeShipping: cart.freeShipping };
  }

  private async compute(owner: CartOwner, d: CheckoutInput, locale: string) {
    const who = await this.identity(owner, d.email);
    const record = await this.carts.find(owner);
    const cart = await this.carts.view(record, locale, { userId: owner.userId, email: who.email ?? undefined });
    if (!record || !cart.count) throw new BadRequestException({ code: 'EMPTY_CART', message: 'Votre panier est vide' });
    const address = await this.address(who.userId, d);
    if (address && !(who.checkout.countries as string[]).includes(address.country)) throw new BadRequestException({ code: 'COUNTRY', message: 'Nous ne livrons pas encore ce pays' });

    const handlingDays = Math.max(0, ...cart.items.map((i) => i.handlingDays));
    const delivery = address ? await this.shipping.options(this.parcel(cart, address), locale, handlingDays) : { options: [], blocked: [] };
    const selected = delivery.options.find((o) => o.id === d.rateId) ?? (d.rateId ? undefined : [...delivery.options].sort((a, b) => a.priceCents - b.priceCents)[0]);
    const shippingCents = selected?.priceCents ?? 0;
    const tax = address ? await this.shipping.tax(address, cart.goodsCents, shippingCents) : { cents: 0, details: {} };
    const beforeGift = cart.goodsCents + shippingCents + tax.cents;
    const giftCardCents = Math.min(cart.giftCard?.balanceCents ?? 0, beforeGift);
    let total = beforeGift - giftCardCents;
    // les prestataires refusent les montants inferieurs a 0,50 $ : le reliquat reste sur la carte cadeau
    const adjust = total > 0 && total < 50 ? 50 - total : 0;
    total += adjust;
    return {
      who, record, cart, address, delivery, selected, handlingDays, tax,
      totals: { subtotalCents: cart.subtotalCents, discountCents: cart.discountCents, shippingCents, taxCents: tax.cents, giftCardCents: giftCardCents - adjust, totalCents: total },
    };
  }

  async quote(owner: CartOwner, d: CheckoutInput, locale: string) {
    const c = await this.compute(owner, d, locale);
    return {
      cart: c.cart, shippingOptions: c.delivery.options, blocked: c.delivery.blocked, selectedRateId: c.selected?.id ?? null,
      totals: c.totals, paymentProviders: await this.payments.available(c.who),
    };
  }

  /** Cree la commande, reserve le stock et ouvre le paiement. La meme cle ne cree jamais deux commandes. */
  async create(owner: CartOwner, d: CheckoutInput, locale: string, idempotencyKey: string | undefined) {
    if (!idempotencyKey || idempotencyKey.length < 8 || idempotencyKey.length > 100) throw new BadRequestException({ code: 'IDEMPOTENCY_KEY', message: 'En-tete Idempotency-Key requis' });
    const key = `checkout:${owner.userId ?? owner.token ?? 'anon'}:${idempotencyKey}`;
    try {
      await this.db.idempotencyKey.create({ data: { key } });
    } catch {
      const previous = await this.db.idempotencyKey.findUnique({ where: { key } });
      if (previous?.response) return previous.response;
      throw new ConflictException({ code: 'IN_PROGRESS', message: 'Commande en cours de creation' });
    }
    try {
      const response = await this.place(owner, d, locale);
      await this.db.idempotencyKey.update({ where: { key }, data: { response: json(response) } });
      return response;
    } catch (e) {
      await this.db.idempotencyKey.delete({ where: { key } }).catch(() => undefined);
      throw e;
    }
  }

  private async place(owner: CartOwner, d: CheckoutInput, locale: string) {
    // une tentative abandonnee sur ce panier rend d'abord son stock
    // ... sauf si ce paiement a en réalité abouti (webhook pas encore reçu) : sinon le client paierait deux fois.
    const current = await this.carts.find(owner);
    if (current) {
      for (const o of await this.db.order.findMany({ where: { cartId: current.id, status: 'PENDING_PAYMENT' }, include: { payments: true } })) {
        if (await this.paidElsewhere(o.id, o.payments)) throw new ConflictException({ code: 'ALREADY_PAID', message: 'Votre paiement precedent vient d\'etre accepte : verifiez vos commandes avant de payer a nouveau', orderId: o.id, accessToken: o.accessToken });
        await this.orders.release(o.id, 'Nouvelle tentative de paiement');
      }
    }

    const c = await this.compute(owner, d, locale);
    if (!c.address) throw new BadRequestException({ code: 'ADDRESS_REQUIRED', message: 'Adresse de livraison requise' });
    if (!c.who.email) throw new BadRequestException({ code: 'EMAIL_REQUIRED', message: 'Adresse e-mail requise' });
    if (!c.selected) throw new BadRequestException({ code: 'NO_SHIPPING', message: c.delivery.blocked.length ? 'Aucun mode de livraison pour ces matieres a cette adresse' : 'Aucun mode de livraison pour cette adresse', blocked: c.delivery.blocked });
    const blocking = c.cart.warnings.filter((w) => ['QUANTITY_REDUCED', 'UNAVAILABLE', 'COUPON', 'GIFT_CARD'].includes(w.code));
    if (blocking.length) throw new ConflictException({ code: 'CART_CHANGED', message: 'Votre panier a change, verifiez-le', warnings: blocking });
    if (c.cart.subtotalCents < Number(c.who.checkout.minOrderCents)) throw new BadRequestException({ code: 'MIN_ORDER', message: 'Montant minimal de commande non atteint' });
    const provider = c.totals.totalCents > 0 ? d.provider : undefined;
    if (c.totals.totalCents > 0 && (!provider || !(await this.payments.available(c.who)).includes(provider))) throw new BadRequestException({ code: 'PAYMENT_UNAVAILABLE', message: 'Choisissez un moyen de paiement' });

    const billing = d.billingAddress ? cleanAddress(d.billingAddress) : c.address;
    const lines = c.cart.items.filter((i) => i.quantity > 0);
    // la remise du code est repartie sur les lignes : les remboursements partiels restent justes
    const couponShare = allocate(c.cart.coupon?.discountCents ?? 0, lines.map((l) => l.lineCents - l.discountCents));
    const gift = c.cart.gift?.selected ? await this.db.variant.findUnique({ where: { id: c.cart.gift.selected }, include: { product: { include: { translations: true } } } }) : null;

    const items: Prisma.OrderItemCreateWithoutOrderInput[] = lines.map((l, i) => ({
      variant: { connect: { id: l.variantId } }, productId: l.productId, sku: l.sku, name: l.name, options: json(l.options), imageUrl: l.image?.url ?? null,
      quantity: l.quantity, unitPriceCents: l.unitCents, costCents: l.costCents, discountCents: l.discountCents + couponShare[i],
      flags: { flammable: l.flammable, lithiumBattery: l.lithiumBattery, fragile: l.fragile },
    }));
    if (gift) items.push({ variant: { connect: { id: gift.id } }, productId: gift.productId, sku: gift.sku, name: pickTranslation(gift.product.translations, locale)?.name ?? gift.sku, options: json(gift.options), imageUrl: gift.imageUrl, quantity: 1, unitPriceCents: 0, costCents: gift.costCents, isGift: true, flags: {} });

    const number = await this.freeOrderNumber();
    const minutes = Number(c.who.checkout.reservationMinutes);
    const order = await this.db.$transaction(async (tx) => {
      const wanted = new Map<string, number>();
      for (const l of lines) wanted.set(l.variantId, l.quantity);
      if (gift) wanted.set(gift.id, (wanted.get(gift.id) ?? 0) + 1);
      // reservation atomique, dans un ordre fixe pour eviter les interblocages
      for (const [variantId, quantity] of [...wanted].sort(([a], [b]) => a.localeCompare(b))) {
        const updated = await tx.$executeRaw`UPDATE "Variant" SET reserved = reserved + CASE WHEN "trackStock" THEN ${quantity}::int ELSE 0 END
          WHERE id = ${variantId} AND "deletedAt" IS NULL AND (NOT "trackStock" OR stock - reserved >= ${quantity}::int)`;
        if (!updated) throw new ConflictException({ code: 'OUT_OF_STOCK', message: 'Un article vient d\'etre epuise', variantId });
      }
      if (c.totals.giftCardCents > 0) {
        const paid = await tx.giftCard.updateMany({ where: { code: c.cart.giftCard!.code, isActive: true, balanceCents: { gte: c.totals.giftCardCents } }, data: { balanceCents: { decrement: c.totals.giftCardCents } } });
        if (!paid.count) throw new ConflictException({ code: 'GIFT_CARD', message: 'Solde de la carte cadeau insuffisant' });
      }
      if (c.cart.coupon) {
        const used = await tx.$executeRaw`UPDATE "Coupon" SET "usedCount" = "usedCount" + 1 WHERE code = ${c.cart.coupon.code} AND ("maxUses" IS NULL OR "usedCount" < "maxUses")`;
        if (!used) throw new ConflictException({ code: 'COUPON', message: 'Ce code a atteint sa limite' });
      }
      const created = await tx.order.create({
        data: {
          number, userId: c.who.userId, cartId: c.record.id, email: c.who.email!, locale, ...c.totals, accessToken: randomToken(24),
          shippingAddress: json(c.address), billingAddress: json(billing),
          shippingMethod: json({ id: c.selected!.id, name: c.selected!.name, type: c.selected!.type, priceCents: c.selected!.priceCents, estimatedFrom: c.selected!.estimatedFrom, estimatedTo: c.selected!.estimatedTo, productHandlingDays: c.handlingDays }),
          couponCode: c.cart.coupon?.code, giftCardCode: c.totals.giftCardCents > 0 ? c.cart.giftCard!.code : null,
          taxDetails: json(c.tax.details), customerNote: d.note?.slice(0, 500), reservedUntil: new Date(Date.now() + minutes * 60_000),
          items: { create: items },
        },
      });
      await tx.orderEvent.create({ data: { orderId: created.id, type: 'created' } });
      return created;
    });

    if (c.who.userId && d.saveAddress && d.address) {
      const exists = await this.db.address.count({ where: { userId: c.who.userId, line1: c.address.line1, zip: c.address.zip } });
      if (!exists) await this.db.address.create({ data: { userId: c.who.userId, ...c.address } });
    }
    if (d.marketingConsent) await this.db.consent.create({ data: { userId: c.who.userId, email: c.who.email, type: 'marketing_email', granted: true, source: 'checkout' } });

    const base = { orderId: order.id, number: order.number, accessToken: order.accessToken, totalCents: order.totalCents, expiresAt: order.reservedUntil };
    if (!provider) {
      await this.orders.markPaid(order.id, { provider: 'gift_card', providerRef: `gift_${order.id}`, amountCents: 0 });
      return { ...base, paid: true, payment: null };
    }
    try {
      const started = await this.payments.start(provider, order, c.who);
      await this.db.payment.create({ data: { orderId: order.id, provider, providerRef: started.providerRef, amountCents: order.totalCents } });
      return { ...base, paid: false, payment: started };
    } catch (e) {
      await this.orders.release(order.id, 'Paiement impossible a ouvrir');
      throw e;
    }
  }

  /**
   * Paiement simulé (carte de test) : aucune somme n'est encaissée. Le navigateur n'envoie JAMAIS le numéro de carte,
   * seulement le résultat voulu, la marque et les 4 derniers chiffres (pour l'historique des transactions).
   * Un refus est noté comme une tentative échouée ; la commande reste à payer et peut être retentée.
   */
  async fakePay(orderId: string, accessToken: string, outcome: 'success' | 'failure', card?: { brand?: string; last4?: string }, reason?: string) {
    const order = await this.db.order.findFirst({ where: { id: orderId, accessToken }, include: { payments: true, user: { select: { isStaff: true } } } });
    const started = order?.payments.find((p) => p.provider === 'fake');
    if (!order || !started) throw new NotFoundException();
    const real = (await this.payments.available(order.user)).some((p) => p !== 'fake');
    if (!this.payments.simulationFor(order.user, real)) throw new ForbiddenException({ code: 'SIMULATION_OFF', message: 'Le paiement simule est desactive' });
    const method = card?.last4 ? `${card.brand || 'card'}·${card.last4}` : 'test';
    if (order.status === 'PENDING_PAYMENT' || (order.status === 'CANCELLED' && !order.paidAt)) {
      if (outcome === 'success') await this.orders.markPaid(order.id, { provider: 'fake', providerRef: started.providerRef, amountCents: order.totalCents, method });
      else {
        // chaque refus garde sa propre ligne dans l'historique
        await this.db.payment.create({ data: { orderId: order.id, provider: 'fake', providerRef: `fake_fail_${order.id}_${Date.now()}`, amountCents: order.totalCents, status: 'FAILED', method } });
        await this.orders.event(order.id, 'payment_failed', reason || 'declined');
      }
    }
    return { status: (await this.db.order.findUniqueOrThrow({ where: { id: orderId } })).status, outcome, reason: outcome === 'failure' ? reason || 'declined' : undefined };
  }

  async failed(orderId: string, provider: string, providerRef: string) {
    await this.db.payment.updateMany({ where: { orderId, provider, providerRef, status: 'PENDING' }, data: { status: 'FAILED' } });
    await this.orders.event(orderId, 'payment_failed');
  }

  async capturePaypal(orderId: string, accessToken: string) {
    const order = await this.db.order.findFirst({ where: { id: orderId, accessToken }, include: { payments: true } });
    const payment = order?.payments.find((p) => p.provider === 'paypal');
    if (!order || !payment) throw new NotFoundException();
    if (order.status === 'PENDING_PAYMENT') {
      const out = await this.payments.capturePaypal(payment.providerRef);
      if (!out.completed) {
        await this.failed(orderId, 'paypal', payment.providerRef);
        throw new BadRequestException({ code: 'PAYMENT_FAILED', message: 'Paiement PayPal refuse' });
      }
      await this.orders.markPaid(orderId, { provider: 'paypal', providerRef: payment.providerRef, amountCents: out.amountCents, method: 'paypal' });
    }
    return { status: (await this.db.order.findUniqueOrThrow({ where: { id: orderId } })).status };
  }

  /** Un meme evenement recu deux fois n'est traite qu'une fois ; en cas d'echec, le prestataire pourra le renvoyer. */
  async once(source: string, id: string, work: () => Promise<unknown>) {
    const eventId = `${source}:${id}`;
    try {
      await this.db.processedEvent.create({ data: { id: eventId, source } });
    } catch {
      return { received: true, duplicate: true };
    }
    try {
      await work();
    } catch (e) {
      await this.db.processedEvent.delete({ where: { id: eventId } }).catch(() => undefined);
      throw e;
    }
    return { received: true };
  }

  paymentByRef(provider: string, providerRef: string) {
    return this.db.payment.findUnique({ where: { provider_providerRef: { provider, providerRef } }, include: { order: true } });
  }

  async disputed(provider: string, providerRef: string) {
    const payment = await this.paymentByRef(provider, providerRef);
    if (!payment) return;
    await this.db.payment.update({ where: { id: payment.id }, data: { status: 'DISPUTED' } });
    await this.orders.event(payment.orderId, 'dispute', 'Paiement conteste', { isPublic: false });
    await this.orders.disputeAlert(payment.order);
  }

  async disputedByNumber(number: string) {
    const payment = await this.db.payment.findFirst({ where: { provider: 'paypal', order: { number } } });
    if (payment) await this.disputed('paypal', payment.providerRef);
  }

  /**
   * Remboursement fait directement chez le prestataire : on aligne la commande.
   * Chaque remboursement externe est identifié par son numéro : rejouer l'événement ne compte rien deux fois,
   * et les remboursements lancés depuis la boutique (marqués) ne sont jamais recomptés.
   */
  async externalRefund(provider: string, providerRef: string, refunds: { id: string; amountCents: number }[]) {
    const payment = await this.paymentByRef(provider, providerRef);
    if (!payment) return;
    for (const r of refunds) {
      const known = await this.db.refund.findFirst({ where: { orderId: payment.orderId, providerRef: r.id } });
      if (known || r.amountCents <= 0) continue;
      const order = await this.db.order.findUniqueOrThrow({ where: { id: payment.orderId } });
      const room = order.totalCents + order.giftCardCents - order.refundedCents;
      const amount = Math.min(r.amountCents, Math.max(room, 0));
      if (!amount) continue;
      await this.db.$transaction([
        this.db.refund.create({ data: { orderId: payment.orderId, amountCents: amount, reason: 'Rembourse depuis le prestataire', providerRef: r.id } }),
        this.db.order.update({ where: { id: payment.orderId }, data: { refundedCents: { increment: amount } } }),
      ]);
      await this.orders.event(payment.orderId, 'refunded', `${(amount / 100).toFixed(2)} $ (prestataire)`);
      if (amount === room) await this.db.order.updateMany({ where: { id: payment.orderId, status: { notIn: ['CANCELLED'] } }, data: { status: 'REFUNDED' } });
    }
  }

  /** Vrai si un paiement Stripe de cette commande a abouti (ou est en cours de validation par la banque). */
  private async paidElsewhere(orderId: string, payments: { provider: string; providerRef: string; status: string }[]) {
    for (const p of payments) {
      if (p.status === 'SUCCEEDED') return true;
      if (p.provider !== 'stripe' || p.status !== 'PENDING') continue;
      try {
        const intent = await this.payments.stripeIntent(p.providerRef);
        if (intent.metadata?.orderId !== orderId) continue;
        if (intent.status === 'succeeded') { await this.orders.markPaid(orderId, { provider: 'stripe', providerRef: intent.id, amountCents: intent.amount_received, method: intent.payment_method_types?.[0] }); return true; }
        if (intent.status === 'processing' || intent.status === 'requires_capture') return true;
      } catch { /* Stripe injoignable : on laisse la nouvelle tentative se faire */ }
    }
    return false;
  }

  /**
   * Retour de la page de paiement : on interroge Stripe directement. La commande passe « payée » même si
   * le webhook tarde ou est mal configuré ; s'il arrive ensuite, il ne fait rien de plus (paiement déjà noté).
   */
  async syncStripe(orderId: string, accessToken: string) {
    const order = await this.db.order.findFirst({ where: { id: orderId, accessToken }, include: { payments: true } });
    if (!order) throw new NotFoundException();
    if (order.status === 'PENDING_PAYMENT' || (order.status === 'CANCELLED' && !order.paidAt)) {
      const payment = order.payments.find((p) => p.provider === 'stripe');
      if (payment) {
        const intent = await this.payments.stripeIntent(payment.providerRef).catch(() => null);
        if (intent && intent.metadata?.orderId === order.id && intent.currency === 'usd') {
          if (intent.status === 'succeeded') await this.orders.markPaid(order.id, { provider: 'stripe', providerRef: intent.id, amountCents: intent.amount_received, method: intent.payment_method_types?.[0] });
          else if (intent.status === 'requires_payment_method' && intent.last_payment_error) await this.failed(order.id, 'stripe', intent.id);
        }
      }
    }
    return { status: (await this.db.order.findUniqueOrThrow({ where: { id: orderId } })).status };
  }

  /** Numero de commande : « KLS » + 7 chiffres aleatoires, colles (ex. KLS5356456). Unique : on retire un autre tirage s'il existe deja. */
  private async freeOrderNumber(): Promise<string> {
    for (let i = 0; i < 12; i++) {
      const number = `KLS${randomInt(1_000_000, 10_000_000)}`;
      if (!(await this.db.order.findUnique({ where: { number }, select: { id: true } }))) return number;
    }
    throw new ConflictException({ code: 'ORDER_NUMBER', message: 'Numero de commande indisponible, reessayez' });
  }
}
