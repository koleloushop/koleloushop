import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { foldText } from '../../common/i18n';
import { env } from '../../config/env';
import { PrismaService } from '../../prisma/prisma.service';
import { QueueService } from '../core/queue.service';

/**
 * Recherche tolerante aux fautes, aux accents et aux synonymes, dans les 3 langues.
 * PostgreSQL (trigrammes) par defaut ; Meilisearch si MEILI_HOST est configure.
 */
@Injectable()
export class SearchService implements OnModuleInit {
  private readonly logger = new Logger('Search');
  constructor(private readonly db: PrismaService, private readonly queue: QueueService) {}

  onModuleInit() {
    this.queue.register('search.index', (d: { productId: string }) => this.index(d.productId));
  }

  /** Reconstruit le texte indexe d'un produit (toutes langues). */
  async refresh(productId: string) {
    const p = await this.db.product.findUnique({
      where: { id: productId },
      include: { translations: true, brand: true, variants: { where: { deletedAt: null } }, categories: { include: { category: { include: { translations: true } } } } },
    });
    if (!p) return;
    const text = foldText([
      ...p.translations.flatMap((t) => [t.name, t.shortDescription]),
      p.brand?.name ?? '',
      ...p.variants.flatMap((v) => [v.sku, v.barcode ?? '', ...Object.values((v.options ?? {}) as Record<string, string>)]),
      ...p.categories.flatMap((c) => c.category.translations.map((t) => t.name)),
    ].join(' '));
    const prices = p.variants.filter((v) => v.isActive).map((v) => v.priceCents);
    await this.db.product.update({ where: { id: productId }, data: { searchText: text, minPriceCents: prices.length ? Math.min(...prices) : 0 } });
    if (env().MEILI_HOST) await this.queue.add('search.index', { productId });
  }

  private async meili(path: string, method: string, body?: unknown): Promise<any> {
    const res = await fetch(`${env().MEILI_HOST}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...(env().MEILI_KEY ? { Authorization: `Bearer ${env().MEILI_KEY}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error(`Meilisearch ${res.status}`);
    return res.json();
  }

  private async index(productId: string) {
    const p = await this.db.product.findUnique({ where: { id: productId } });
    if (!p || p.deletedAt || p.status !== 'PUBLISHED') await this.meili(`/indexes/products/documents/${productId}`, 'DELETE');
    else await this.meili('/indexes/products/documents?primaryKey=id', 'POST', [{ id: p.id, text: p.searchText, sales: p.salesCount }]);
  }

  private async expand(query: string, locale: string): Promise<string[]> {
    const folded = foldText(query);
    const groups = await this.db.searchSynonym.findMany({ where: { locale } });
    const extra = groups.filter((g) => g.terms.some((t) => foldText(t) === folded)).flatMap((g) => g.terms.map(foldText));
    return [...new Set([folded, ...extra])].filter(Boolean).slice(0, 8);
  }

  /** Identifiants tries par pertinence. */
  async ids(query: string, locale: string, limit = 400): Promise<string[]> {
    const terms = await this.expand(query, locale);
    if (!terms.length) return [];
    if (env().MEILI_HOST) {
      try {
        const out = await this.meili('/indexes/products/search', 'POST', { q: terms[0], limit });
        return out.hits.map((h: { id: string }) => h.id);
      } catch (e) {
        this.logger.warn(`${(e as Error).message} : repli sur PostgreSQL`);
      }
    }
    const scores = new Map<string, number>();
    for (const term of terms) {
      const words = term.split(' ').filter(Boolean).slice(0, 6);
      const like = words.map((w) => `%${w.replace(/[\\%_]/g, '\\$&')}%`);
      const rows = await this.db.$queryRaw<{ id: string; score: number }[]>`
        SELECT "id",
               (CASE WHEN "searchText" LIKE ALL (${like}::text[]) THEN 1 ELSE 0 END)
               + word_similarity(${term}, "searchText") AS score
        FROM "Product"
        WHERE "deletedAt" IS NULL AND "status" = 'PUBLISHED'
          AND ("searchText" LIKE ALL (${like}::text[]) OR word_similarity(${term}, "searchText") > 0.45)
        ORDER BY score DESC, "salesCount" DESC
        LIMIT ${limit}`;
      for (const r of rows) scores.set(r.id, Math.max(scores.get(r.id) ?? 0, Number(r.score)));
    }
    return [...scores.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
  }

  async log(query: string, locale: string, results: number) {
    await this.db.searchLog.create({ data: { query: foldText(query).slice(0, 100), locale, results } });
  }
}
