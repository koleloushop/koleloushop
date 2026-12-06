import { BadRequestException, Body, Controller, Delete, Get, Header, HttpCode, Module, Param, Post, Put, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ArrayNotEmpty, IsArray, IsBoolean, IsDateString, IsEmail, IsIn, IsInt, IsObject, IsOptional, IsString, IsUrl, Length, Matches, Max, MaxLength, Min } from 'class-validator';
import { verifyHuman } from '../auth/captcha';
import { AppRequest, AuthUser, Can, Client, ClientInfo, CurrentUser, Lang, Public } from '../../common/decorators';
import { json } from '../../common/json';
import { paged, PageQuery, paging } from '../../common/pagination';
import { PrismaService } from '../../prisma/prisma.service';
import { MarketingService } from './marketing.service';

class CouponDto {
  @ApiProperty() @Matches(/^[A-Za-z0-9_-]{3,30}$/) code: string;
  @ApiProperty() @IsIn(['PERCENT', 'FIXED', 'FREE_SHIPPING']) type: 'PERCENT' | 'FIXED' | 'FREE_SHIPPING';
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(10_000_000) value?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) minSubtotalCents?: number;
  @ApiPropertyOptional() @IsOptional() @IsDateString() startsAt?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsDateString() endsAt?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) maxUses?: number | null;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) maxUsesPerUser?: number | null;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() firstOrderOnly?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isActive?: boolean;
}
class PromotionDto {
  @ApiProperty() @IsObject() name: Record<string, string>;
  @ApiProperty() @IsIn(['PERCENT_OFF', 'AMOUNT_OFF', 'BUNDLE', 'FREE_GIFT', 'FREE_SHIPPING']) type: 'PERCENT_OFF' | 'AMOUNT_OFF' | 'BUNDLE' | 'FREE_GIFT' | 'FREE_SHIPPING';
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) value?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(2) buyQuantity?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) payQuantity?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) thresholdCents?: number;
  @ApiPropertyOptional() @IsOptional() @IsArray() @IsString({ each: true }) productIds?: string[];
  @ApiPropertyOptional() @IsOptional() @IsArray() @IsString({ each: true }) categoryIds?: string[];
  @ApiPropertyOptional() @IsOptional() @IsArray() @IsString({ each: true }) giftVariantIds?: string[];
  @ApiPropertyOptional() @IsOptional() @IsInt() priority?: number;
  @ApiPropertyOptional() @IsOptional() @IsDateString() startsAt?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsDateString() endsAt?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isActive?: boolean;
}
class GiftCardDto {
  @ApiProperty() @IsInt() @Min(100) @Max(100_000) amountCents: number;
  @ApiPropertyOptional() @IsOptional() @IsEmail() recipient?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() expiresAt?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() locale?: string;
}
class CampaignDto {
  @ApiProperty() @IsString() @Length(1, 80) name: string;
  @ApiProperty() @IsArray() @ArrayNotEmpty() @IsIn(['email', 'push'], { each: true }) channels: string[];
  @ApiProperty({ example: { en: { title: 'Sale', message: '...', button: 'Shop' } } }) @IsObject() content: Record<string, unknown>;
  @ApiPropertyOptional() @IsOptional() @IsUrl({ require_tld: false }) url?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() groupId?: string | null;
}
class SendDto {
  @ApiPropertyOptional() @IsOptional() @IsDateString() scheduledAt?: string;
}
class TemplateDto {
  @ApiPropertyOptional() @IsOptional() @IsObject() content?: Record<string, Record<string, string>>;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() emailEnabled?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() pushEnabled?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() inAppEnabled?: boolean;
}
class NewsletterDto {
  @ApiProperty() @IsEmail() email: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(3000) captchaToken?: string;
}

const dates = (d: { startsAt?: string | null; endsAt?: string | null }) => {
  const f = (v?: string | null) => (v === undefined ? undefined : v ? new Date(v) : null);
  return { startsAt: f(d.startsAt), endsAt: f(d.endsAt) };
};

