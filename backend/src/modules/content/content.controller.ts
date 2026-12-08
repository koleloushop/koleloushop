import { BadRequestException, Body, Controller, Delete, Get, NotFoundException, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsDateString, IsIn, IsInt, IsObject, IsOptional, IsString, Length, Matches, MaxLength, ValidateNested } from 'class-validator';
import { Can, Lang, Public } from '../../common/decorators';
import { slugify } from '../../common/i18n';
import { asObject, json } from '../../common/json';
import { PrismaService } from '../../prisma/prisma.service';
import { clean } from '../catalog/products.service';
import { SETTING_DEFAULTS } from '../core/settings.defaults';
import { SettingsService } from '../core/settings.service';
import { BLOCK_TYPES, ContentService } from './content.service';

class PageTranslationDto {
  @ApiProperty() @Matches(/^[a-z]{2}$/) locale: string;
  @ApiProperty() @IsString() @Length(1, 160) title: string;
  @ApiPropertyOptional() @IsOptional() @IsString() slug?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(60000) body?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() seoTitle?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() seoDescription?: string;
}
class PageDto {
  @ApiPropertyOptional() @IsOptional() @IsString() key?: string;
  @ApiPropertyOptional() @IsOptional() @IsIn(['custom', 'legal', 'home']) type?: string;
  @ApiPropertyOptional() @IsOptional() @IsIn(['draft', 'published', 'scheduled']) status?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() publishAt?: string;
  @ApiPropertyOptional({ type: [PageTranslationDto] }) @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => PageTranslationDto) translations?: PageTranslationDto[];
}
class BlockDto {
  @ApiProperty({ enum: BLOCK_TYPES }) @IsIn(BLOCK_TYPES) type: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() position?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isActive?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsObject() config?: Record<string, unknown>;
  @ApiPropertyOptional() @IsOptional() @IsObject() content?: Record<string, unknown>;
  @ApiPropertyOptional() @IsOptional() @IsDateString() startsAt?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsDateString() endsAt?: string | null;
}
class OrderDto {
  @ApiProperty() @IsArray() @ArrayMaxSize(200) @IsString({ each: true }) ids: string[];
}
class MenuDto {
  @ApiProperty() @IsArray() @ArrayMaxSize(40) items: unknown[];
}
class BannerDto {
  @ApiPropertyOptional() @IsOptional() @IsString() placement?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() imageUrl?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() mobileImageUrl?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200) background?: string;
  @ApiPropertyOptional() @IsOptional() @IsObject() content?: Record<string, unknown>;
  @ApiPropertyOptional() @IsOptional() @IsString() url?: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() position?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isActive?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsDateString() startsAt?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsDateString() endsAt?: string | null;
}
class FaqDto {
  @ApiPropertyOptional() @IsOptional() @IsString() topic?: string;
  @ApiProperty({ example: { en: { question: '?', answer: '...' } } }) @IsObject() content: Record<string, unknown>;
  @ApiPropertyOptional() @IsOptional() @IsInt() position?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isActive?: boolean;
}
class LanguageDto {
  @ApiProperty() @Matches(/^[a-z]{2}$/) code: string;
  @ApiProperty() @IsString() @Length(2, 40) name: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isActive?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isDefault?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsInt() position?: number;
}
class StringsDto {
  @ApiProperty({ example: { 'cart.title': 'My cart' } }) @IsObject() values: Record<string, string>;
}
class ThemeDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(1, 60) name?: string;
  @ApiProperty() @IsObject() tokens: Record<string, unknown>;
}
class FeatureDto {
  @ApiProperty() @IsBoolean() enabled: boolean;
}

const dates = (d: { startsAt?: string | null; endsAt?: string | null }) => {
  const f = (v?: string | null) => (v === undefined ? undefined : v ? new Date(v) : null);
  return { startsAt: f(d.startsAt), endsAt: f(d.endsAt) };
};

