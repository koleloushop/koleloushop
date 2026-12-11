import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { asObject } from '../../common/json';
import { localized, pickTranslation } from '../../common/i18n';
import { paged } from '../../common/pagination';
import { env } from '../../config/env';
import { PrismaService } from '../../prisma/prisma.service';
import { SettingsService } from '../core/settings.service';
import { PromoRule, unitPrice } from '../pricing/pricing.engine';
import { activeWindow, PricingService } from '../pricing/pricing.service';
import { ancestors, descendants } from './category-tree';
import { ProductListQuery } from './dto';
import { SearchService } from './search.service';

export const cardInclude = {
  translations: true,
  brand: true,
  variants: { where: { deletedAt: null, isActive: true }, orderBy: { position: 'asc' as const } },
  categories: true,
  media: { orderBy: { position: 'asc' as const }, include: { media: { include: { variants: true } } } },
} satisfies Prisma.ProductInclude;

export type CardProduct = Prisma.ProductGetPayload<{ include: typeof cardInclude }>;

export const available = (v: { trackStock: boolean; stock: number; reserved: number }) => (v.trackStock ? Math.max(0, v.stock - v.reserved) : 999);

export const imageSet = (m: CardProduct['media'][number]['media'], locale: string) => ({
  id: m.id, url: m.url, width: m.width, height: m.height, alt: localized<string>(m.alt, locale) ?? '',
  sources: m.variants.map((v) => ({ format: v.format, width: v.width, url: v.url })),
});

@Injectable()
export class StorefrontService {
  constructor(private readonly db: PrismaService, private readonly pricing: PricingService, private readonly search: SearchService, private readonly settings: SettingsService) {}

  async priceContext(products: CardProduct[]) {
    const [promos, clearance] = await Promise.all([this.pricing.promotions(), this.pricing.clearance(products.flatMap((p) => p.variants.map((v) => v.id)))]);
    return { promos, clearance };
  }

  private priced(p: CardProduct, v: CardProduct['variants'][number], ctx: { promos: PromoRule[]; clearance: Map<string, number> }) {
    return unitPrice({ productId: p.id, categoryIds: p.categories.map((c) => c.categoryId), priceCents: v.priceCents, compareAtCents: v.compareAtCents, clearancePct: ctx.clearance.get(v.id) }, ctx.promos);
  }

  card(p: CardProduct, locale: string, ctx: { promos: PromoRule[]; clearance: Map<string, number> }) {
    const t = pickTranslation(p.translations, locale)!;
    const options = p.variants.map((v) => ({ v, price: this.priced(p, v, ctx) })).sort((a, b) => a.price.unitCents - b.price.unitCents);
    const best = options.find((o) => available(o.v) > 0) ?? options[0];
    const isNew = !!p.publishedAt && Date.now() - p.publishedAt.getTime() < 30 * 86_400_000;
    const media = p.media[0]?.media;
    return {
      id: p.id, name: t?.name ?? '', slug: t?.slug ?? p.id, shortDescription: t?.shortDescription ?? '', brand: p.brand?.name ?? null,
      priceCents: best?.price.unitCents ?? 0, compareAtCents: best?.price.compareAtCents ?? null, percentOff: best?.price.percentOff ?? 0,
      isNew, isFeatured: p.isFeatured, inStock: p.variants.some((v) => available(v) > 0),
      variantCount: p.variants.length, defaultVariantId: best?.v.id ?? null,
      image: media ? imageSet(media, locale) : best?.v.imageUrl ? { url: best.v.imageUrl, alt: t?.name ?? '', sources: [] } : null,
      rating: p.ratingCount ? { average: p.ratingAverage, count: p.ratingCount } : null,
      prop65: p.prop65,
    };
  }

