import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { randomBytes } from 'crypto';
import sanitizeHtml from 'sanitize-html';
import { asObject, json } from '../../common/json';
import { localized, pickTranslation, slugify } from '../../common/i18n';
import { paged, PageQuery, paging } from '../../common/pagination';
import { PrismaService } from '../../prisma/prisma.service';
import { BulkDto, ProductDto, ProductTranslationDto, StatusDto, VariantDto } from './dto';
import { SearchService } from './search.service';

export const clean = (html: string) =>
  sanitizeHtml(html, { allowedTags: ['p', 'br', 'strong', 'em', 'u', 'ul', 'ol', 'li', 'h2', 'h3', 'a', 'blockquote'], allowedAttributes: { a: ['href', 'target', 'rel'] }, allowedSchemes: ['https', 'mailto'] });

const txt = (v: unknown, max: number) => String(v ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

/** Guide des tailles / quantites : { cols: ['18"', '24"'], rows: [{ label: 'Box braids', cells: ['4', '6'] }], note } — rebati champ par champ. */
export function cleanGuide(body: string): string | null {
  try {
    const g = JSON.parse(body) as { cols?: unknown[]; rows?: { label?: unknown; cells?: unknown[] }[]; note?: unknown };
    const cols = (Array.isArray(g.cols) ? g.cols : []).slice(0, 8).map((c) => txt(c, 24)).filter(Boolean);
    const rows = (Array.isArray(g.rows) ? g.rows : []).slice(0, 14).map((r) => ({ label: txt(r.label, 60), cells: cols.map((_, i) => txt(Array.isArray(r.cells) ? r.cells[i] : '', 24)) })).filter((r) => r.label);
    if (!cols.length || !rows.length) return null;
    return JSON.stringify({ cols, rows, ...(txt(g.note, 300) ? { note: txt(g.note, 300) } : {}) });
  } catch { return null; }
}

/** Une section de fiche : texte riche, « points forts » ou guide structure. */
export function cleanSection(s: { title?: unknown; body?: unknown; kind?: string }): { title: string; body: string; kind?: string }[] {
  const title = String(s.title ?? '').slice(0, 120);
  if (s.kind === 'guide') { const body = cleanGuide(String(s.body ?? '')); return body ? [{ title, body, kind: 'guide' }] : []; }
  return [{ title, body: clean(String(s.body ?? '')), ...(s.kind === 'highlights' ? { kind: 'highlights' } : {}) }];
}

export const newSku = () => `KLS-${randomBytes(4).toString('hex').toUpperCase()}`;

const adminInclude = {
  translations: true, brand: true, attributeSet: { include: { attributes: true } },
  variants: { where: { deletedAt: null }, orderBy: { position: 'asc' as const } },
  categories: true, media: { orderBy: { position: 'asc' as const }, include: { media: { include: { variants: true } } } },
  related: true,
} satisfies Prisma.ProductInclude;

@Injectable()
export class ProductsService {
  constructor(private readonly db: PrismaService, private readonly search: SearchService) {}

  async list(q: PageQuery & { status?: string; trash?: string; categoryId?: string }) {
    const where: Prisma.ProductWhereInput = {
      deletedAt: q.trash ? { not: null } : null,
      status: ['DRAFT', 'PUBLISHED', 'SCHEDULED', 'ARCHIVED'].includes(q.status ?? '') ? (q.status as 'DRAFT') : undefined,
      categories: q.categoryId ? { some: { categoryId: q.categoryId } } : undefined,
      OR: q.q ? [{ translations: { some: { name: { contains: q.q, mode: 'insensitive' } } } }, { variants: { some: { OR: [{ sku: { contains: q.q, mode: 'insensitive' } }, { barcode: q.q }] } } }] : undefined,
    };
    const [rows, total] = await Promise.all([this.db.product.findMany({ where, include: adminInclude, orderBy: { updatedAt: 'desc' }, ...paging(q) }), this.db.product.count({ where })]);
    return paged(rows, total, q);
  }

  async get(id: string) {
    const p = await this.db.product.findUnique({ where: { id }, include: adminInclude });
    if (!p) throw new NotFoundException('Produit introuvable');
    return { ...p, publishProblems: this.problems(p) };
  }

  async uniqueSlug(locale: string, wanted: string, productId?: string) {
    const base = slugify(wanted);
    for (let i = 0; ; i++) {
      const slug = i === 0 ? base : `${base}-${i + 1}`;
      const taken = await this.db.productTranslation.findUnique({ where: { locale_slug: { locale, slug } } });
      if (!taken || taken.productId === productId) return slug;
    }
  }

  private async saveTranslations(productId: string, list: ProductTranslationDto[]) {
    for (const t of list) {
      const previous = await this.db.productTranslation.findUnique({ where: { productId_locale: { productId, locale: t.locale } } });
      const data = {
        name: t.name.trim(),
        slug: t.slug || !previous ? await this.uniqueSlug(t.locale, t.slug || t.name, productId) : previous.slug,
        shortDescription: t.shortDescription,
        description: t.description === undefined ? undefined : clean(t.description),
        sections: t.sections ? json(t.sections.flatMap((s) => cleanSection(s))) : undefined,
        warning: t.warning, seoTitle: t.seoTitle, seoDescription: t.seoDescription, isAiDraft: t.isAiDraft ?? false,
      };
      await this.db.productTranslation.upsert({ where: { productId_locale: { productId, locale: t.locale } }, create: { productId, locale: t.locale, ...data }, update: data });
    }
  }

  private async saveVariants(productId: string, list: VariantDto[]) {
    const existing = await this.db.variant.findMany({ where: { productId, deletedAt: null } });
    const keep = new Set<string>();
    for (const [position, v] of list.entries()) {
      const { id, stock, sku, options, ...rest } = v;
      const current = existing.find((x) => x.id === id);
      if (id && !current) throw new BadRequestException('Variante inconnue pour ce produit');
      const data = { ...rest, options: options ? json(options) : undefined, position };
      if (current) {
        await this.db.variant.update({ where: { id: current.id }, data: { ...data, sku: sku || current.sku } });
        keep.add(current.id);
      } else {
        const created = await this.db.variant.create({ data: { ...data, productId, sku: sku || newSku(), stock: stock ?? 0 } });
        if (stock) await this.db.stockMovement.create({ data: { variantId: created.id, delta: stock, after: stock, reason: 'initial' } });
        keep.add(created.id);
      }
    }
    // les variantes retirees sont archivees : les anciennes commandes les gardent
    const removed = existing.filter((x) => !keep.has(x.id));
    for (const r of removed) await this.db.variant.update({ where: { id: r.id }, data: { deletedAt: new Date(), isActive: false, sku: `${r.sku}~${r.id.slice(-6)}` } });
    await this.db.cartItem.deleteMany({ where: { variantId: { in: removed.map((r) => r.id) } } });
  }

  private async relations(productId: string, dto: ProductDto) {
    if (dto.categoryIds)
      await this.db.$transaction([this.db.productCategory.deleteMany({ where: { productId } }), this.db.productCategory.createMany({ data: [...new Set(dto.categoryIds)].map((categoryId, position) => ({ productId, categoryId, position })) })]);
    if (dto.mediaIds)
      await this.db.$transaction([this.db.productMedia.deleteMany({ where: { productId } }), this.db.productMedia.createMany({ data: [...new Set(dto.mediaIds)].map((mediaId, position) => ({ productId, mediaId, position })) })]);
    if (dto.relatedIds)
      await this.db.$transaction([this.db.productRelation.deleteMany({ where: { fromId: productId } }), this.db.productRelation.createMany({ data: [...new Set(dto.relatedIds)].filter((id) => id !== productId).map((toId) => ({ fromId: productId, toId })) })]);
  }

  private scalar(dto: ProductDto) {
    const { translations, variants, categoryIds, mediaIds, relatedIds, attributes, documents, complianceDueAt, ...rest } = dto;
    return {
      ...rest,
      attributes: attributes ? json(attributes) : undefined,
      documents: documents ? json(documents) : undefined,
      complianceDueAt: complianceDueAt === undefined ? undefined : complianceDueAt ? new Date(complianceDueAt) : null,
    };
  }

  async create(dto: ProductDto) {
    if (!dto.translations?.length) throw new BadRequestException('Au moins une traduction est requise');
    if (dto.variants) await this.assertFreeSkus(dto.variants);
    const product = await this.db.product.create({ data: this.scalar(dto) });
    await this.saveTranslations(product.id, dto.translations);
    await this.saveVariants(product.id, dto.variants?.length ? dto.variants : [{ priceCents: 0 }]);
    await this.relations(product.id, dto);
    await this.search.refresh(product.id);
    return this.get(product.id);
  }

  private async assertFreeSkus(variants: VariantDto[]) {
    const skus = variants.map((v) => v.sku).filter((s): s is string => !!s);
    if (new Set(skus).size !== skus.length) throw new BadRequestException('SKU en double');
    const taken = await this.db.variant.findMany({ where: { sku: { in: skus }, id: { notIn: variants.map((v) => v.id).filter((x): x is string => !!x) } } });
    if (taken.length) throw new BadRequestException({ code: 'DUPLICATE_SKU', message: `SKU deja utilise : ${taken.map((t) => t.sku).join(', ')}` });
  }

  async update(id: string, dto: ProductDto) {
    const before = await this.get(id);
    if (dto.variants) await this.assertFreeSkus(dto.variants);
    await this.db.product.update({ where: { id }, data: this.scalar(dto) });
    if (dto.translations) await this.saveTranslations(id, dto.translations);
    if (dto.variants) await this.saveVariants(id, dto.variants);
    await this.relations(id, dto);
    await this.search.refresh(id);
    const after = await this.get(id);
    // un produit publie ne doit jamais devenir non conforme
    if (before.status === 'PUBLISHED' && after.publishProblems.length) {
      await this.db.product.update({ where: { id }, data: { status: 'DRAFT' } });
      return this.get(id);
    }
    return after;
  }

  problems(p: Prisma.ProductGetPayload<{ include: typeof adminInclude }>): string[] {
    const out: string[] = [];
    // Le nom est saisi dans la langue par defaut ; les autres langues en sont traduites.
    if (!p.translations.some((t) => t.name?.trim())) out.push('Nom du produit manquant');
    if (!p.variants.some((v) => v.isActive && v.priceCents > 0)) out.push('Aucune variante active avec un prix');
    if (p.translations.some((t) => t.isAiDraft)) out.push('Texte propose par l\'IA a relire et valider');
    const values = asObject(p.attributes);
    for (const a of p.attributeSet?.attributes ?? [])
      if (a.requiredToPublish && (values[a.key] === undefined || values[a.key] === '')) out.push(`Champ obligatoire : ${localized(a.label, 'fr')}`);
    // Prop 65 : l'avertissement doit exister en anglais (traduction automatique ou saisie dans « Traductions »).
    if (p.prop65 && !p.translations.find((t) => t.locale === 'en')?.warning) out.push('Avertissement Californie (Prop 65) en anglais manquant');
    return out;
  }

  async setStatus(id: string, dto: StatusDto) {
    const p = await this.get(id);
    if (p.deletedAt) throw new BadRequestException('Restaurez le produit d\'abord');
    if ((dto.status === 'PUBLISHED' || dto.status === 'SCHEDULED') && p.publishProblems.length)
      throw new BadRequestException({ code: 'NOT_PUBLISHABLE', message: p.publishProblems });
    if (dto.status === 'SCHEDULED' && (!dto.publishAt || new Date(dto.publishAt) <= new Date())) throw new BadRequestException('Date de publication future requise');
    await this.db.product.update({
      where: { id },
      data: { status: dto.status, publishAt: dto.status === 'SCHEDULED' ? new Date(dto.publishAt!) : null, publishedAt: dto.status === 'PUBLISHED' ? (p.publishedAt ?? new Date()) : undefined },
    });
    await this.search.refresh(id);
    return this.get(id);
  }

  async publishScheduled() {
    const due = await this.db.product.findMany({ where: { status: 'SCHEDULED', publishAt: { lte: new Date() }, deletedAt: null } });
    for (const p of due) await this.setStatus(p.id, { status: 'PUBLISHED' }).catch(() => this.db.product.update({ where: { id: p.id }, data: { status: 'DRAFT' } }));
    return due.length;
  }

  async trash(id: string) {
    await this.db.product.update({ where: { id }, data: { deletedAt: new Date(), status: 'DRAFT' } });
    await this.db.cartItem.deleteMany({ where: { variant: { productId: id } } });
    return { ok: true };
  }

  async restore(id: string) {
    await this.db.product.update({ where: { id }, data: { deletedAt: null } });
    await this.search.refresh(id);
    return this.get(id);
  }

  async duplicate(id: string) {
    const p = await this.get(id);
    return this.create({
      brandId: p.brandId, attributeSetId: p.attributeSetId, attributes: asObject(p.attributes), videoUrl: p.videoUrl ?? undefined,
      flammable: p.flammable, lithiumBattery: p.lithiumBattery, fragile: p.fragile, prop65: p.prop65, manufacturer: p.manufacturer ?? undefined, handlingDays: p.handlingDays,
      translations: p.translations.map((t) => ({ locale: t.locale, name: `${t.name} (copie)`, shortDescription: t.shortDescription, description: t.description, sections: t.sections as { title: string; body: string; kind?: string }[], warning: t.warning ?? undefined })),
      variants: p.variants.map((v) => ({ priceCents: v.priceCents, compareAtCents: v.compareAtCents, costCents: v.costCents, weightGrams: v.weightGrams, options: asObject(v.options) as Record<string, string>, trackStock: v.trackStock, lowStockAt: v.lowStockAt })),
      categoryIds: p.categories.map((c) => c.categoryId), mediaIds: p.media.map((m) => m.mediaId),
    });
  }

  async bulk(dto: BulkDto) {
    const failed: { id: string; message: unknown }[] = [];
    for (const id of dto.ids) {
      try {
        if (dto.action === 'publish') await this.setStatus(id, { status: 'PUBLISHED' });
        else if (dto.action === 'draft') await this.setStatus(id, { status: 'DRAFT' });
        else if (dto.action === 'archive') await this.setStatus(id, { status: 'ARCHIVED' });
        else if (dto.action === 'trash') await this.trash(id);
        else if (dto.action === 'restore') await this.restore(id);
        else if (dto.action === 'feature' || dto.action === 'unfeature') await this.db.product.update({ where: { id }, data: { isFeatured: dto.action === 'feature' } });
        else if (dto.action === 'addCategory' || dto.action === 'removeCategory') {
          if (!dto.categoryId) throw new BadRequestException('categoryId requis');
          if (dto.action === 'addCategory') await this.db.productCategory.upsert({ where: { productId_categoryId: { productId: id, categoryId: dto.categoryId } }, create: { productId: id, categoryId: dto.categoryId }, update: {} });
          else await this.db.productCategory.deleteMany({ where: { productId: id, categoryId: dto.categoryId } });
          await this.search.refresh(id);
        } else if (dto.action === 'pricePercent') {
          if (dto.percent === undefined) throw new BadRequestException('percent requis');
          for (const v of await this.db.variant.findMany({ where: { productId: id, deletedAt: null } }))
            await this.db.variant.update({ where: { id: v.id }, data: { priceCents: Math.max(0, Math.round((v.priceCents * (100 + dto.percent)) / 100)) } });
          await this.search.refresh(id);
        }
      } catch (e) {
        failed.push({ id, message: (e as { response?: { message?: unknown } }).response?.message ?? (e as Error).message });
      }
    }
    return { done: dto.ids.length - failed.length, failed };
  }

  async byBarcode(code: string) {
    const v = await this.db.variant.findFirst({ where: { OR: [{ barcode: code }, { sku: code }], deletedAt: null }, include: { product: { include: { translations: true } } } });
    if (!v) return { found: false, code };
    return { found: true, variantId: v.id, productId: v.productId, sku: v.sku, stock: v.stock, name: pickTranslation(v.product.translations, 'fr')?.name };
  }
}
