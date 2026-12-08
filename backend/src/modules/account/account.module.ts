import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, HttpCode, Injectable, Module, NotFoundException, Param, Patch, Post, Put, Query, Res, UnauthorizedException } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import * as argon2 from 'argon2';
import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsIn, IsOptional, IsString, IsUrl, Length, MaxLength, MinLength, ValidateNested } from 'class-validator';
import { Response } from 'express';
import { AddressDto, cleanAddress } from '../../common/address.dto';
import { AuthUser, Client, ClientInfo, CurrentUser, Public } from '../../common/decorators';
import { normalizeLocale } from '../../common/i18n';
import { paged, PageQuery, paging } from '../../common/pagination';
import { env } from '../../config/env';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthModule } from '../auth/auth.module';
import { AuthService } from '../auth/auth.service';
import { publicUser, SessionsService } from '../auth/sessions.service';
import { SettingsService } from '../core/settings.service';

class ProfileDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(1, 60) firstName?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(1, 60) lastName?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(30) phone?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(2, 2) locale?: string;
  @ApiPropertyOptional() @IsOptional() @IsIn(['light', 'dark']) theme?: string;
  @ApiPropertyOptional() @IsOptional() @IsIn(['imperial', 'metric']) unitSystem?: string;
}
class PasswordDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(128) currentPassword?: string;
  @ApiProperty() @IsString() @MinLength(8) @MaxLength(128) newPassword: string;
}
class AddressBodyDto extends AddressDto {
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isDefaultShipping?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isDefaultBilling?: boolean;
}
class ConsentDto {
  @ApiProperty() @IsIn(['marketing_email', 'marketing_push', 'sms', 'analytics']) type: string;
  @ApiProperty() @IsBoolean() granted: boolean;
}
class PreferenceDto {
  @ApiProperty() @IsString() event: string;
  @ApiProperty() @IsBoolean() email: boolean;
  @ApiProperty() @IsBoolean() push: boolean;
}
class PreferencesDto {
  @ApiProperty({ type: [PreferenceDto] }) @IsArray() @ValidateNested({ each: true }) @Type(() => PreferenceDto) items: PreferenceDto[];
}
class PushDto {
  @ApiProperty() @IsUrl({ protocols: ['https'], require_protocol: true }) @MaxLength(600) endpoint: string;
  @ApiProperty() @IsString() @MaxLength(200) p256dh: string;
  @ApiProperty() @IsString() @MaxLength(100) auth: string;
}
class EndpointDto {
  @ApiProperty() @IsString() endpoint: string;
}
class DeleteAccountDto {
  @ApiPropertyOptional() @IsOptional() @IsString() password?: string;
  @ApiProperty() @IsIn(['DELETE']) confirm: string;
}

@Injectable()
class AccountService {
  constructor(private readonly db: PrismaService, private readonly sessions: SessionsService, private readonly settings: SettingsService) {}

  async addresses(userId: string) {
    return this.db.address.findMany({ where: { userId }, orderBy: [{ isDefaultShipping: 'desc' }, { createdAt: 'desc' }] });
  }

  async saveAddress(userId: string, dto: AddressBodyDto, id?: string) {
    const data = cleanAddress(dto);
    if (id && !(await this.db.address.findFirst({ where: { id, userId } }))) throw new NotFoundException();
    const count = await this.db.address.count({ where: { userId } });
    if (!id && count >= 20) throw new BadRequestException('Nombre maximal d\'adresses atteint');
    const flags = { isDefaultShipping: dto.isDefaultShipping ?? (!id && count === 0 ? true : undefined), isDefaultBilling: dto.isDefaultBilling ?? (!id && count === 0 ? true : undefined) };
    return this.db.$transaction(async (tx) => {
      if (flags.isDefaultShipping) await tx.address.updateMany({ where: { userId }, data: { isDefaultShipping: false } });
      if (flags.isDefaultBilling) await tx.address.updateMany({ where: { userId }, data: { isDefaultBilling: false } });
      return id ? tx.address.update({ where: { id }, data: { ...data, ...flags } }) : tx.address.create({ data: { userId, ...data, ...flags } });
    });
  }

