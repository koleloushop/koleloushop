import { Injectable, NotFoundException } from '@nestjs/common';
import { asObject } from '../../common/json';
import { FALLBACK_LOCALE, localized, pickTranslation, setDefaultContentLocale } from '../../common/i18n';
import { env } from '../../config/env';
import { PrismaService } from '../../prisma/prisma.service';
import { StorefrontService } from '../catalog/storefront.service';
import { SettingsService } from '../core/settings.service';
import { PaymentsService } from '../orders/payments.service';
import { activeWindow } from '../pricing/pricing.service';

export const BLOCK_TYPES = ['hero', 'categories', 'showcase', 'lookbook', 'collection', 'products', 'banner', 'text', 'promises', 'brands', 'newsletter', 'video'] as const;

/** Tout ce que la boutique affiche vient de la base : textes, menus, accueil, couleurs, langues. */
@Injectable()
export class ContentService {
  constructor(private readonly db: PrismaService, private readonly settings: SettingsService, private readonly store: StorefrontService, private readonly payments: PaymentsService) {}

  async strings(locale: string) {
    const rows = await this.db.uiString.findMany({ where: { locale: { in: [FALLBACK_LOCALE, locale] } } });
    const out: Record<string, string> = {};
    for (const r of rows.filter((x) => x.locale === FALLBACK_LOCALE)) out[r.key] = r.value;
    for (const r of rows.filter((x) => x.locale === locale && x.value)) out[r.key] = r.value;
    return out;
  }

  private async menuTarget(item: Record<string, any>, locale: string): Promise<string> {
    if (item.type === 'category') {
      const t = await this.db.categoryTranslation.findMany({ where: { categoryId: item.target } });
      const x = pickTranslation(t, locale);
      return x ? `/c/${x.slug}` : '/';
    }
    if (item.type === 'collection') {
      const t = await this.db.collectionTranslation.findMany({ where: { collection: { key: item.target } } });
      const x = pickTranslation(t, locale);
      return x ? `/collections/${x.slug}` : '/';
    }
    if (item.type === 'page') {
      const t = await this.db.pageTranslation.findMany({ where: { page: { key: item.target } } });
      const x = pickTranslation(t, locale);
      return x ? `/pages/${x.slug}` : '/';
    }
    return String(item.target ?? '/');
  }

  async menus(locale: string) {
    const menus = await this.db.menu.findMany();
    // Un lien vers une page non publiée (brouillon, programmée) n'apparaît pas : il mènerait à un 404.
    const live = new Set((await this.db.page.findMany({ where: this.visiblePage(), select: { key: true } })).map((x) => x.key));
    const build = async (items: unknown): Promise<unknown[]> => {
      const rows = (Array.isArray(items) ? items : []).filter((i: Record<string, any>) => i.type !== 'page' || live.has(String(i.target)));
      return Promise.all(rows.map(async (i: Record<string, any>) => ({ label: localized(i.label, locale), href: await this.menuTarget(i, locale), children: i.children ? await build(i.children) : [] })));
    };
    return Object.fromEntries(await Promise.all(menus.map(async (m) => [m.key, await build(m.items)])));
  }

  async bootstrap(locale: string) {
    const [settings, languages, theme, features, strings, menus, categories, providers] = await Promise.all([
      this.settings.all(true), this.db.language.findMany({ where: { isActive: true }, orderBy: { position: 'asc' } }), this.settings.theme(),
      this.settings.features(), this.strings(locale), this.menus(locale), this.store.tree(locale), this.payments.available(),
    ]);
    setDefaultContentLocale(languages.find((l) => l.isDefault)?.code);
    return { locale, settings, languages, theme: theme?.tokens ?? {}, features, strings, menus, categories, paymentProviders: providers, pushPublicKey: env().VAPID_PUBLIC_KEY ?? null,
      auth: { google: env().GOOGLE_CLIENT_ID || null, apple: env().APPLE_CLIENT_ID || null, passkeys: true } };
  }

