import { BadRequestException, Body, Controller, Delete, Get, Param, Patch, Post, Put, Query, Res, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { AuthUser, Can, CurrentUser } from '../../common/decorators';
import { slugify } from '../../common/i18n';
import { json } from '../../common/json';
import { PageQuery } from '../../common/pagination';
import { PrismaService } from '../../prisma/prisma.service';
import { descendants } from './category-tree';
import { AttributeSetDto, BrandDto, BulkDto, CategoryDto, CollectionDto, ProductDto, ReorderDto, StatusDto, SynonymDto, TranslationDto } from './dto';
import { ImportService } from './import.service';
import { ProductsService } from './products.service';

class AdminProductQuery extends PageQuery {
  status?: string;
  trash?: string;
  categoryId?: string;
}

@ApiTags('Admin - Produits')
@ApiBearerAuth()
@Controller('admin/products')
export class AdminProductsController {
  constructor(private readonly products: ProductsService, private readonly io: ImportService) {}

  @Can('catalog.read') @Get()
  list(@Query() q: PageQuery, @Query('status') status?: string, @Query('trash') trash?: string, @Query('categoryId') categoryId?: string) {
    return this.products.list(Object.assign(q, { status, trash, categoryId }) as AdminProductQuery);
  }

  @Can('catalog.read') @Get('export')
  async export(@Query('format') format: string, @Res() res: Response) {
    const kind = format === 'xlsx' ? 'xlsx' : 'csv';
    res.setHeader('Content-Type', kind === 'csv' ? 'text/csv; charset=utf-8' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="products.${kind}"`);
    res.send(await this.io.export(kind));
  }

  @Can('catalog.write') @Post('import')
  @ApiConsumes('multipart/form-data') @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 5_000_000 } }))
  import(@UploadedFile() file: Express.Multer.File, @Query('dryRun') dryRun: string, @CurrentUser() u: AuthUser) {
    return this.io.import(file, dryRun === '1' || dryRun === 'true', u.id);
  }

  @Can('catalog.read') @Get('barcode/:code') barcode(@Param('code') code: string) { return this.products.byBarcode(code); }
  @Can('catalog.write') @Post('bulk') bulk(@Body() dto: BulkDto) { return this.products.bulk(dto); }
  @Can('catalog.read') @Get(':id') get(@Param('id') id: string) { return this.products.get(id); }
  @Can('catalog.write') @Post() create(@Body() dto: ProductDto) { return this.products.create(dto); }
  @Can('catalog.write') @Patch(':id') update(@Param('id') id: string, @Body() dto: ProductDto) { return this.products.update(id, dto); }
  @Can('catalog.write') @Put(':id/status') status(@Param('id') id: string, @Body() dto: StatusDto) { return this.products.setStatus(id, dto); }
  @Can('catalog.write') @Post(':id/duplicate') duplicate(@Param('id') id: string) { return this.products.duplicate(id); }
  @Can('catalog.write') @Delete(':id') trash(@Param('id') id: string) { return this.products.trash(id); }
  @Can('catalog.write') @Post(':id/restore') restore(@Param('id') id: string) { return this.products.restore(id); }
}

@ApiTags('Admin - Rayons, collections, marques')
@ApiBearerAuth()
@Controller('admin/catalog')
export class AdminCatalogController {
  constructor(private readonly db: PrismaService) {}

  private async slug(model: 'category' | 'collection', locale: string, wanted: string, ownerId: string) {
    const base = slugify(wanted);
    for (let i = 0; ; i++) {
      const slug = i ? `${base}-${i + 1}` : base;
      const taken = model === 'category'
        ? (await this.db.categoryTranslation.findUnique({ where: { locale_slug: { locale, slug } } }))?.categoryId
        : (await this.db.collectionTranslation.findUnique({ where: { locale_slug: { locale, slug } } }))?.collectionId;
      if (!taken || taken === ownerId) return slug;
    }
  }

  private async categoryTranslations(categoryId: string, list: TranslationDto[]) {
    for (const t of list) {
      const old = await this.db.categoryTranslation.findUnique({ where: { categoryId_locale: { categoryId, locale: t.locale } } });
      const data = { name: t.name, description: t.description ?? old?.description ?? '', slug: t.slug || !old ? await this.slug('category', t.locale, t.slug || t.name, categoryId) : old.slug };
      await this.db.categoryTranslation.upsert({ where: { categoryId_locale: { categoryId, locale: t.locale } }, create: { categoryId, locale: t.locale, ...data }, update: data });
    }
  }

  private dates<T extends { startsAt?: string | null; endsAt?: string | null }>(dto: T) {
    const d = (v?: string | null) => (v === undefined ? undefined : v ? new Date(v) : null);
    return { startsAt: d(dto.startsAt), endsAt: d(dto.endsAt) };
  }

  /** Un rayon ne peut pas devenir son propre sous-rayon. */
  private async assertParent(id: string | null, parentId?: string | null) {
    if (!id || !parentId) return;
    const all = await this.db.category.findMany({ select: { id: true, parentId: true } });
    if (descendants(all, id).includes(parentId)) throw new BadRequestException('Deplacement impossible : boucle dans les rayons');
  }

  @Can('catalog.read') @Get('categories')
  categories(@Query('trash') trash?: string) {
    return this.db.category.findMany({ where: { deletedAt: trash ? { not: null } : null }, include: { translations: true, _count: { select: { products: true } } }, orderBy: [{ parentId: 'asc' }, { position: 'asc' }] });
  }

  @Can('catalog.write') @Post('categories')
  async createCategory(@Body() dto: CategoryDto) {
    if (!dto.translations?.length) throw new BadRequestException('Au moins une traduction est requise');
    const { translations, startsAt, endsAt, position, ...rest } = dto;
    // Sans ordre precis, le nouveau rayon se place a la fin de son niveau.
    const pos = position ?? (await this.db.category.count({ where: { parentId: rest.parentId ?? null, deletedAt: null } }));
    const c = await this.db.category.create({ data: { ...rest, position: pos, ...this.dates(dto) } });
    await this.categoryTranslations(c.id, translations);
    return this.db.category.findUnique({ where: { id: c.id }, include: { translations: true } });
  }

  @Can('catalog.write') @Put('categories/order')
  async reorder(@Body() dto: ReorderDto) {
    for (const i of dto.items) {
      await this.assertParent(i.id, i.parentId);
      await this.db.category.update({ where: { id: i.id }, data: { position: i.position, parentId: i.parentId } });
    }
    return { ok: true };
  }

  @Can('catalog.write') @Patch('categories/:id')
  async updateCategory(@Param('id') id: string, @Body() dto: CategoryDto) {
    await this.assertParent(id, dto.parentId);
    const { translations, startsAt, endsAt, position, ...rest } = dto;
    await this.db.category.update({ where: { id }, data: { ...rest, ...(position !== null && position !== undefined ? { position } : {}), ...this.dates(dto) } });
    if (translations) await this.categoryTranslations(id, translations);
    return this.db.category.findUnique({ where: { id }, include: { translations: true } });
  }

  /** Corbeille : le rayon et ses sous-rayons sont masques, restaurables. */
  @Can('catalog.write') @Delete('categories/:id')
  async trashCategory(@Param('id') id: string) {
    const all = await this.db.category.findMany({ select: { id: true, parentId: true } });
    const ids = descendants(all, id);
    await this.db.category.updateMany({ where: { id: { in: ids }, deletedAt: null }, data: { deletedAt: new Date() } });
    return { removed: ids.length };
  }

  @Can('catalog.write') @Post('categories/:id/restore')
  async restoreCategory(@Param('id') id: string) {
    const all = await this.db.category.findMany({ select: { id: true, parentId: true } });
    await this.db.category.updateMany({ where: { id: { in: descendants(all, id) } }, data: { deletedAt: null } });
    return { ok: true };
  }

  @Can('catalog.read') @Get('collections')
  collections() { return this.db.collection.findMany({ include: { translations: true, products: { orderBy: { position: 'asc' } } }, orderBy: { position: 'asc' } }); }

  private async saveCollection(id: string, dto: CollectionDto) {
    for (const t of dto.translations ?? []) {
      const old = await this.db.collectionTranslation.findUnique({ where: { collectionId_locale: { collectionId: id, locale: t.locale } } });
      const data = { name: t.name, description: t.description ?? old?.description ?? '', slug: t.slug || !old ? await this.slug('collection', t.locale, t.slug || t.name, id) : old.slug };
      await this.db.collectionTranslation.upsert({ where: { collectionId_locale: { collectionId: id, locale: t.locale } }, create: { collectionId: id, locale: t.locale, ...data }, update: data });
    }
    if (dto.productIds)
      await this.db.$transaction([this.db.collectionProduct.deleteMany({ where: { collectionId: id } }), this.db.collectionProduct.createMany({ data: [...new Set(dto.productIds)].map((productId, position) => ({ collectionId: id, productId, position })) })]);
    return this.db.collection.findUnique({ where: { id }, include: { translations: true, products: true } });
  }

  private collectionData(dto: CollectionDto) {
    const { translations, productIds, rules, startsAt, endsAt, key, ...rest } = dto;
    return { ...rest, rules: rules ? json(rules) : undefined, ...this.dates(dto) };
  }

  @Can('catalog.write') @Post('collections')
  async createCollection(@Body() dto: CollectionDto) {
    if (!dto.translations?.length) throw new BadRequestException('Au moins une traduction est requise');
    const c = await this.db.collection.create({ data: { ...this.collectionData(dto), key: slugify(dto.key ?? dto.translations[0].name) } });
    return this.saveCollection(c.id, dto);
  }

  @Can('catalog.write') @Patch('collections/:id')
  async updateCollection(@Param('id') id: string, @Body() dto: CollectionDto) {
    await this.db.collection.update({ where: { id }, data: this.collectionData(dto) });
    return this.saveCollection(id, dto);
  }

  @Can('catalog.write') @Delete('collections/:id')
  deleteCollection(@Param('id') id: string) { return this.db.collection.delete({ where: { id } }); }

  @Can('catalog.read') @Get('brands') brands() { return this.db.brand.findMany({ orderBy: { name: 'asc' }, include: { _count: { select: { products: true } } } }); }
  @Can('catalog.write') @Post('brands') createBrand(@Body() dto: BrandDto) { return this.db.brand.create({ data: { ...dto, slug: slugify(dto.name) } }); }
  @Can('catalog.write') @Patch('brands/:id') updateBrand(@Param('id') id: string, @Body() dto: BrandDto) { return this.db.brand.update({ where: { id }, data: dto }); }
  @Can('catalog.write') @Delete('brands/:id') deleteBrand(@Param('id') id: string) { return this.db.brand.delete({ where: { id } }); }

  @Can('catalog.read') @Get('attribute-sets')
  sets() { return this.db.attributeSet.findMany({ include: { attributes: { orderBy: { position: 'asc' } } } }); }

  @Can('catalog.write') @Post('attribute-sets')
  createSet(@Body() dto: AttributeSetDto) {
    return this.db.attributeSet.create({
      data: { key: slugify(dto.key ?? dto.name.en ?? Object.values(dto.name)[0]), name: dto.name, attributes: { create: dto.attributes.map((a, position) => ({ ...a, label: a.label, options: a.options ?? [], position })) } },
      include: { attributes: true },
    });
  }

  @Can('catalog.write') @Put('attribute-sets/:id')
  async updateSet(@Param('id') id: string, @Body() dto: AttributeSetDto) {
    await this.db.$transaction([
      this.db.attribute.deleteMany({ where: { setId: id } }),
      this.db.attributeSet.update({ where: { id }, data: { name: dto.name, attributes: { create: dto.attributes.map((a, position) => ({ ...a, options: a.options ?? [], position })) } } }),
    ]);
    return this.db.attributeSet.findUnique({ where: { id }, include: { attributes: { orderBy: { position: 'asc' } } } });
  }

  @Can('catalog.write') @Delete('attribute-sets/:id') deleteSet(@Param('id') id: string) { return this.db.attributeSet.delete({ where: { id } }); }

  @Can('catalog.read') @Get('synonyms') synonyms() { return this.db.searchSynonym.findMany(); }
  @Can('catalog.write') @Post('synonyms') addSynonym(@Body() dto: SynonymDto) { return this.db.searchSynonym.create({ data: dto }); }
  @Can('catalog.write') @Delete('synonyms/:id') removeSynonym(@Param('id') id: string) { return this.db.searchSynonym.delete({ where: { id } }); }
}
