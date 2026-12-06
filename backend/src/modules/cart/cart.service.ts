import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Cart, Prisma } from '@prisma/client';
import { randomToken } from '../../common/crypto';
import { localized, pickTranslation } from '../../common/i18n';
import { PrismaService } from '../../prisma/prisma.service';
import { available, cardInclude, imageSet, StorefrontService } from '../catalog/storefront.service';
import { SettingsService } from '../core/settings.service';
import { bundleDiscounts, couponDiscount, Line, matches, unitPrice } from '../pricing/pricing.engine';
import { PricingService } from '../pricing/pricing.service';

export interface CartOwner {
  userId?: string;
  email?: string;
  token?: string;
}

export const MAX_QUANTITY = 50;

const itemInclude = { variant: { include: { product: { include: cardInclude } } } } satisfies Prisma.CartItemInclude;

@Injectable()
export class CartService {
  constructor(private readonly db: PrismaService, private readonly store: StorefrontService, private readonly pricing: PricingService, private readonly settings: SettingsService) {}

  /** Le panier d'un compte est retrouve par le compte ; le jeton ne donne acces qu'a un panier anonyme. */
  async find(owner: CartOwner): Promise<Cart | null> {
    if (owner.userId) return this.db.cart.findFirst({ where: { userId: owner.userId, convertedAt: null }, orderBy: { updatedAt: 'desc' } });
    if (!owner.token) return null;
    return this.db.cart.findFirst({ where: { token: owner.token, userId: null, convertedAt: null } });
  }

  async ensure(owner: CartOwner, locale: string): Promise<Cart> {
    return (await this.find(owner)) ?? this.db.cart.create({ data: { userId: owner.userId, token: randomToken(24), locale, email: owner.email } });
  }

  private async variant(variantId: string) {
    const v = await this.db.variant.findFirst({ where: { id: variantId, deletedAt: null, isActive: true, product: this.store.visible() } });
    if (!v) throw new NotFoundException('Article indisponible');
    return v;
  }

  async setItem(owner: CartOwner, variantId: string, quantity: number, locale: string, mode: 'add' | 'set') {
    const cart = await this.ensure(owner, locale);
    const current = await this.db.cartItem.findUnique({ where: { cartId_variantId: { cartId: cart.id, variantId } } });
    const wanted = mode === 'add' ? (current?.quantity ?? 0) + quantity : quantity;
    if (wanted <= 0) await this.db.cartItem.deleteMany({ where: { cartId: cart.id, variantId } });
    else {
      const v = await this.variant(variantId);
      const max = Math.min(available(v), MAX_QUANTITY);
      if (wanted > max) throw new BadRequestException({ code: 'OUT_OF_STOCK', message: max ? `Il reste ${max} exemplaire(s)` : 'Article epuise', available: max });
      await this.db.cartItem.upsert({ where: { cartId_variantId: { cartId: cart.id, variantId } }, create: { cartId: cart.id, variantId, quantity: wanted }, update: { quantity: wanted } });
    }
    return this.touch(cart.id, locale);
  }

  private async touch(cartId: string, locale: string, data: Prisma.CartUpdateInput = {}) {
    const cart = await this.db.cart.update({ where: { id: cartId }, data: { ...data, locale, remindedAt: null, updatedAt: new Date() } });
    return this.view(cart, locale);
  }

  async clear(owner: CartOwner, locale: string) {
    const cart = await this.find(owner);
    if (!cart) return this.view(null, locale);
    await this.db.cartItem.deleteMany({ where: { cartId: cart.id } });
    return this.touch(cart.id, locale, { couponCode: null, giftCardCode: null, giftVariantId: null });
  }

  async setCode(owner: CartOwner, kind: 'coupon' | 'giftCard', code: string | null, locale: string) {
    const cart = await this.ensure(owner, locale);
    if (code && kind === 'coupon') {
      const summary = await this.view(cart, locale, owner);
      code = (await this.pricing.coupon(code, summary.subtotalCents - summary.bundleCents, owner.userId, owner.email ?? cart.email)).code;
    }
    if (code && kind === 'giftCard') code = (await this.pricing.giftCard(code)).code;
    return this.touch(cart.id, locale, kind === 'coupon' ? { couponCode: code } : { giftCardCode: code });
  }

