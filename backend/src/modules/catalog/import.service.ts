import { BadRequestException, Injectable } from '@nestjs/common';
import { parse } from 'csv-parse/sync';
import { stringify } from 'csv-stringify/sync';
import { Workbook } from 'exceljs';
import { PrismaService } from '../../prisma/prisma.service';
import { ProductsService } from './products.service';

export const COLUMNS = ['sku', 'barcode', 'name_en', 'name_es', 'name_fr', 'description_en', 'description_es', 'description_fr', 'brand', 'category', 'price', 'compare_at', 'cost', 'stock', 'weight_g', 'option', 'status'] as const;
type Row = Partial<Record<(typeof COLUMNS)[number], string>>;

/** Evite qu'un tableur execute une cellule commencant par = + - @ */
export const safeCell = (v: unknown) => (typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : v);

const cents = (v?: string) => {
  if (v === undefined || v.trim() === '') return undefined;
  const n = Number(v.replace(/[$\s]/g, '').replace(',', '.'));
  if (!Number.isFinite(n) || n < 0) throw new Error(`Montant invalide : ${v}`);
  return Math.round(n * 100);
};

@Injectable()
export class ImportService {
  constructor(private readonly db: PrismaService, private readonly products: ProductsService) {}

  async rows(): Promise<Row[]> {
    const variants = await this.db.variant.findMany({
      where: { deletedAt: null, product: { deletedAt: null } },
      include: { product: { include: { translations: true, brand: true, categories: { include: { category: { include: { translations: true } } } } } } },
      orderBy: { sku: 'asc' },
    });
    return variants.map((v) => {
      const t = (l: string) => v.product.translations.find((x) => x.locale === l);
      return {
        sku: v.sku, barcode: v.barcode ?? '', name_en: t('en')?.name ?? '', name_es: t('es')?.name ?? '', name_fr: t('fr')?.name ?? '',
        description_en: t('en')?.description ?? '', description_es: t('es')?.description ?? '', description_fr: t('fr')?.description ?? '',
        brand: v.product.brand?.name ?? '', category: v.product.categories[0]?.category.translations.find((x) => x.locale === 'en')?.slug ?? '',
        price: (v.priceCents / 100).toFixed(2), compare_at: v.compareAtCents ? (v.compareAtCents / 100).toFixed(2) : '', cost: v.costCents ? (v.costCents / 100).toFixed(2) : '',
        stock: String(v.stock), weight_g: String(v.weightGrams), option: Object.values((v.options ?? {}) as Record<string, string>).join(' / '), status: v.product.status.toLowerCase(),
      };
    });
  }

  async export(format: 'csv' | 'xlsx'): Promise<Buffer> {
    const rows = (await this.rows()).map((r) => Object.fromEntries(COLUMNS.map((c) => [c, safeCell(r[c] ?? '')])));
    if (format === 'csv') return Buffer.from('﻿' + stringify(rows, { header: true, columns: [...COLUMNS] }), 'utf8');
    const book = new Workbook();
    const sheet = book.addWorksheet('Products');
    sheet.columns = COLUMNS.map((c) => ({ header: c, key: c, width: c.startsWith('description') ? 50 : 18 }));
    sheet.addRows(rows);
    sheet.getRow(1).font = { bold: true };
    sheet.views = [{ state: 'frozen', ySplit: 1 }];
    return Buffer.from(await book.xlsx.writeBuffer());
  }

