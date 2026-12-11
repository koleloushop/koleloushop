import { Controller, Get, Param, Query, Req } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AppRequest, Lang, OptionalAuth, Public } from '../../common/decorators';
import { PrismaService } from '../../prisma/prisma.service';
import { ProductListQuery } from './dto';
import { StorefrontService } from './storefront.service';

@ApiTags('Boutique - Catalogue')
@Controller()
export class CatalogController {
  constructor(private readonly store: StorefrontService, private readonly db: PrismaService) {}

  @Public() @Get('catalog/categories')
  tree(@Lang() lang: string) { return this.store.tree(lang); }

  @Public() @Get('catalog/categories/:slug')
  category(@Param('slug') slug: string, @Lang() lang: string) { return this.store.category(slug, lang); }

  @Public() @Get('catalog/collections')
  collections(@Lang() lang: string) { return this.store.collections(lang); }

  @Public() @Get('catalog/brands')
  brands() { return this.db.brand.findMany({ where: { products: { some: { status: 'PUBLISHED', deletedAt: null } } }, orderBy: { name: 'asc' } }); }

  @Public() @Get('products')
  products(@Query() q: ProductListQuery, @Lang() lang: string) { return this.store.list(q, lang); }

  @Public() @Get('search/suggest')
  suggest(@Query('q') q: string, @Lang() lang: string) { return this.store.suggest(String(q ?? '').slice(0, 80), lang); }

  @Public() @Get('products/barcode/:code')
  barcode(@Param('code') code: string, @Lang() lang: string) { return this.store.byBarcode(code, lang); }

  @Public() @Get('products/by-ids')
  byIds(@Query('ids') ids: string, @Lang() lang: string) { return this.store.cardsByIds(String(ids ?? '').split(',').filter(Boolean).slice(0, 48), lang); }

  @Public() @Get('products/:slug/compare')
  compare(@Param('slug') slug: string, @Query('with') withIds: string, @Lang() lang: string) { return this.store.compare(slug, String(withIds ?? '').split(',').filter(Boolean).slice(0, 3), lang); }

  /** ?preview=1 : l'equipe voit un brouillon avant publication. */
  @OptionalAuth() @Get('products/:slug')
  product(@Param('slug') slug: string, @Lang() lang: string, @Query('preview') preview: string, @Req() req: AppRequest) {
    const allowed = !!preview && !!req.user?.isStaff && (req.user.permissions.includes('*') || req.user.permissions.includes('catalog.read'));
    return this.store.detail(slug, lang, allowed);
  }
}
