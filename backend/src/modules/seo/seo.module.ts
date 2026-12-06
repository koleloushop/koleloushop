import { Controller, Get, Header, Module, NotFoundException, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators';
import { normalizeLocale, pickTranslation } from '../../common/i18n';
import { env } from '../../config/env';
import { PrismaService } from '../../prisma/prisma.service';
import { SettingsService } from '../core/settings.service';

const xml = (v: string) => v.replace(/[<>&'"]/g, (c) => `&#${c.charCodeAt(0)};`);

@ApiTags('Referencement')
@Controller('seo')
class SeoController {
  constructor(private readonly db: PrismaService, private readonly settings: SettingsService) {}

  /** Plan du site avec les versions linguistiques de chaque adresse. Le site web le relaie sur /sitemap.xml. */
  @Public() @Get('sitemap.xml') @Header('Content-Type', 'application/xml; charset=utf-8')
  async sitemap() {
    const [languages, products, categories, pages] = await Promise.all([
      this.db.language.findMany({ where: { isActive: true } }),
      this.db.product.findMany({ where: { status: 'PUBLISHED', deletedAt: null }, select: { updatedAt: true, translations: true }, take: 15000 }),
      this.db.category.findMany({ where: { isActive: true, deletedAt: null }, select: { updatedAt: true, translations: true } }),
      this.db.page.findMany({ where: { status: 'published', deletedAt: null, type: { not: 'home' } }, select: { updatedAt: true, translations: true } }),
    ]);
    const urls: string[] = [];
    const add = (prefix: string, rows: { updatedAt: Date; translations: { locale: string; slug: string }[] }[]) => {
      for (const r of rows) {
        const links = languages.map((l) => ({ l: l.code, t: pickTranslation(r.translations, l.code) })).filter((x) => x.t);
        const alternates = links.map((x) => `<xhtml:link rel="alternate" hreflang="${x.l}" href="${xml(`${env().WEB_URL}/${x.l}${prefix}${x.t!.slug}`)}"/>`).join('');
        for (const x of links) urls.push(`<url><loc>${xml(`${env().WEB_URL}/${x.l}${prefix}${x.t!.slug}`)}</loc><lastmod>${r.updatedAt.toISOString().slice(0, 10)}</lastmod>${alternates}</url>`);
      }
    };
    for (const l of languages) urls.push(`<url><loc>${xml(`${env().WEB_URL}/${l.code}`)}</loc></url>`);
    add('/c/', categories);
    add('/products/', products);
    add('/pages/', pages);
    return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.join('')}</urlset>`;
  }

  /** Flux produits pour Google Merchant Center, Meta et TikTok. */
  @Public() @Get('merchant-feed.xml') @Header('Content-Type', 'application/xml; charset=utf-8')
  async feed(@Query('lang') lang?: string) {
    if (!(await this.settings.enabled('merchant_feed'))) throw new NotFoundException();
    const locale = normalizeLocale(lang);
    const store = await this.settings.get('store');
    const variants = await this.db.variant.findMany({
      where: { isActive: true, deletedAt: null, priceCents: { gt: 0 }, product: { status: 'PUBLISHED', deletedAt: null } },
      include: { product: { include: { translations: true, brand: true, media: { orderBy: { position: 'asc' }, take: 1, include: { media: true } } } } }, take: 20000,
    });
    const items = variants.map((v) => {
      const t = pickTranslation(v.product.translations, locale)!;
      const image = v.imageUrl ?? v.product.media[0]?.media.url ?? '';
      const f = (k: string, value: string) => `<g:${k}>${xml(value)}</g:${k}>`;
      return `<item>${f('id', v.sku)}${f('item_group_id', v.productId)}${f('title', [t.name, ...Object.values((v.options ?? {}) as Record<string, string>)].join(' - '))}${f('description', (t.shortDescription || t.name).slice(0, 5000))}${f('link', `${env().WEB_URL}/${locale}/products/${t.slug}`)}${f('image_link', image)}${f('price', `${(v.priceCents / 100).toFixed(2)} USD`)}${f('availability', !v.trackStock || v.stock > v.reserved ? 'in_stock' : 'out_of_stock')}${f('condition', 'new')}${v.product.brand ? f('brand', v.product.brand.name) : ''}${v.barcode ? f('gtin', v.barcode) : f('identifier_exists', 'no')}</item>`;
    });
    return `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel><title>${xml(store.name)}</title><link>${xml(env().WEB_URL)}</link><description>${xml(store.name)}</description>${items.join('')}</channel></rss>`;
  }
}

@Module({ controllers: [SeoController] })
export class SeoModule {}
