import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, HttpCode, Injectable, Module, NotFoundException, Param, Post, Query, Req, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { ArrayMaxSize, IsArray, IsIn, IsInt, IsOptional, IsString, Length, Max, MaxLength, Min } from 'class-validator';
import { Response } from 'express';
import { AppRequest, AuthUser, Can, CurrentUser, OptionalAuth } from '../../common/decorators';
import { readableCode } from '../../common/crypto';
import { paged, PageQuery, paging } from '../../common/pagination';
import { PrismaService } from '../../prisma/prisma.service';
import { SettingsService } from '../core/settings.service';
import { MediaService } from '../media/media.service';

/** Regle FTC : un avis negatif ne peut pas etre refuse pour cette raison. */
export const REJECT_REASONS = ['spam', 'offensive', 'off_topic', 'personal_data', 'fake'] as const;

class ReviewDto {
  @ApiProperty() @IsString() productId: string;
  @ApiProperty() @IsInt() @Min(1) @Max(5) rating: number;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) title?: string;
  @ApiProperty() @IsString() @Length(5, 2000) body: string;
  @ApiPropertyOptional() @IsOptional() @IsArray() @ArrayMaxSize(4) @IsString({ each: true }) photoIds?: string[];
}
class ModerateDto {
  @ApiProperty() @IsIn(['approved', 'rejected']) status: 'approved' | 'rejected';
  @ApiPropertyOptional({ enum: REJECT_REASONS }) @IsOptional() @IsIn(REJECT_REASONS) reason?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(1000) reply?: string;
}
class RedeemDto {
  @ApiProperty({ example: 500 }) @IsInt() @Min(100) @Max(100000) points: number;
}

@Injectable()
class ReviewsService {
  constructor(private readonly db: PrismaService, private readonly settings: SettingsService, private readonly media: MediaService) {}

  async assertOn(feature: 'reviews' | 'loyalty') {
    if (!(await this.settings.enabled(feature))) throw new NotFoundException();
  }

  async create(userId: string, d: ReviewDto) {
    await this.assertOn('reviews');
    const bought = await this.db.orderItem.findFirst({ where: { productId: d.productId, order: { userId, paidAt: { not: null }, status: { in: ['SHIPPED', 'PARTIALLY_SHIPPED', 'DELIVERED'] } } } });
    if (!bought) throw new ForbiddenException({ code: 'NOT_BUYER', message: 'Les avis sont reserves aux acheteurs du produit' });
    const photoIds = await this.media.ownedPhotos(d.photoIds ?? [], userId, 'review');
    const data = { rating: d.rating, title: d.title, body: d.body, photoIds, status: 'pending', orderItemId: bought.id, moderationReason: null };
    const review = await this.db.review.upsert({ where: { productId_userId: { productId: d.productId, userId } }, create: { productId: d.productId, userId, ...data }, update: data });
    await this.rating(d.productId);
    return review;
  }

  async rating(productId: string) {
    const a = await this.db.review.aggregate({ where: { productId, status: 'approved' }, _avg: { rating: true }, _count: true });
    await this.db.product.update({ where: { id: productId }, data: { ratingAverage: Math.round((a._avg.rating ?? 0) * 10) / 10, ratingCount: a._count } });
  }