/** Un nouveau reglage doit garder le type attendu. */
export function validateSetting(key: string, patch: Record<string, unknown>) {
  const def = SETTING_DEFAULTS[key];
  if (!def) throw new NotFoundException('Reglage inconnu');
  for (const [k, v] of Object.entries(patch)) {
    if (!(k in def.value)) throw new BadRequestException(`Champ inconnu : ${k}`);
    const expected = def.value[k];
    if (expected === null || v === null) continue;
    if (Array.isArray(expected) !== Array.isArray(v) || typeof expected !== typeof v) throw new BadRequestException(`Type invalide pour ${k}`);
    if (typeof v === 'number' && (!Number.isFinite(v) || v < 0)) throw new BadRequestException(`Valeur invalide pour ${k}`);
  }
}

/** Les couleurs et mesures du theme finissent dans du CSS : seules des valeurs simples sont admises. */
export function validateTokens(tokens: unknown, depth = 0): void {
  for (const [k, v] of Object.entries(asObject(tokens))) {
    if (!/^[a-zA-Z][a-zA-Z0-9_-]{0,40}$/.test(k)) throw new BadRequestException(`Nom de variable invalide : ${k}`);
    if (v && typeof v === 'object' && depth < 2) validateTokens(v, depth + 1);
    else if (typeof v !== 'number' && !(typeof v === 'string' && /^[#a-zA-Z0-9 ,.()%'"-]{0,120}$/.test(v))) throw new BadRequestException(`Valeur invalide : ${k}`);
  }
}

@ApiTags('Boutique - Contenu')
@Controller()
export class ContentController {
  constructor(private readonly content: ContentService) {}
  @Public() @Get('bootstrap') bootstrap(@Lang() lang: string) { return this.content.bootstrap(lang); }
  @Public() @Get('home') home(@Lang() lang: string) { return this.content.page('home', lang, 'key'); }
  @Public() @Get('pages/:slug') page(@Param('slug') slug: string, @Lang() lang: string) { return this.content.page(slug, lang); }
  @Public() @Get('faq') faq(@Lang() lang: string) { return this.content.faq(lang); }
  @Public() @Get('banners') banners(@Query('placement') placement = 'home', @Lang() lang: string) { return this.content.banners(placement, lang); }
}

@ApiTags('Admin - Contenu, langues, apparence, reglages')
@ApiBearerAuth()
@Controller('admin')
export class ContentAdminController {
  constructor(private readonly db: PrismaService, private readonly content: ContentService, private readonly settings: SettingsService) {}

  @Can('content.manage') @Get('pages')
  pages(@Query('trash') trash?: string) { return this.db.page.findMany({ where: { deletedAt: trash ? { not: null } : null }, include: { translations: true, blocks: { orderBy: { position: 'asc' } } }, orderBy: { key: 'asc' } }); }

  @Can('content.manage') @Get('pages/:key/preview') preview(@Param('key') key: string, @Lang() lang: string) { return this.content.page(key, lang, 'key', true); }

  private async savePage(id: string, list: PageTranslationDto[]) {
    for (const t of list) {
      const old = await this.db.pageTranslation.findUnique({ where: { pageId_locale: { pageId: id, locale: t.locale } } });
      let slug = old?.slug;
      if (t.slug || !old) {
        const base = slugify(t.slug || t.title);
        for (let i = 0; ; i++) {
          slug = i ? `${base}-${i + 1}` : base;
          const taken = await this.db.pageTranslation.findUnique({ where: { locale_slug: { locale: t.locale, slug } } });
          if (!taken || taken.pageId === id) break;
        }
      }
      const data = { title: t.title, slug: slug!, body: t.body === undefined ? (old?.body ?? '') : clean(t.body), seoTitle: t.seoTitle, seoDescription: t.seoDescription };
      await this.db.pageTranslation.upsert({ where: { pageId_locale: { pageId: id, locale: t.locale } }, create: { pageId: id, locale: t.locale, ...data }, update: data });
    }
    return this.db.page.findUnique({ where: { id }, include: { translations: true, blocks: true } });
  }

  @Can('content.manage') @Post('pages')
  async addPage(@Body() dto: PageDto) {
    if (!dto.translations?.length) throw new BadRequestException('Au moins une traduction est requise');
    const p = await this.db.page.create({ data: { key: slugify(dto.key ?? dto.translations[0].title), type: dto.type ?? 'custom', status: dto.status ?? 'draft', publishAt: dto.publishAt ? new Date(dto.publishAt) : null } });
    return this.savePage(p.id, dto.translations);
  }

  @Can('content.manage') @Patch('pages/:id')
  async editPage(@Param('id') id: string, @Body() dto: PageDto) {
    await this.db.page.update({ where: { id }, data: { status: dto.status, type: dto.type, publishAt: dto.publishAt ? new Date(dto.publishAt) : undefined } });
    return this.savePage(id, dto.translations ?? []);
  }

  @Can('content.manage') @Delete('pages/:id')
  async trashPage(@Param('id') id: string) {
    const p = await this.db.page.findUniqueOrThrow({ where: { id } });
    if (p.type === 'home' || p.type === 'legal') throw new BadRequestException('Les pages d\'accueil et legales ne se suppriment pas');
    return this.db.page.update({ where: { id }, data: { deletedAt: new Date(), status: 'draft' } });
  }

  @Can('content.manage') @Post('pages/:id/restore') restorePage(@Param('id') id: string) { return this.db.page.update({ where: { id }, data: { deletedAt: null } }); }

  private blockData(d: BlockDto) {
    return { type: d.type, position: d.position, isActive: d.isActive, config: d.config ? json(d.config) : undefined, content: d.content ? json(d.content) : undefined, ...dates(d) };
  }
  @Can('content.manage') @Post('pages/:id/blocks') addBlock(@Param('id') pageId: string, @Body() dto: BlockDto) { return this.db.block.create({ data: { pageId, ...this.blockData(dto) } }); }
  @Can('content.manage') @Put('blocks/order')
  async orderBlocks(@Body() dto: OrderDto) {
    await this.db.$transaction(dto.ids.map((id, position) => this.db.block.update({ where: { id }, data: { position } })));
    return { ok: true };
  }
  @Can('content.manage') @Put('blocks/:id') editBlock(@Param('id') id: string, @Body() dto: BlockDto) { return this.db.block.update({ where: { id }, data: this.blockData(dto) }); }
  @Can('content.manage') @Delete('blocks/:id') removeBlock(@Param('id') id: string) { return this.db.block.delete({ where: { id } }); }

  @Can('content.manage') @Get('menus') menus() { return this.db.menu.findMany(); }
  @Can('content.manage') @Put('menus/:key') menu(@Param('key') key: string, @Body() dto: MenuDto) { return this.db.menu.upsert({ where: { key }, create: { key, items: json(dto.items) }, update: { items: json(dto.items) } }); }

  @Can('content.manage') @Get('banners') banners() { return this.db.banner.findMany({ orderBy: [{ placement: 'asc' }, { position: 'asc' }] }); }
  private bannerData(d: BannerDto) { return { ...d, content: d.content ? json(d.content) : undefined, ...dates(d) }; }
  @Can('content.manage') @Post('banners') addBanner(@Body() dto: BannerDto) { return this.db.banner.create({ data: this.bannerData(dto) }); }
  @Can('content.manage') @Put('banners/:id') editBanner(@Param('id') id: string, @Body() dto: BannerDto) { return this.db.banner.update({ where: { id }, data: this.bannerData(dto) }); }
  @Can('content.manage') @Delete('banners/:id') removeBanner(@Param('id') id: string) { return this.db.banner.delete({ where: { id } }); }

  @Can('content.manage') @Get('faq') faq() { return this.db.faqEntry.findMany({ orderBy: [{ topic: 'asc' }, { position: 'asc' }] }); }
  @Can('content.manage') @Post('faq') addFaq(@Body() dto: FaqDto) { return this.db.faqEntry.create({ data: { ...dto, content: json(dto.content) } }); }
  @Can('content.manage') @Put('faq/:id') editFaq(@Param('id') id: string, @Body() dto: FaqDto) { return this.db.faqEntry.update({ where: { id }, data: { ...dto, content: json(dto.content) } }); }
  @Can('content.manage') @Delete('faq/:id') removeFaq(@Param('id') id: string) { return this.db.faqEntry.delete({ where: { id } }); }

  @Can('translations.manage') @Get('languages') languages() { return this.db.language.findMany({ orderBy: { position: 'asc' } }); }
  @Can('translations.manage') @Put('languages')
  async language(@Body() dto: LanguageDto) {
    const current = await this.db.language.findUnique({ where: { code: dto.code } });
    if (current?.isDefault && (dto.isActive === false || dto.isDefault === false)) throw new BadRequestException('Choisissez d\'abord une autre langue par defaut');
    if (dto.isDefault && dto.isActive === false) throw new BadRequestException('La langue par defaut doit etre active');
    if (dto.isDefault) await this.db.language.updateMany({ data: { isDefault: false } });
    const out = await this.db.language.upsert({ where: { code: dto.code }, create: dto, update: dto });
    this.settings.invalidate();
    await this.settings.defaultLocale();
    return out;
  }

  @Can('translations.manage') @Get('translations/status') status() { return this.content.translationStatus(); }
  @Can('translations.manage') @Get('translations/:locale')
  async strings(@Param('locale') locale: string) {
    const rows = await this.db.uiString.findMany({ where: { locale: { in: ['en', locale] } } });
    const keys = [...new Set(rows.map((r) => r.key))].sort();
    return keys.map((key) => ({ key, reference: rows.find((r) => r.key === key && r.locale === 'en')?.value ?? '', value: rows.find((r) => r.key === key && r.locale === locale)?.value ?? '' }));
  }
  @Can('translations.manage') @Put('translations/:locale')
  async saveStrings(@Param('locale') locale: string, @Body() dto: StringsDto) {
    if (!/^[a-z]{2}$/.test(locale)) throw new BadRequestException('Langue invalide');
    const entries = Object.entries(dto.values).slice(0, 2000);
    for (const [key, value] of entries) {
      if (!/^[\w.-]{1,100}$/.test(key) || typeof value !== 'string' || value.length > 4000) throw new BadRequestException(`Texte invalide : ${key}`);
      await this.db.uiString.upsert({ where: { key_locale: { key, locale } }, create: { key, locale, value }, update: { value } });
    }
    return { saved: entries.length };
  }

  @Can('content.manage') @Get('themes') themes() { return this.db.theme.findMany({ orderBy: { updatedAt: 'desc' } }); }
  @Can('content.manage') @Post('themes')
  addTheme(@Body() dto: ThemeDto) {
    validateTokens(dto.tokens);
    return this.db.theme.create({ data: { name: dto.name ?? 'Brouillon', tokens: json(dto.tokens) } });
  }
  @Can('content.manage') @Put('themes/:id')
  async editTheme(@Param('id') id: string, @Body() dto: ThemeDto) {
    validateTokens(dto.tokens);
    const t = await this.db.theme.findUniqueOrThrow({ where: { id } });
    // le theme en ligne reste intact : on travaille sur un brouillon avant de publier
    if (t.isPublished) return this.db.theme.create({ data: { name: dto.name ?? `${t.name} (brouillon)`, tokens: json(dto.tokens) } });
    return this.db.theme.update({ where: { id }, data: { name: dto.name, tokens: json(dto.tokens) } });
  }
  @Can('content.manage') @Post('themes/:id/publish')
  async publishTheme(@Param('id') id: string) {
    await this.db.theme.findUniqueOrThrow({ where: { id } });
    await this.db.$transaction([this.db.theme.updateMany({ data: { isPublished: false } }), this.db.theme.update({ where: { id }, data: { isPublished: true, publishedAt: new Date() } })]);
    this.settings.invalidate();
    return { ok: true };
  }
  @Can('content.manage') @Delete('themes/:id')
  async removeTheme(@Param('id') id: string) {
    const t = await this.db.theme.findUniqueOrThrow({ where: { id } });
    if (t.isPublished) throw new BadRequestException('Le theme en ligne ne peut pas etre supprime');
    return this.db.theme.delete({ where: { id } });
  }

  @Can('settings.manage') @Get('settings') allSettings() { return this.settings.all(false); }
  @Can('settings.manage') @Patch('settings/:key')
  async setting(@Param('key') key: string, @Body() body: Record<string, unknown>) {
    validateSetting(key, body);
    await this.settings.set(key, body);
    return this.settings.get(key);
  }

  @Can('settings.manage') @Get('features') features() { return this.db.featureFlag.findMany({ orderBy: [{ version: 'asc' }, { key: 'asc' }] }); }
  @Can('settings.manage') @Patch('features/:key')
  async feature(@Param('key') key: string, @Body() dto: FeatureDto) {
    const out = await this.db.featureFlag.update({ where: { key }, data: { enabled: dto.enabled } });
    this.settings.invalidate();
    return out;
  }
}