const page = (title: string, text: string, form = '') => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head><body style="font-family:Inter,system-ui,sans-serif;background:#F7F7F9;margin:0;display:grid;place-items:center;min-height:100vh;padding:20px"><main style="background:#fff;border-radius:20px;padding:32px;max-width:420px;text-align:center;border:1px solid #E8E9ED"><h1 style="color:#531B24;font-size:22px">${title}</h1><p style="color:#5A6270">${text}</p>${form}</main></body></html>`;
const TEXT: Record<string, [string, string, string, string]> = {
  en: ['Unsubscribe', 'Stop receiving our promotional e-mails?', 'Confirm', 'You have been unsubscribed.'],
  es: ['Darse de baja', '¿Dejar de recibir nuestros correos promocionales?', 'Confirmar', 'Se ha dado de baja.'],
  fr: ['Désabonnement', 'Ne plus recevoir nos e-mails promotionnels ?', 'Confirmer', 'Vous êtes désabonné.'],
};

@ApiTags('Boutique - Newsletter')
@Controller()
class NewsletterController {
  constructor(private readonly marketing: MarketingService, private readonly db: PrismaService) {}

  @Public() @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(200) @Post('newsletter')
  async subscribe(@Body() dto: NewsletterDto, @Lang() lang: string, @ClientInfo() c: Client) {
    await verifyHuman(dto.captchaToken, c.ip);
    return this.marketing.subscribe(dto.email, lang, 'newsletter_form', c.ip);
  }

  /** La page demande une confirmation : les antivirus qui ouvrent les liens ne desabonnent personne. */
  @Public() @Get('unsubscribe') @Header('Content-Type', 'text/html; charset=utf-8')
  async confirm(@Query('token') token: string) {
    const sub = await this.db.newsletterSubscriber.findUnique({ where: { token: String(token ?? '') } });
    if (!sub) return page('Link not valid', 'This link is no longer valid.');
    const t = TEXT[sub.locale] ?? TEXT.en;
    return page(t[0], t[1], `<form method="post" action="?token=${encodeURIComponent(sub.token)}"><button style="background:#531B24;color:#fff;border:0;border-radius:999px;padding:14px 30px;font-weight:700;font-size:15px">${t[2]}</button></form>`);
  }

  /** Desabonnement en un clic (en-tete List-Unsubscribe-Post). */
  @Public() @HttpCode(200) @Post('unsubscribe') @Header('Content-Type', 'text/html; charset=utf-8')
  async unsubscribe(@Query('token') token: string, @ClientInfo() c: Client) {
    const t = TEXT[await this.marketing.unsubscribe(String(token ?? ''), c.ip)] ?? TEXT.en;
    return page(t[0], t[3]);
  }
}

@ApiTags('Admin - Marketing')
@ApiBearerAuth()
@Controller('admin/marketing')
class MarketingAdminController {
  constructor(private readonly db: PrismaService, private readonly marketing: MarketingService) {}

  private coupon(d: CouponDto) {
    if (d.type === 'PERCENT' && (d.value ?? 0) > 100) throw new BadRequestException('Pourcentage superieur a 100');
    return { ...d, code: d.code.toUpperCase(), ...dates(d) };
  }

  @Can('marketing.manage') @Get('coupons') coupons() { return this.db.coupon.findMany({ orderBy: { createdAt: 'desc' } }); }
  @Can('marketing.manage') @Post('coupons') addCoupon(@Body() dto: CouponDto) { return this.db.coupon.create({ data: this.coupon(dto) }); }
  @Can('marketing.manage') @Put('coupons/:id') editCoupon(@Param('id') id: string, @Body() dto: CouponDto) { return this.db.coupon.update({ where: { id }, data: this.coupon(dto) }); }
  @Can('marketing.manage') @Delete('coupons/:id') removeCoupon(@Param('id') id: string) { return this.db.coupon.delete({ where: { id } }); }

  private promotion(d: PromotionDto) {
    if (d.type === 'PERCENT_OFF' && (d.value ?? 0) > 90) throw new BadRequestException('90 % maximum');
    if (d.type === 'BUNDLE' && !(d.buyQuantity && d.payQuantity && d.payQuantity < d.buyQuantity)) throw new BadRequestException('Lot invalide (ex. 3 achetes, 2 payes)');
    if (d.type === 'FREE_GIFT' && !d.giftVariantIds?.length) throw new BadRequestException('Choisissez au moins un cadeau');
    return { ...d, name: json(d.name), ...dates(d) };
  }

  @Can('marketing.manage') @Get('promotions') promotions() { return this.db.promotion.findMany({ orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }] }); }
  @Can('marketing.manage') @Post('promotions') addPromotion(@Body() dto: PromotionDto) { return this.db.promotion.create({ data: this.promotion(dto) }); }
  @Can('marketing.manage') @Put('promotions/:id') editPromotion(@Param('id') id: string, @Body() dto: PromotionDto) { return this.db.promotion.update({ where: { id }, data: this.promotion(dto) }); }
  @Can('marketing.manage') @Delete('promotions/:id') removePromotion(@Param('id') id: string) { return this.db.promotion.delete({ where: { id } }); }

  @Can('marketing.manage') @Get('gift-cards') cards() { return this.db.giftCard.findMany({ orderBy: { createdAt: 'desc' }, take: 500 }); }
  @Can('marketing.manage') @Post('gift-cards') issue(@Body() dto: GiftCardDto) { return this.marketing.issueGiftCard(dto); }
  @Can('marketing.manage') @Delete('gift-cards/:id') disable(@Param('id') id: string) { return this.db.giftCard.update({ where: { id }, data: { isActive: false } }); }

  @Can('marketing.manage') @Get('campaigns') campaigns() { return this.db.campaign.findMany({ orderBy: { createdAt: 'desc' } }); }
  @Can('marketing.manage') @Post('campaigns') addCampaign(@Body() dto: CampaignDto) { return this.db.campaign.create({ data: { ...dto, content: json(dto.content) } }); }
  @Can('marketing.manage') @Put('campaigns/:id')
  async editCampaign(@Param('id') id: string, @Body() dto: CampaignDto) {
    const c = await this.db.campaign.findUniqueOrThrow({ where: { id } });
    if (c.status === 'sent' || c.status === 'sending') throw new BadRequestException('Campagne deja envoyee');
    return this.db.campaign.update({ where: { id }, data: { ...dto, content: json(dto.content), status: 'draft', scheduledAt: null } });
  }
  @Can('marketing.manage') @Delete('campaigns/:id') removeCampaign(@Param('id') id: string) { return this.db.campaign.delete({ where: { id } }); }
  @Can('marketing.manage') @Get('campaigns/:id/audience')
  async audience(@Param('id') id: string) {
    const c = await this.db.campaign.findUniqueOrThrow({ where: { id } });
    return { candidates: (await this.marketing.audience(c.groupId)).length };
  }
  @Can('marketing.manage') @HttpCode(200) @Post('campaigns/:id/send') send(@Param('id') id: string, @Body() dto: SendDto) { return this.marketing.send(id, dto.scheduledAt); }

  @Can('marketing.manage') @Get('subscribers')
  async subscribers(@Query() q: PageQuery) {
    const where = { email: q.q ? { contains: q.q.toLowerCase() } : undefined };
    const [items, total] = await Promise.all([this.db.newsletterSubscriber.findMany({ where, orderBy: { subscribedAt: 'desc' }, ...paging(q), omit: { token: true } }), this.db.newsletterSubscriber.count({ where })]);
    return paged(items, total, q);
  }

  @Can('content.manage') @Get('templates') templates() { return this.db.messageTemplate.findMany({ orderBy: { event: 'asc' } }); }
  @Can('content.manage') @Put('templates/:event') template(@Param('event') event: string, @Body() dto: TemplateDto) { return this.marketing.saveTemplate(event, dto); }
  @Can('content.manage') @Get('templates/:event/preview') preview(@Param('event') event: string, @Query('locale') locale = 'en') { return this.marketing.preview(event, locale); }
  @Can('content.manage') @HttpCode(200) @Post('templates/:event/test')
  test(@Param('event') event: string, @CurrentUser() u: AuthUser, @Req() req: AppRequest) { return this.marketing.test(event, String(req.query.locale ?? 'en'), u.email); }

  @Can('settings.manage') @Get('emails')
  async emails(@Query() q: PageQuery, @Query('status') status?: string) {
    const where = { status: status || undefined, to: q.q ? { contains: q.q.toLowerCase() } : undefined };
    const [items, total] = await Promise.all([this.db.emailLog.findMany({ where, orderBy: { createdAt: 'desc' }, ...paging(q) }), this.db.emailLog.count({ where })]);
    return paged(items, total, q);
  }
}

@Module({ controllers: [NewsletterController, MarketingAdminController], providers: [MarketingService], exports: [MarketingService] })
export class MarketingModule {}