  async chooseGift(owner: CartOwner, variantId: string | null, locale: string) {
    const cart = await this.ensure(owner, locale);
    return this.touch(cart.id, locale, { giftVariantId: variantId });
  }

  async setEmail(owner: CartOwner, email: string, locale: string) {
    const cart = await this.ensure(owner, locale);
    return this.touch(cart.id, locale, { email: email.toLowerCase() });
  }

  /** A la connexion, le panier anonyme rejoint celui du compte. */
  async merge(userId: string, token: string, locale: string) {
    const guest = await this.db.cart.findFirst({ where: { token, userId: null, convertedAt: null }, include: { items: true } });
    const mine = await this.find({ userId });
    if (!guest) return this.view(mine, locale);
    if (!mine) return this.view(await this.db.cart.update({ where: { id: guest.id }, data: { userId, token: randomToken(24) } }), locale);
    for (const item of guest.items) {
      const existing = await this.db.cartItem.findUnique({ where: { cartId_variantId: { cartId: mine.id, variantId: item.variantId } } });
      const quantity = Math.min(MAX_QUANTITY, Math.max(item.quantity, existing?.quantity ?? 0));
      await this.db.cartItem.upsert({ where: { cartId_variantId: { cartId: mine.id, variantId: item.variantId } }, create: { cartId: mine.id, variantId: item.variantId, quantity }, update: { quantity } });
    }
    await this.db.cart.delete({ where: { id: guest.id } });
    return this.touch(mine.id, locale, { couponCode: mine.couponCode ?? guest.couponCode });
  }

  /** Reprend une liste partagee (lien WhatsApp ou e-mail) ou une ancienne commande. */
  async addMany(owner: CartOwner, items: { variantId: string; quantity: number }[], locale: string) {
    const cart = await this.ensure(owner, locale);
    const skipped: string[] = [];
    for (const i of items) {
      const v = await this.db.variant.findFirst({ where: { id: i.variantId, deletedAt: null, isActive: true, product: this.store.visible() } });
      const quantity = v ? Math.min(i.quantity, available(v), MAX_QUANTITY) : 0;
      if (!quantity) { skipped.push(i.variantId); continue; }
      await this.db.cartItem.upsert({ where: { cartId_variantId: { cartId: cart.id, variantId: i.variantId } }, create: { cartId: cart.id, variantId: i.variantId, quantity }, update: { quantity } });
    }
    return { ...(await this.touch(cart.id, locale)), skipped };
  }

