import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsDateString, IsIn, IsInt, IsObject, IsOptional, IsString, IsUrl, Length, Matches, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import { PageQuery } from '../../common/pagination';

const flag = () => Transform(({ value }) => value === true || value === 'true' || value === '1');

export class ProductListQuery extends PageQuery {
  @ApiPropertyOptional() @IsOptional() @IsString() category?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() collection?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() brand?: string;
  @ApiPropertyOptional({ description: 'centimes' }) @IsOptional() @Type(() => Number) @IsInt() @Min(0) minPrice?: number;
  @ApiPropertyOptional({ description: 'centimes' }) @IsOptional() @Type(() => Number) @IsInt() @Min(0) maxPrice?: number;
  @ApiPropertyOptional() @IsOptional() @flag() @IsBoolean() inStock?: boolean;
  @ApiPropertyOptional() @IsOptional() @flag() @IsBoolean() onSale?: boolean;
  @ApiPropertyOptional({ example: 'material:inox;power:1200|1500' }) @IsOptional() @IsString() @MaxLength(500) attr?: string;
  @ApiPropertyOptional() @IsOptional() @IsIn(['relevance', 'newest', 'price_asc', 'price_desc', 'best', 'featured']) sort?: string;
}

export class TranslationDto {
  @ApiProperty() @Matches(/^[a-z]{2}$/) locale: string;
  @ApiProperty() @IsString() @Length(1, 160) name: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(120) slug?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(20000) description?: string;
}

export class ProductTranslationDto extends TranslationDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(400) shortDescription?: string;
  @ApiPropertyOptional() @IsOptional() @IsArray() @ArrayMaxSize(12) sections?: { title: string; body: string; kind?: string }[];
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(1000) warning?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(160) seoTitle?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(320) seoDescription?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isAiDraft?: boolean;
}

export class VariantDto {
  @ApiPropertyOptional() @IsOptional() @IsString() id?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(60) sku?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(40) barcode?: string;
  @ApiPropertyOptional() @IsOptional() @IsObject() options?: Record<string, string>;
  @ApiProperty() @IsInt() @Min(0) @Max(100_000_000) priceCents: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) compareAtCents?: number | null;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) costCents?: number | null;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) weightGrams?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) lengthMm?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) widthMm?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) heightMm?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() imageUrl?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isActive?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() trackStock?: boolean;
  @ApiPropertyOptional({ description: 'stock initial, a la creation seulement' }) @IsOptional() @IsInt() @Min(0) stock?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) lowStockAt?: number;
}

export class ProductDto {
  @ApiPropertyOptional() @IsOptional() @IsString() brandId?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsString() attributeSetId?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsObject() attributes?: Record<string, unknown>;
  @ApiPropertyOptional() @IsOptional() @IsUrl({ require_tld: false }) videoUrl?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() flammable?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() lithiumBattery?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() fragile?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() prop65?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200) manufacturer?: string;
  @ApiPropertyOptional() @IsOptional() @IsArray() documents?: { name: string; mediaId?: string; url?: string }[];
  @ApiPropertyOptional() @IsOptional() @IsDateString() complianceDueAt?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(60) handlingDays?: number | null;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isFeatured?: boolean;
  @ApiPropertyOptional({ type: [ProductTranslationDto] }) @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => ProductTranslationDto) translations?: ProductTranslationDto[];
  @ApiPropertyOptional({ type: [VariantDto] }) @IsOptional() @IsArray() @ArrayMaxSize(100) @ValidateNested({ each: true }) @Type(() => VariantDto) variants?: VariantDto[];
  @ApiPropertyOptional() @IsOptional() @IsArray() @IsString({ each: true }) categoryIds?: string[];
  @ApiPropertyOptional() @IsOptional() @IsArray() @IsString({ each: true }) mediaIds?: string[];
  @ApiPropertyOptional() @IsOptional() @IsArray() @IsString({ each: true }) relatedIds?: string[];
}