  async cards(where: Prisma.ProductWhereInput, locale: string, take = 12, orderBy: Prisma.ProductOrderByWithRelationInput[] = [{ publishedAt: 'desc' }]) {
    const products = await this.db.product.findMany({ where: { AND: [this.visible(), where] }, include: cardInclude, orderBy, take });
    const ctx = await this.priceContext(products);
    return products.map((p) => this.card(p, locale, ctx));
  }

  async cardsByIds(ids: string[], locale: string) {
    const list = await this.cards({ id: { in: ids } }, locale, ids.length || 1);
    return ids.map((id) => list.find((c) => c.id === id)).filter((c) => !!c);
  }

  visible(): Prisma.ProductWhereInput {
    return { status: 'PUBLISHED', deletedAt: null };
  }

  private liveCategories() {
    return this.db.category.findMany({ where: { isActive: true, deletedAt: null, ...activeWindow() }, include: { translations: true }, orderBy: { position: 'asc' } });
  }

  async tree(locale: string) {
    const all = await this.liveCategories();
    const counts = await this.db.productCategory.groupBy({ by: ['categoryId'], where: { product: this.visible() }, _count: true });
    const build = (parentId: string | null): any[] =>
      all.filter((c) => c.parentId === parentId).map((c) => {
        const t = pickTranslation(c.translations, locale);
        const ids = descendants(all, c.id);
        return {
          id: c.id, name: t?.name ?? '', slug: t?.slug ?? c.id, description: t?.description ?? '', color: c.color, icon: c.icon, imageUrl: c.imageUrl, bannerUrl: c.bannerUrl,
          productCount: counts.filter((x) => ids.includes(x.categoryId)).reduce((n, x) => n + x._count, 0),
          children: build(c.id),
        };
      });
    return build(null);
  }

  async category(slug: string, locale: string) {
    const all = await this.liveCategories();
    const found = all.find((c) => c.translations.some((t) => t.slug === slug && t.locale === locale)) ?? all.find((c) => c.translations.some((t) => t.slug === slug));
    if (!found) throw new NotFoundException('Rayon introuvable');
    const view = (c: (typeof all)[number]) => {
      const t = pickTranslation(c.translations, locale)!;
      return { id: c.id, name: t.name, slug: t.slug, color: c.color, imageUrl: c.imageUrl, bannerUrl: c.bannerUrl, description: t.description };
    };
    const t = pickTranslation(found.translations, locale)!;
    return {
      ...view(found), seoTitle: t.seoTitle ?? t.name, seoDescription: t.seoDescription ?? t.description,
      breadcrumb: ancestors(all, found.id).map(view),
      children: all.filter((c) => c.parentId === found.id).map(view),
      alternates: Object.fromEntries(found.translations.map((x) => [x.locale, x.slug])),
    };
  }

  async collections(locale: string, onlyHome = false) {
    const rows = await this.db.collection.findMany({ where: { isActive: true, showOnHome: onlyHome || undefined, ...activeWindow() }, include: { translations: true }, orderBy: { position: 'asc' } });
    return rows.map((c) => {
      const t = pickTranslation(c.translations, locale);
      return { id: c.id, key: c.key, name: t?.name ?? c.key, slug: t?.slug ?? c.key, description: t?.description ?? '', imageUrl: c.imageUrl, color: c.color };
    });
  }

  /** Une collection automatique se calcule a partir de ses regles. */
  async collectionWhere(collection: { id: string; type: string; rules: unknown }): Promise<Prisma.ProductWhereInput> {
    if (collection.type === 'MANUAL') return { collections: { some: { collectionId: collection.id } } };
    const r = asObject(collection.rules);
    const and: Prisma.ProductWhereInput[] = [];
    if (r.priceUnderCents) and.push({ minPriceCents: { lt: Number(r.priceUnderCents), gt: 0 } });
    if (r.newerThanDays) and.push({ publishedAt: { gte: new Date(Date.now() - Number(r.newerThanDays) * 86_400_000) } });
    if (r.onSale) and.push({ variants: { some: { compareAtCents: { not: null }, deletedAt: null } } });
    if (r.featured) and.push({ isFeatured: true });
    if (Array.isArray(r.brandIds) && r.brandIds.length) and.push({ brandId: { in: r.brandIds } });
    if (Array.isArray(r.categoryIds) && r.categoryIds.length) {
      const all = await this.db.category.findMany({ select: { id: true, parentId: true } });
      and.push({ categories: { some: { categoryId: { in: r.categoryIds.flatMap((id: string) => descendants(all, id)) } } } });
    }
    return and.length ? { AND: and } : { id: { in: [] } };
  }