  async banners(placement: string, locale: string) {
    const rows = await this.db.banner.findMany({ where: { placement, isActive: true, ...activeWindow() }, orderBy: { position: 'asc' } });
    return rows.map((b) => ({ id: b.id, imageUrl: b.imageUrl, mobileImageUrl: b.mobileImageUrl ?? b.imageUrl, background: b.background, url: b.url, content: localized(b.content, locale) ?? {} }));
  }

  private async block(b: { id: string; type: string; config: unknown; content: unknown }, locale: string) {
    const config = asObject(b.config);
    const base = { id: b.id, type: b.type, config, content: (localized(b.content, locale) ?? {}) as Record<string, unknown> };
    const limit = Math.min(Number(config.limit) || 8, 24);
    if (b.type === 'categories') return { ...base, items: await this.store.tree(locale) };
    if (b.type === 'banner') return { ...base, items: await this.banners(config.placement ?? 'home', locale) };
    if (b.type === 'brands') return { ...base, items: await this.db.brand.findMany({ take: 24, orderBy: { name: 'asc' } }) };
    if (b.type === 'collection') {
      const c = await this.db.collection.findFirst({ where: { key: config.collectionKey, isActive: true, ...activeWindow() }, include: { translations: true } });
      if (!c) return null;
      const t = pickTranslation(c.translations, locale);
      return { ...base, collection: { key: c.key, name: t?.name, slug: t?.slug, color: c.color }, items: await this.store.cards(await this.store.collectionWhere(c), locale, limit) };
    }
    if (b.type === 'products') {
      if (config.source === 'manual') return { ...base, items: await this.store.cardsByIds(config.productIds ?? [], locale) };
      const where = config.source === 'featured' ? { isFeatured: true } : config.source === 'onSale' ? { variants: { some: { compareAtCents: { not: null } } } } : {};
      return { ...base, items: await this.store.cards(where, locale, limit, config.source === 'best' ? [{ salesCount: 'desc' }] : [{ publishedAt: 'desc' }]) };
    }
    return base;
  }

  private visiblePage() {
    return { deletedAt: null, OR: [{ status: 'published' }, { status: 'scheduled', publishAt: { lte: new Date() } }] };
  }

  async page(slugOrKey: string, locale: string, by: 'slug' | 'key' = 'slug', preview = false) {
    const t = by === 'slug' ? ((await this.db.pageTranslation.findUnique({ where: { locale_slug: { locale, slug: slugOrKey } } })) ?? (await this.db.pageTranslation.findFirst({ where: { slug: slugOrKey } }))) : null;
    const page = await this.db.page.findFirst({
      where: { ...(preview ? { deletedAt: null } : this.visiblePage()), ...(by === 'key' || !t ? { key: slugOrKey } : { id: t.pageId }) },
      include: { translations: true, blocks: { where: { isActive: true, ...activeWindow() }, orderBy: { position: 'asc' } } },
    });
    if (!page) throw new NotFoundException('Page introuvable');
    const x = pickTranslation(page.translations, locale)!;
    const blocks = await Promise.all(page.blocks.map((b) => this.block(b, locale)));
    return {
      key: page.key, type: page.type, title: x.title, slug: x.slug, body: x.body, seoTitle: x.seoTitle ?? x.title, seoDescription: x.seoDescription ?? '',
      alternates: Object.fromEntries(page.translations.map((y) => [y.locale, y.slug])), updatedAt: page.updatedAt, blocks: blocks.filter(Boolean),
    };
  }

  async faq(locale: string) {
    const rows = await this.db.faqEntry.findMany({ where: { isActive: true }, orderBy: [{ topic: 'asc' }, { position: 'asc' }] });
    return rows.map((r) => ({ id: r.id, topic: r.topic, ...(localized<{ question: string; answer: string }>(r.content, locale) ?? { question: '', answer: '' }) }));
  }

  /** Textes manquants par langue, pour completer facilement une traduction. */
  async translationStatus() {
    const [rows, languages] = await Promise.all([this.db.uiString.findMany(), this.db.language.findMany()]);
    const keys = [...new Set(rows.map((r) => r.key))];
    return languages.map((l) => {
      const done = new Set(rows.filter((r) => r.locale === l.code && r.value.trim()).map((r) => r.key));
      return { locale: l.code, total: keys.length, missing: keys.filter((k) => !done.has(k)) };
    });
  }
}