  /** Export complet des donnees personnelles. */
  async export(userId: string) {
    const user = await this.db.user.findUniqueOrThrow({
      where: { id: userId },
      include: {
        addresses: true, consents: true, wishlist: true, reviews: true, loyalty: true, preferences: true,
        orders: { include: { items: true, shipments: true, refunds: true } },
        conversations: { include: { messages: true } }, returns: { include: { items: true } },
        notifications: true,
      },
    });
    const { passwordHash, twoFactorSecret, recoveryCodes, adminNotes, googleId, appleId, ...safe } = user;
    return { exportedAt: new Date(), account: safe };
  }

  /** Suppression : les donnees personnelles sont effacees, les commandes restent pour la comptabilite. */
  async remove(userId: string, password: string | undefined) {
    const user = await this.db.user.findUniqueOrThrow({ where: { id: userId } });
    if (user.isStaff) throw new ForbiddenException('Un compte d\'equipe se retire depuis le module Equipe');
    if (user.passwordHash && !(await argon2.verify(user.passwordHash, password ?? ''))) throw new UnauthorizedException('Mot de passe incorrect');
    const open = await this.db.order.count({ where: { userId, status: { in: ['PAID', 'PREPARING', 'PARTIALLY_SHIPPED'] } } });
    if (open) throw new BadRequestException({ code: 'OPEN_ORDERS', message: 'Des commandes sont encore en cours' });
    await this.db.$transaction([
      this.db.address.deleteMany({ where: { userId } }),
      this.db.cart.deleteMany({ where: { userId } }),
      this.db.wishlistItem.deleteMany({ where: { userId } }),
      this.db.stockAlert.deleteMany({ where: { userId } }),
      this.db.pushSubscription.deleteMany({ where: { userId } }),
      this.db.notification.deleteMany({ where: { userId } }),
      this.db.session.deleteMany({ where: { userId } }),
      this.db.verificationToken.deleteMany({ where: { userId } }),
      this.db.passkey.deleteMany({ where: { userId } }),
      this.db.newsletterSubscriber.deleteMany({ where: { email: user.email } }),
      this.db.user.update({
        where: { id: userId },
        data: { email: `deleted-${userId}@invalid.local`, firstName: '', lastName: '', phone: null, passwordHash: null, googleId: null, appleId: null, referralCode: null, status: 'DELETED', deletedAt: new Date() },
      }),
    ]);
  }
}

@ApiTags('Mon compte')
@ApiBearerAuth()
@Controller('me')
class AccountController {
  constructor(private readonly db: PrismaService, private readonly account: AccountService, private readonly auth: AuthService, private readonly sessions: SessionsService, private readonly settings: SettingsService) {}

  @Get()
  async me(@CurrentUser() u: AuthUser) {
    const user = await this.db.user.findUniqueOrThrow({ where: { id: u.id } });
    const [unread, passkeys] = await Promise.all([
      this.db.notification.count({ where: { userId: u.id, readAt: null } }),
      this.db.passkey.count({ where: { userId: u.id } }),
    ]);
    return { ...publicUser(user), permissions: u.permissions, unreadNotifications: unread, passkeys };
  }

  @Patch()
  async update(@CurrentUser() u: AuthUser, @Body() dto: ProfileDto) {
    return publicUser(await this.db.user.update({ where: { id: u.id }, data: { ...dto, locale: dto.locale ? normalizeLocale(dto.locale) : undefined } }));
  }

  @Put('password')
  password(@CurrentUser() u: AuthUser, @Body() dto: PasswordDto) {
    return this.auth.changePassword(u.id, u.sessionId, dto.currentPassword, dto.newPassword);
  }