  async list(q: ProductListQuery, locale: string) {
    const and: Prisma.ProductWhereInput[] = [this.visible()];
    if (q.category) {
      const category = await this.category(q.category, locale);
      const all = await this.db.category.findMany({ where: { deletedAt: null, isActive: true }, select: { id: true, parentId: true } });
      and.push({ categories: { some: { categoryId: { in: descendants(all, category.id) } } } });
    }
    if (q.collection) {
      const c = await this.db.collection.findFirst({ where: { isActive: true, ...activeWindow(), translations: { some: { slug: q.collection } } } });
      if (!c) throw new NotFoundException('Collection introuvable');
      and.push(await this.collectionWhere(c));
    }
    if (q.brand) and.push({ brand: { slug: { in: q.brand.split(',') } } });
    if (q.minPrice !== undefined || q.maxPrice !== undefined) and.push({ minPriceCents: { gte: q.minPrice, lte: q.maxPrice } });
    if (q.inStock) and.push({ variants: { some: { isActive: true, deletedAt: null, OR: [{ trackStock: false }, { stock: { gt: this.db.variant.fields.reserved } }] } } });
    if (q.onSale) {
      const promos = (await this.pricing.promotions()).filter((p) => p.type === 'PERCENT_OFF' || p.type === 'AMOUNT_OFF');
      const all = promos.some((p) => !p.productIds.length && !p.categoryIds.length);
      if (!all)
        and.push({ OR: [
          { variants: { some: { compareAtCents: { not: null }, deletedAt: null } } },
          { variants: { some: { lots: { some: { clearancePct: { gt: 0 }, quantity: { gt: 0 } } } } } },
          { id: { in: promos.flatMap((p) => p.productIds) } },
          { categories: { some: { categoryId: { in: promos.flatMap((p) => p.categoryIds) } } } },
        ] });
    }
    // filtres dynamiques : attr=power:1200 W|1500 W;material:inox
    for (const part of (q.attr ?? '').split(';').slice(0, 8)) {
      const [key, values] = part.split(':');
      if (key && values) and.push({ OR: values.split('|').slice(0, 12).map((v) => ({ attributes: { path: [key], equals: v } })) });
    }

    let ranked: string[] | null = null;
    if (q.q?.trim()) {
      ranked = await this.search.ids(q.q, locale);
      and.push({ id: { in: ranked } });
    }
    const where: Prisma.ProductWhereInput = { AND: and };
    const total = await this.db.product.count({ where });
    if (q.q?.trim() && q.page === 1) await this.search.log(q.q, locale, total);

    const sort = q.sort ?? (ranked ? 'relevance' : 'newest');
    const orderBy: Record<string, Prisma.ProductOrderByWithRelationInput[]> = {
      newest: [{ publishedAt: 'desc' }, { id: 'asc' }],
      price_asc: [{ minPriceCents: 'asc' }, { id: 'asc' }],
      price_desc: [{ minPriceCents: 'desc' }, { id: 'asc' }],
      best: [{ salesCount: 'desc' }, { id: 'asc' }],
      featured: [{ isFeatured: 'desc' }, { salesCount: 'desc' }, { id: 'asc' }],
    };
    let products: CardProduct[];
    if (sort === 'relevance' && ranked) {
      const matching = new Set((await this.db.product.findMany({ where, select: { id: true } })).map((p) => p.id));
      const slice = ranked.filter((id) => matching.has(id)).slice((q.page - 1) * q.limit, q.page * q.limit);
      const rows = await this.db.product.findMany({ where: { id: { in: slice } }, include: cardInclude });
      products = slice.map((id) => rows.find((r) => r.id === id)!).filter(Boolean);
    } else {
      products = await this.db.product.findMany({ where, include: cardInclude, orderBy: orderBy[sort] ?? orderBy.newest, skip: (q.page - 1) * q.limit, take: q.limit });
    }
    const ctx = await this.priceContext(products);
    return { ...paged(products.map((p) => this.card(p, locale, ctx)), total, q), facets: await this.facets(where, locale) };
  }

