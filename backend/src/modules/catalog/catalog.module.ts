import { Global, Module } from '@nestjs/common';
import { AdminCatalogController, AdminProductsController } from './admin.controller';
import { ImportService } from './import.service';
import { ProductsService } from './products.service';
import { CatalogController } from './public.controller';
import { SearchService } from './search.service';
import { StorefrontService } from './storefront.service';

@Global()
@Module({
  controllers: [CatalogController, AdminProductsController, AdminCatalogController],
  providers: [StorefrontService, ProductsService, ImportService, SearchService],
  exports: [StorefrontService, ProductsService, SearchService],
})
export class CatalogModule {}