  async list(productId: string, q: PageQuery, o: { photos?: boolean; sort?: string; userId?: string; rating?: number } = {}) {
    await this.assertOn('reviews');
    const base = { productId, status: 'approved' };
    const where = { ...base, ...(o.photos ? { photoIds: { isEmpty: false } } : {}), ...(o.rating && o.rating >= 1 && o.rating <= 5 ? { rating: o.rating } : {}) };
    const [rows, total, spread, withPhotos, photoRows] = await Promise.all([
      this.db.review.findMany({ where, include: { user: { select: { firstName: true, lastName: true } } }, orderBy: o.sort === 'helpful' ? [{ helpfulCount: 'desc' }, { createdAt: 'desc' }] : { createdAt: 'desc' }, ...paging(q) }),
      this.db.review.count({ where }),
      this.db.review.groupBy({ by: ['rating'], where: base, _count: true }),
      this.db.review.count({ where: { ...base, photoIds: { isEmpty: false } } }),
      this.db.review.findMany({ where: { ...base, photoIds: { isEmpty: false } }, select: { id: true, photoIds: true }, orderBy: { createdAt: 'desc' }, take: 8 }),
    ]);
    const voted = o.userId && rows.length ? new Set((await this.db.reviewVote.findMany({ where: { userId: o.userId, reviewId: { in: rows.map((r) => r.id) } }, select: { reviewId: true } })).map((v) => v.reviewId)) : new Set<string>();
    const count = spread.reduce((n, s) => n + s._count, 0);
    const average = count ? Math.round((spread.reduce((n, s) => n + s.rating * s._count, 0) / count) * 10) / 10 : 0;
    return {
      ...paged(rows.map((r) => ({ id: r.id, rating: r.rating, title: r.title, body: r.body, photoIds: r.photoIds, reply: r.reply, createdAt: r.createdAt, author: `${r.user.firstName} ${r.user.lastName.slice(0, 1)}.`.trim(), verified: true, helpfulCount: r.helpfulCount, voted: voted.has(r.id) })), total, q),
      average, count, withPhotos,
      /** Galerie « photos des clients » : les 8 plus recentes */
      gallery: photoRows.flatMap((r) => r.photoIds.slice(0, 2).map((m) => ({ reviewId: r.id, mediaId: m }))).slice(0, 8),
      distribution: Object.fromEntries(spread.map((s) => [s.rating, s._count])),
    };
  }

  /** « Avis utile » : un vote par client, qui peut le retirer (pas de vote sur son propre avis). */
  async helpful(reviewId: string, userId: string) {
    await this.assertOn('reviews');
    const r = await this.db.review.findFirst({ where: { id: reviewId, status: 'approved' } });
    if (!r) throw new NotFoundException();
    if (r.userId === userId) throw new BadRequestException({ code: 'OWN_REVIEW', message: 'Vous ne pouvez pas voter pour votre propre avis' });
    return this.db.$transaction(async (tx) => {
      const had = await tx.reviewVote.findUnique({ where: { reviewId_userId: { reviewId, userId } } });
      if (had) await tx.reviewVote.delete({ where: { reviewId_userId: { reviewId, userId } } });
      else await tx.reviewVote.create({ data: { reviewId, userId } });
      const helpfulCount = await tx.reviewVote.count({ where: { reviewId } });
      await tx.review.update({ where: { id: reviewId }, data: { helpfulCount } });
      return { voted: !had, helpfulCount };
    });
  }

  /** Photo d'un avis pour la moderation (avis pas encore publie compris). */
  async adminPhoto(reviewId: string, mediaId: string) {
    const r = await this.db.review.findFirst({ where: { id: reviewId, photoIds: { has: mediaId } } });
    if (!r) throw new NotFoundException();
    return this.media.file(mediaId);
  }

  async photo(reviewId: string, mediaId: string) {
    const r = await this.db.review.findFirst({ where: { id: reviewId, status: 'approved', photoIds: { has: mediaId } } });
    if (!r) throw new NotFoundException();
    return this.media.file(mediaId);
  }

  async moderate(id: string, d: ModerateDto) {
    if (d.status === 'rejected' && !d.reason) throw new BadRequestException('Un motif objectif est obligatoire pour refuser un avis');
    const r = await this.db.review.update({ where: { id }, data: { status: d.status, moderationReason: d.status === 'rejected' ? d.reason : null, reply: d.reply } });
    await this.rating(r.productId);
    return r;
  }

  async referral(userId: string) {
    await this.assertOn('loyalty');
    const user = await this.db.user.findUniqueOrThrow({ where: { id: userId } });
    const code = user.referralCode ?? (await this.db.user.update({ where: { id: userId }, data: { referralCode: readableCode(8) } })).referralCode;
    return { code, referred: await this.db.user.count({ where: { referredById: userId } }) };
  }