export class StatusDto {
  @ApiProperty() @IsIn(['DRAFT', 'PUBLISHED', 'SCHEDULED', 'ARCHIVED']) status: 'DRAFT' | 'PUBLISHED' | 'SCHEDULED' | 'ARCHIVED';
  @ApiPropertyOptional() @IsOptional() @IsDateString() publishAt?: string;
}

export class BulkDto {
  @ApiProperty() @IsArray() @ArrayMaxSize(500) @IsString({ each: true }) ids: string[];
  @ApiProperty() @IsIn(['publish', 'draft', 'archive', 'trash', 'restore', 'addCategory', 'removeCategory', 'pricePercent', 'feature', 'unfeature']) action: string;
  @ApiPropertyOptional() @IsOptional() @IsString() categoryId?: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(-90) @Max(500) percent?: number;
}

export class CategoryDto {
  @ApiPropertyOptional() @IsOptional() @IsString() parentId?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsInt() position?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(20) color?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() imageId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() imageUrl?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() bannerUrl?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(40) icon?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isActive?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsDateString() startsAt?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsDateString() endsAt?: string | null;
  @ApiPropertyOptional({ type: [TranslationDto] }) @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => TranslationDto) translations?: TranslationDto[];
}

export class ReorderItem {
  @ApiProperty() @IsString() id: string;
  @ApiProperty() @IsInt() position: number;
  @ApiPropertyOptional() @IsOptional() @IsString() parentId?: string | null;
}
export class ReorderDto {
  @ApiProperty({ type: [ReorderItem] }) @IsArray() @ArrayMaxSize(500) @ValidateNested({ each: true }) @Type(() => ReorderItem) items: ReorderItem[];
}

export class CollectionDto {
  @ApiPropertyOptional() @IsOptional() @IsString() key?: string;
  @ApiPropertyOptional() @IsOptional() @IsIn(['MANUAL', 'AUTOMATIC']) type?: 'MANUAL' | 'AUTOMATIC';
  @ApiPropertyOptional() @IsOptional() @IsObject() rules?: Record<string, unknown>;
  @ApiPropertyOptional() @IsOptional() @IsString() imageUrl?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() color?: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() position?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isActive?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() showOnHome?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsDateString() startsAt?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsDateString() endsAt?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsArray() @IsString({ each: true }) productIds?: string[];
  @ApiPropertyOptional({ type: [TranslationDto] }) @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => TranslationDto) translations?: TranslationDto[];
}

export class BrandDto {
  @ApiProperty() @IsString() @Length(1, 80) name: string;
  @ApiPropertyOptional() @IsOptional() @IsString() logoUrl?: string;
}

export class AttributeDto {
  @ApiProperty() @Matches(/^[a-zA-Z][a-zA-Z0-9_]{0,40}$/) key: string;
  @ApiProperty() @IsObject() label: Record<string, string>;
  @ApiPropertyOptional() @IsOptional() @IsIn(['text', 'longtext', 'number', 'boolean', 'select', 'date']) type?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() unit?: string;
  @ApiPropertyOptional() @IsOptional() @IsArray() options?: string[];
  @ApiPropertyOptional() @IsOptional() @IsBoolean() requiredToPublish?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() filterable?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() translatable?: boolean;
}
export class AttributeSetDto {
  @ApiPropertyOptional() @IsOptional() @IsString() key?: string;
  @ApiProperty() @IsObject() name: Record<string, string>;
  @ApiProperty({ type: [AttributeDto] }) @IsArray() @ArrayMaxSize(60) @ValidateNested({ each: true }) @Type(() => AttributeDto) attributes: AttributeDto[];
}

export class SynonymDto {
  @ApiProperty() @Matches(/^[a-z]{2}$/) locale: string;
  @ApiProperty() @IsArray() @IsString({ each: true }) terms: string[];
}