  private async read(file: Express.Multer.File): Promise<Row[]> {
    if (/\.xlsx$/i.test(file.originalname)) {
      const book = new Workbook();
      await book.xlsx.load(file.buffer as unknown as ArrayBuffer);
      const sheet = book.worksheets[0];
      if (!sheet) return [];
      const header = (sheet.getRow(1).values as unknown[]).map((v) => String(v ?? '').trim().toLowerCase());
      const out: Row[] = [];
      sheet.eachRow((row, n) => {
        if (n === 1) return;
        const record: Record<string, string> = {};
        header.forEach((h, i) => { if (h) record[h] = String(row.getCell(i).text ?? '').trim(); });
        out.push(record);
      });
      return out;
    }
    const text = file.buffer.toString('utf8');
    const delimiter = (text.split('\n')[0] ?? '').includes(';') ? ';' : ',';
    return parse(text, { columns: (h: string[]) => h.map((c) => c.trim().toLowerCase()), bom: true, skip_empty_lines: true, trim: true, delimiter }) as Row[];
  }

  /** dryRun : verifie le fichier sans rien enregistrer. Les nouveaux produits arrivent en brouillon. */
  async import(file: Express.Multer.File | undefined, dryRun: boolean, userId: string) {
    if (!file) throw new BadRequestException('Fichier manquant');
    let rows: Row[];
    try { rows = await this.read(file); } catch (e) { throw new BadRequestException(`Fichier illisible : ${(e as Error).message}`); }
    if (rows.length > 3000) throw new BadRequestException('3000 lignes maximum par import');
    const report = { total: rows.length, created: 0, updated: 0, errors: [] as { line: number; message: string }[], dryRun };
    for (const [i, row] of rows.entries()) {
      try {
        const variant = row.sku ? await this.db.variant.findUnique({ where: { sku: row.sku } }) : null;
        const price = cents(row.price);
        const compare = cents(row.compare_at);
        const cost = cents(row.cost);
        const stock = row.stock?.trim() ? Number.parseInt(row.stock, 10) : undefined;
        if (stock !== undefined && (!Number.isInteger(stock) || stock < 0)) throw new Error('Stock invalide');
        const translations = (['en', 'es', 'fr'] as const).filter((l) => row[`name_${l}`]).map((l) => ({ locale: l, name: row[`name_${l}`]!, description: row[`description_${l}`] || undefined }));
        const category = row.category ? await this.db.categoryTranslation.findFirst({ where: { OR: [{ slug: row.category }, { name: { equals: row.category, mode: 'insensitive' } }] } }) : null;
        if (row.category && !category) throw new Error(`Rayon inconnu : ${row.category}`);
        if (!variant) {
          if (!translations.length || price === undefined) throw new Error('name_en et price sont requis pour un nouveau produit');
          if (!dryRun) {
            const brand = row.brand ? await this.brand(row.brand) : null;
            await this.products.create({ translations, brandId: brand?.id, categoryIds: category ? [category.categoryId] : [], variants: [{ sku: row.sku || undefined, barcode: row.barcode || undefined, priceCents: price, compareAtCents: compare, costCents: cost, stock, weightGrams: row.weight_g ? Number(row.weight_g) : 0, options: row.option ? { option: row.option } : {} }] });
          }
          report.created++;
        } else {
          if (!dryRun) {
            await this.db.variant.update({ where: { id: variant.id }, data: { priceCents: price, compareAtCents: compare, costCents: cost, barcode: row.barcode || undefined, weightGrams: row.weight_g ? Number(row.weight_g) : undefined } });
            if (stock !== undefined && stock !== variant.stock) {
              await this.db.variant.update({ where: { id: variant.id }, data: { stock } });
              await this.db.stockMovement.create({ data: { variantId: variant.id, delta: stock - variant.stock, after: stock, reason: 'import', userId } });
            }
            await this.products.update(variant.productId, { translations: translations.length ? translations : undefined, categoryIds: category ? [category.categoryId] : undefined });
          }
          report.updated++;
        }
      } catch (e) {
        report.errors.push({ line: i + 2, message: (e as Error).message });
      }
    }
    return report;
  }

  private async brand(name: string) {
    const found = await this.db.brand.findFirst({ where: { name: { equals: name, mode: 'insensitive' } } });
    return found ?? this.db.brand.create({ data: { name, slug: `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}` } });
  }
}