  @Get('sessions')
  async listSessions(@CurrentUser() u: AuthUser) {
    const list = await this.db.session.findMany({ where: { userId: u.id, revokedAt: null, expiresAt: { gt: new Date() } }, orderBy: { lastUsedAt: 'desc' } });
    return list.map((s) => ({ id: s.id, userAgent: s.userAgent, ip: s.ip, lastUsedAt: s.lastUsedAt, createdAt: s.createdAt, current: s.id === u.sessionId }));
  }

  @Delete('sessions/:id')
  async revoke(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    await this.sessions.revoke(id, u.id);
    return { ok: true };
  }

  @Delete('sessions')
  async revokeOthers(@CurrentUser() u: AuthUser) {
    await this.sessions.revokeAll(u.id, u.sessionId);
    return { ok: true };
  }

  @Get('addresses') addresses(@CurrentUser() u: AuthUser) { return this.account.addresses(u.id); }
  @Post('addresses') addAddress(@CurrentUser() u: AuthUser, @Body() dto: AddressBodyDto) { return this.account.saveAddress(u.id, dto); }
  @Put('addresses/:id') editAddress(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() dto: AddressBodyDto) { return this.account.saveAddress(u.id, dto, id); }
  @Delete('addresses/:id')
  async deleteAddress(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    const out = await this.db.address.deleteMany({ where: { id, userId: u.id } });
    if (!out.count) throw new NotFoundException();
    return { ok: true };
  }

  @Get('consents')
  async consents(@CurrentUser() u: AuthUser) {
    const rows = await this.db.consent.findMany({ where: { userId: u.id }, orderBy: { createdAt: 'asc' } });
    return Object.fromEntries(rows.map((r) => [r.type, r.granted]));
  }

  @Post('consents')
  async consent(@CurrentUser() u: AuthUser, @Body() dto: ConsentDto, @ClientInfo() c: Client) {
    await this.db.consent.create({ data: { userId: u.id, email: u.email, type: dto.type, granted: dto.granted, source: 'account', ip: c.ip } });
    return { ok: true };
  }

  @Get('notification-preferences')
  async preferences(@CurrentUser() u: AuthUser) {
    const [templates, prefs] = await Promise.all([
      this.db.messageTemplate.findMany({ where: { audience: { in: ['customer', 'account', 'subscriber'] } }, orderBy: { event: 'asc' } }),
      this.db.notificationPreference.findMany({ where: { userId: u.id } }),
    ]);
    return templates.map((t) => {
      const p = prefs.find((x) => x.event === t.event);
      return { event: t.event, essential: t.isEssential, marketing: t.isMarketing, email: p?.email ?? true, push: p?.push ?? true };
    });
  }

  @Put('notification-preferences')
  async setPreferences(@CurrentUser() u: AuthUser, @Body() dto: PreferencesDto) {
    for (const i of dto.items)
      await this.db.notificationPreference.upsert({
        where: { userId_event: { userId: u.id, event: i.event } },
        create: { userId: u.id, event: i.event, email: i.email, push: i.push },
        update: { email: i.email, push: i.push },
      });
    return { ok: true };
  }

  @Get('notifications')
  async notifications(@CurrentUser() u: AuthUser, @Query() q: PageQuery) {
    const where = { userId: u.id };
    const [items, total] = await Promise.all([
      this.db.notification.findMany({ where, orderBy: { createdAt: 'desc' }, ...paging(q) }),
      this.db.notification.count({ where }),
    ]);
    return paged(items, total, q);
  }

  @HttpCode(200) @Post('notifications/read-all')
  async readAll(@CurrentUser() u: AuthUser) {
    await this.db.notification.updateMany({ where: { userId: u.id, readAt: null }, data: { readAt: new Date() } });
    return { ok: true };
  }

  @HttpCode(200) @Post('notifications/:id/read')
  async read(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    await this.db.notification.updateMany({ where: { id, userId: u.id }, data: { readAt: new Date() } });
    return { ok: true };
  }