  /** Calcul complet du panier. Les prix sont toujours recalcules ici, jamais fournis par le navigateur. */
  async view(cart: Cart | null, locale: string, owner: CartOwner = {}) {
    const items = cart ? await this.db.cartItem.findMany({ where: { cartId: cart.id }, include: itemInclude, orderBy: { id: 'asc' } }) : [];
    const [promos, clearance, shipping] = await Promise.all([this.pricing.promotions(), this.pricing.clearance(items.map((i) => i.variantId)), this.settings.get('shipping')]);
    const warnings: { code: string; variantId?: string; message?: string }[] = [];

    const lines = items.map((item) => {
      const v = item.variant;
      const p = v.product;
      const sellable = p.status === 'PUBLISHED' && !p.deletedAt && v.isActive && !v.deletedAt;
      const max = sellable ? Math.min(available(v), MAX_QUANTITY) : 0;
      const quantity = Math.min(item.quantity, max);
      if (quantity < item.quantity) warnings.push({ code: quantity ? 'QUANTITY_REDUCED' : 'UNAVAILABLE', variantId: v.id });
      const categoryIds = p.categories.map((c) => c.categoryId);
      const price = unitPrice({ productId: p.id, categoryIds, priceCents: v.priceCents, compareAtCents: v.compareAtCents, clearancePct: clearance.get(v.id) }, promos);
      const t = pickTranslation(p.translations, locale)!;
      return {
        key: v.id, variantId: v.id, productId: p.id, categoryIds, priceCents: v.priceCents, name: t.name, slug: t.slug, sku: v.sku, options: v.options,
        image: p.media[0] ? imageSet(p.media[0].media, locale) : v.imageUrl ? { url: v.imageUrl, alt: t.name, sources: [] } : null,
        quantity, requested: item.quantity, available: max, unitCents: price.unitCents, compareAtCents: price.compareAtCents, costCents: v.costCents,
        weightGrams: v.weightGrams, flammable: p.flammable, lithiumBattery: p.lithiumBattery, fragile: p.fragile, prop65: p.prop65,
        warning: p.prop65 ? t.warning : null, handlingDays: p.handlingDays ?? 0, lineCents: price.unitCents * quantity, discountCents: 0, promotion: price.promotion ? localized(price.promotion.name, locale) : null,
      };
    });
    const active = lines.filter((l) => l.quantity > 0);
    const bundles = bundleDiscounts(active as Line[], promos);
    for (const l of active) l.discountCents = bundles.get(l.key) ?? 0;
    const subtotalCents = active.reduce((n, l) => n + l.lineCents, 0);
    const bundleCents = [...bundles.values()].reduce((a, b) => a + b, 0);

    let coupon: { code: string; discountCents: number; freeShipping: boolean } | null = null;
    if (cart?.couponCode && active.length) {
      try {
        const c = await this.pricing.coupon(cart.couponCode, subtotalCents - bundleCents, owner.userId ?? cart.userId, owner.email ?? cart.email);
        const d = couponDiscount(c, subtotalCents - bundleCents);
        coupon = { code: c.code, discountCents: d.cents, freeShipping: d.freeShipping };
      } catch (e) {
        warnings.push({ code: 'COUPON', message: ((e as BadRequestException).getResponse() as { message: string }).message });
      }
    }
    const discountCents = bundleCents + (coupon?.discountCents ?? 0);
    const goodsCents = subtotalCents - discountCents;

    const freePromo = promos.find((p) => p.type === 'FREE_SHIPPING' && goodsCents >= p.thresholdCents && (active.some((l) => matches(p, l)) ));
    const freeShipping = !!coupon?.freeShipping || !!freePromo;
    const bar = Number(shipping.freeShippingBarCents ?? 0);

    const giftPromo = promos.find((p) => p.type === 'FREE_GIFT' && goodsCents >= p.thresholdCents && active.length);
    let gift: { options: unknown[]; selected: string | null } | null = null;
    if (giftPromo) {
      const variants = await this.db.variant.findMany({ where: { id: { in: giftPromo.giftVariantIds }, deletedAt: null }, include: { product: { include: { translations: true } } } });
      const options = variants.filter((v) => available(v) > 0).map((v) => ({ variantId: v.id, name: pickTranslation(v.product.translations, locale)?.name, imageUrl: v.imageUrl }));
      if (options.length) gift = { options, selected: options.some((o) => o.variantId === cart?.giftVariantId) ? cart!.giftVariantId : null };
    }

    let giftCard: { code: string; balanceCents: number } | null = null;
    if (cart?.giftCardCode) {
      try {
        const card = await this.pricing.giftCard(cart.giftCardCode);
        giftCard = { code: card.code, balanceCents: card.balanceCents };
      } catch { warnings.push({ code: 'GIFT_CARD' }); }
    }

    if (active.some((l) => l.flammable)) warnings.push({ code: 'FLAMMABLE' });
    if (active.some((l) => l.lithiumBattery)) warnings.push({ code: 'LITHIUM' });
    if (active.some((l) => l.prop65)) warnings.push({ code: 'PROP65' });

    return {
      id: cart?.id ?? null, token: cart && !cart.userId ? cart.token : null, currency: 'USD',
      items: lines, count: active.reduce((n, l) => n + l.quantity, 0),
      subtotalCents, bundleCents, discountCents, goodsCents, coupon, giftCard, gift, freeShipping,
      freeShippingBar: bar ? { thresholdCents: bar, remainingCents: freeShipping ? 0 : Math.max(0, bar - goodsCents), reached: freeShipping || goodsCents >= bar } : null,
      weightGrams: active.reduce((n, l) => n + l.weightGrams * l.quantity, 0),
      warnings,
    };
  }
}

export type CartView = Awaited<ReturnType<CartService['view']>>;