  private async facets(where: Prisma.ProductWhereInput, locale: string) {
    const rows = await this.db.product.findMany({ where, select: { minPriceCents: true, attributes: true, attributeSetId: true, brand: { select: { name: true, slug: true } } }, take: 2000 });
    const attributes = await this.db.attribute.findMany({ where: { filterable: true, setId: { in: [...new Set(rows.map((r) => r.attributeSetId).filter((x): x is string => !!x))] } }, orderBy: { position: 'asc' } });
    const brands = new Map<string, { name: string; slug: string; count: number }>();
    for (const r of rows) if (r.brand) brands.set(r.brand.slug, { ...r.brand, count: (brands.get(r.brand.slug)?.count ?? 0) + 1 });
    const prices = rows.map((r) => r.minPriceCents);
    const seen = new Set<string>();
    return {
      price: prices.length ? { min: Math.min(...prices), max: Math.max(...prices) } : null,
      brands: [...brands.values()].sort((a, b) => a.name.localeCompare(b.name)),
      attributes: attributes.filter((a) => !seen.has(a.key) && seen.add(a.key)).map((a) => ({
        key: a.key, label: localized(a.label, locale), unit: a.unit,
        values: [...new Set(rows.map((r) => asObject(r.attributes)[a.key]).filter((v) => v !== undefined && v !== ''))].map(String).sort(),
      })).filter((a) => a.values.length),
    };
  }

  async suggest(term: string, locale: string) {
    if (term.trim().length < 2) return { products: [], categories: [] };
    const ids = (await this.search.ids(term, locale, 6)).slice(0, 6);
    const categories = await this.db.categoryTranslation.findMany({ where: { locale, name: { contains: term.trim(), mode: 'insensitive' }, category: { isActive: true, deletedAt: null } }, take: 4 });
    return { products: await this.cardsByIds(ids, locale), categories: categories.map((c) => ({ name: c.name, slug: c.slug })) };
  }