  @Post('push-subscriptions')
  async subscribe(@CurrentUser() u: AuthUser, @Body() dto: PushDto, @ClientInfo() c: Client) {
    await this.db.pushSubscription.upsert({
      where: { endpoint: dto.endpoint },
      create: { userId: u.id, ...dto, userAgent: c.userAgent },
      update: { userId: u.id, p256dh: dto.p256dh, auth: dto.auth },
    });
    // activer le push apres une action utile vaut consentement au push marketing seulement s'il est donne a part
    return { ok: true };
  }

  @Delete('push-subscriptions')
  async unsubscribe(@CurrentUser() u: AuthUser, @Body() dto: EndpointDto) {
    await this.db.pushSubscription.deleteMany({ where: { userId: u.id, endpoint: dto.endpoint } });
    return { ok: true };
  }

  @Get('wishlist')
  wishlist(@CurrentUser() u: AuthUser) {
    return this.db.wishlistItem.findMany({ where: { userId: u.id }, orderBy: { createdAt: 'desc' }, select: { productId: true, createdAt: true, priceAtAddCents: true } });
  }

  @Put('wishlist/:productId')
  async addWish(@CurrentUser() u: AuthUser, @Param('productId') productId: string) {
    const p = await this.db.product.findFirst({ where: { id: productId, status: 'PUBLISHED', deletedAt: null } });
    if (!p) throw new NotFoundException();
    await this.db.wishlistItem.upsert({ where: { userId_productId: { userId: u.id, productId } }, create: { userId: u.id, productId, priceAtAddCents: p.minPriceCents }, update: {} });
    return { ok: true };
  }

  @Delete('wishlist/:productId')
  async removeWish(@CurrentUser() u: AuthUser, @Param('productId') productId: string) {
    await this.db.wishlistItem.deleteMany({ where: { userId: u.id, productId } });
    return { ok: true };
  }

  @Put('stock-alerts/:variantId')
  async alert(@CurrentUser() u: AuthUser, @Param('variantId') variantId: string) {
    if (!(await this.settings.enabled('stock_alerts'))) throw new NotFoundException();
    if (!(await this.db.variant.findUnique({ where: { id: variantId } }))) throw new NotFoundException();
    await this.db.stockAlert.upsert({ where: { userId_variantId: { userId: u.id, variantId } }, create: { userId: u.id, variantId }, update: { notifiedAt: null } });
    return { ok: true };
  }

  @Delete('stock-alerts/:variantId')
  async removeAlert(@CurrentUser() u: AuthUser, @Param('variantId') variantId: string) {
    await this.db.stockAlert.deleteMany({ where: { userId: u.id, variantId } });
    return { ok: true };
  }

  @Get('loyalty')
  async loyalty(@CurrentUser() u: AuthUser) {
    if (!(await this.settings.enabled('loyalty'))) throw new NotFoundException();
    const entries = await this.db.loyaltyEntry.findMany({ where: { userId: u.id }, orderBy: { createdAt: 'desc' }, take: 100 });
    const sum = await this.db.loyaltyEntry.aggregate({ where: { userId: u.id }, _sum: { points: true } });
    return { balance: sum._sum.points ?? 0, entries };
  }

  @Get('export')
  async export(@CurrentUser() u: AuthUser, @Res({ passthrough: true }) res: Response) {
    res.setHeader('Content-Disposition', 'attachment; filename="my-data.json"');
    return this.account.export(u.id);
  }

  @HttpCode(200) @Post('delete')
  async remove(@CurrentUser() u: AuthUser, @Body() dto: DeleteAccountDto, @Res({ passthrough: true }) res: Response) {
    await this.account.remove(u.id, dto.password);
    this.sessions.clear(res);
    return { ok: true };
  }
}

@ApiTags('Mon compte')
@Controller('push')
class PushKeyController {
  @Public() @Get('public-key')
  key() {
    return { publicKey: env().VAPID_PUBLIC_KEY ?? null };
  }
}

@Module({ imports: [AuthModule], controllers: [AccountController, PushKeyController], providers: [AccountService] })
export class AccountModule {}