  /** 100 points = 1 $ de remise, sous forme de code personnel a usage unique. */
  async redeem(userId: string, points: number) {
    await this.assertOn('loyalty');
    return this.db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
      const sum = await tx.loyaltyEntry.aggregate({ where: { userId }, _sum: { points: true } });
      if ((sum._sum.points ?? 0) < points) throw new BadRequestException('Points insuffisants');
      const code = `MERCI-${readableCode(8)}`;
      await tx.loyaltyEntry.create({ data: { userId, points: -points, reason: 'redeem', reference: code } });
      const coupon = await tx.coupon.create({ data: { code, type: 'FIXED', value: points, maxUses: 1, endsAt: new Date(Date.now() + 90 * 86_400_000) } });
      return { code: coupon.code, valueCents: coupon.value, expiresAt: coupon.endsAt };
    });
  }
}

@ApiTags('Boutique - Avis')
@Controller()
class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}
  @OptionalAuth() @Get('reviews/product/:productId')
  list(@Param('productId') id: string, @Query() q: PageQuery, @Query('photos') photos: string, @Query('sort') sort: string, @Query('rating') rating: string, @Req() req: AppRequest) { return this.reviews.list(id, q, { photos: photos === '1', sort, userId: req.user?.id, rating: Number(rating) || undefined }); }
  @OptionalAuth() @Get('reviews/:id/photos/:mediaId')
  async photo(@Param('id') id: string, @Param('mediaId') mediaId: string, @Res() res: Response) {
    const file = await this.reviews.photo(id, mediaId);
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.send(file.data);
  }
  @ApiBearerAuth() @Post('me/reviews') create(@CurrentUser() u: AuthUser, @Body() dto: ReviewDto) { return this.reviews.create(u.id, dto); }
  @ApiBearerAuth() @HttpCode(200) @Post('me/reviews/:id/helpful') helpful(@CurrentUser() u: AuthUser, @Param('id') id: string) { return this.reviews.helpful(id, u.id); }
  @ApiBearerAuth() @Get('me/referral') referral(@CurrentUser() u: AuthUser) { return this.reviews.referral(u.id); }
  @ApiBearerAuth() @Post('me/loyalty/redeem') redeem(@CurrentUser() u: AuthUser, @Body() dto: RedeemDto) { return this.reviews.redeem(u.id, dto.points); }
}

@ApiTags('Admin - Avis')
@ApiBearerAuth()
@Controller('admin/reviews')
class AdminReviewsController {
  constructor(private readonly db: PrismaService, private readonly reviews: ReviewsService) {}
  @Can('reviews.moderate') @Get()
  async list(@Query() q: PageQuery, @Query('status') status?: string) {
    const where = { status: status || undefined };
    const [items, total] = await Promise.all([this.db.review.findMany({ where, include: { product: { include: { translations: true } }, user: { select: { email: true, firstName: true } } }, orderBy: { createdAt: 'desc' }, ...paging(q) }), this.db.review.count({ where })]);
    return paged(items, total, q);
  }
  @Can('reviews.moderate') @Get(':id/photos/:mediaId')
  async photo(@Param('id') id: string, @Param('mediaId') mediaId: string, @Res() res: Response) {
    const file = await this.reviews.adminPhoto(id, mediaId);
    res.setHeader('Content-Type', file.mimeType);
    res.send(file.data);
  }
  @Can('reviews.moderate') @HttpCode(200) @Post(':id/moderate') moderate(@Param('id') id: string, @Body() dto: ModerateDto) { return this.reviews.moderate(id, dto); }
  @Can('reviews.moderate') @Delete(':id/reply') async unreply(@Param('id') id: string) { return this.db.review.update({ where: { id }, data: { reply: null } }); }
}

@Module({ controllers: [ReviewsController, AdminReviewsController], providers: [ReviewsService] })
export class ReviewsModule {}