  /** Comparateur : le produit + 2 articles similaires (ou ceux choisis), et les autres candidats a echanger. */
  async compare(slug: string, withIds: string[], locale: string) {
    const t = (await this.db.productTranslation.findUnique({ where: { locale_slug: { locale, slug } } })) ?? (await this.db.productTranslation.findFirst({ where: { slug } }));
    const include = { ...cardInclude, attributeSet: { include: { attributes: { orderBy: { position: 'asc' as const } } } } } satisfies Prisma.ProductInclude;
    const base = t && (await this.db.product.findFirst({ where: { id: t.productId, ...this.visible() }, include }));
    if (!base) throw new NotFoundException('Produit introuvable');
    const catIds = base.categories.map((c) => c.categoryId);
    // Meme rayon d'abord, puis tout le rayon principal (« Beaute », « Cuisine »…) pour toujours avoir de quoi comparer.
    const tree = await this.db.category.findMany({ where: { deletedAt: null }, select: { id: true, parentId: true } });
    const deptIds = [...new Set(catIds.flatMap((id) => { const root = ancestors(tree, id)[0]; return root ? descendants(tree, root.id) : [id]; }))];
    const pool = await this.db.product.findMany({ where: { AND: [this.visible(), { id: { not: base.id }, categories: { some: { categoryId: { in: deptIds } } } }] }, include, orderBy: [{ salesCount: 'desc' }, { publishedAt: 'desc' }], take: 40 });
    const rootOf = (id: string) => ancestors(tree, id)[0]?.id ?? id;
    const baseRoots = new Set(catIds.map(rootOf));
    // Rayon principal = premier rayon renseigne sur la fiche (les rayons « Petits prix », « Lots »… sont secondaires).
    const mainRoot = rootOf([...base.categories].sort((a, b) => a.position - b.position)[0].categoryId);
    // Le plus de rayons principaux en commun d'abord, puis le plus de sous-rayons, puis les meilleures ventes.
    const rank = (x: (typeof pool)[number]) => (x.categories.some((c) => rootOf(c.categoryId) === mainRoot) ? 1000 : 0) + [...new Set(x.categories.map((c) => rootOf(c.categoryId)))].filter((r) => baseRoots.has(r)).length * 100 + x.categories.filter((c) => catIds.includes(c.categoryId)).length;
    const sibs = pool.map((x, i) => ({ x, i, r: rank(x) })).sort((a, b) => b.r - a.r || a.i - b.i).slice(0, 14).map((e) => e.x);
    const picked = withIds.length ? await this.db.product.findMany({ where: { AND: [this.visible(), { id: { in: withIds.filter((i) => i !== base.id).slice(0, 3) } }] }, include }) : sibs.slice(0, 2);
    const ordered = withIds.length ? withIds.map((id) => picked.find((x) => x.id === id)).filter((x): x is NonNullable<typeof x> => !!x) : picked;
    const all = [base, ...ordered];
    const ctx = await this.priceContext(all);
    const item = (p: (typeof all)[number]) => {
      const tr = pickTranslation(p.translations, locale)!;
      const values = asObject(p.attributes);
      const sections = (Array.isArray(tr.sections) ? tr.sections : []) as { kind?: string; body?: string }[];
      const hl = sections.find((x) => x.kind === 'highlights');
      const points = hl ? [...String(hl.body ?? '').matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1].replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim()).filter(Boolean).slice(0, 5) : [];
      const options: Record<string, string[]> = {};
      for (const v of p.variants) for (const [k, val] of Object.entries(asObject(v.options))) { const l = (options[k] ??= []); if (!l.includes(String(val))) l.push(String(val)); }
      return {
        ...this.card(p, locale, ctx), points, options,
        attributes: (p.attributeSet?.attributes ?? []).filter((a) => values[a.key] !== undefined && values[a.key] !== '').map((a) => ({ key: a.key, label: localized(a.label, locale), value: a.translatable ? localized(values[a.key], locale) : values[a.key], unit: a.unit })),
        flags: { flammable: p.flammable, fragile: p.fragile, lithiumBattery: p.lithiumBattery },
      };
    };
    const used = new Set(all.map((x) => x.id));
    const others = await this.cardsByIds(sibs.filter((x) => !used.has(x.id)).map((x) => x.id), locale);
    return { items: all.map(item), others };
  }

  async byBarcode(code: string, locale: string) {
    const v = await this.db.variant.findFirst({ where: { barcode: code, deletedAt: null, product: this.visible() } });
    if (!v) throw new NotFoundException('Produit introuvable');
    return (await this.cardsByIds([v.productId], locale))[0];
  }

  async detail(slug: string, locale: string, preview = false) {
    const t = (await this.db.productTranslation.findUnique({ where: { locale_slug: { locale, slug } } })) ?? (await this.db.productTranslation.findFirst({ where: { slug } }));
    const include = { ...cardInclude, attributeSet: { include: { attributes: { orderBy: { position: 'asc' as const } } } }, related: true } satisfies Prisma.ProductInclude;
    const p = t && (await this.db.product.findFirst({ where: { id: t.productId, ...(preview ? { deletedAt: null } : this.visible()) }, include }));
    if (!p) throw new NotFoundException('Produit introuvable');
    const ctx = await this.priceContext([p]);
    const tr = pickTranslation(p.translations, locale)!;
    const shipping = await this.settings.get('shipping');
    const values = asObject(p.attributes);
    const manual = p.related.map((r) => r.toId);
    const together = (await this.settings.enabled('bought_together'))
      ? await this.db.$queryRaw<{ id: string }[]>`
          SELECT b."productId" AS id FROM "OrderItem" a
          JOIN "OrderItem" b ON a."orderId" = b."orderId" AND b."productId" <> a."productId"
          JOIN "Order" o ON o.id = a."orderId" AND o."paidAt" IS NOT NULL
          WHERE a."productId" = ${p.id} AND b."productId" IS NOT NULL
          GROUP BY b."productId" ORDER BY COUNT(*) DESC LIMIT 4`
      : [];
    const similar = manual.length ? [] : await this.cards({ id: { not: p.id }, categories: { some: { categoryId: { in: p.categories.map((c) => c.categoryId) } } } }, locale, 8, [{ salesCount: 'desc' }]);
    const reviewsOn = await this.settings.enabled('reviews');
    const card = this.card(p, locale, ctx);
    const handling = (p.handlingDays ?? shipping.handlingDays) + (shipping.vacation?.enabled ? Number(shipping.vacation.extraDays ?? 0) : 0);
    const url = `${env().WEB_URL}/${locale}/products/${tr.slug}`;
    return {
      ...card, description: tr.description, sections: tr.sections, warning: p.prop65 ? tr.warning : tr.warning ?? null, videoUrl: p.videoUrl,
      seoTitle: tr.seoTitle ?? tr.name, seoDescription: tr.seoDescription ?? tr.shortDescription,
      alternates: Object.fromEntries(p.translations.map((x) => [x.locale, x.slug])),
      images: p.media.map((m) => imageSet(m.media, locale)),
      categoryIds: p.categories.map((c) => c.categoryId),
      variants: p.variants.map((v) => {
        const price = this.priced(p, v, ctx);
        return { id: v.id, sku: v.sku, options: v.options, imageUrl: v.imageUrl, priceCents: price.unitCents, compareAtCents: price.compareAtCents, percentOff: price.percentOff, available: Math.min(available(v), 99), lowStock: v.trackStock && available(v) <= v.lowStockAt, weightGrams: v.weightGrams };
      }),
      attributes: (p.attributeSet?.attributes ?? []).filter((a) => values[a.key] !== undefined && values[a.key] !== '')
        .map((a) => ({ key: a.key, label: localized(a.label, locale), value: a.translatable ? localized(values[a.key], locale) : values[a.key], unit: a.unit })),
      shipping: { handlingDays: handling, flammable: p.flammable, lithiumBattery: p.lithiumBattery, fragile: p.fragile, vacationMessage: shipping.vacation?.enabled ? localized(shipping.vacation.message, locale) ?? null : null },
      related: manual.length ? await this.cardsByIds(manual, locale) : similar,
      boughtTogether: await this.cardsByIds(together.map((x) => x.id), locale),
      reviewsEnabled: reviewsOn,
      share: { url, whatsapp: `https://wa.me/?text=${encodeURIComponent(`${tr.name} ${url}`)}`, email: `mailto:?subject=${encodeURIComponent(tr.name)}&body=${encodeURIComponent(url)}` },
      structuredData: {
        '@context': 'https://schema.org', '@type': 'Product', name: tr.name, description: tr.shortDescription, sku: p.variants[0]?.sku,
        brand: p.brand ? { '@type': 'Brand', name: p.brand.name } : undefined, image: p.media.map((m) => m.media.url),
        offers: { '@type': 'Offer', priceCurrency: 'USD', price: (card.priceCents / 100).toFixed(2), availability: card.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', url },
        aggregateRating: reviewsOn && p.ratingCount ? { '@type': 'AggregateRating', ratingValue: p.ratingAverage, reviewCount: p.ratingCount } : undefined,
      },
    };
  }
}
