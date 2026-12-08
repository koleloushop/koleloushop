import { BadRequestException, Body, Controller, Get, HttpCode, Injectable, Module, NotFoundException, Param, Post, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { ReturnStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayNotEmpty, IsArray, IsBoolean, IsIn, IsInt, IsOptional, IsString, MaxLength, Min, ValidateNested } from 'class-validator';
import { Response } from 'express';
import { AuthUser, Can, CurrentUser } from '../../common/decorators';
import { formatMoney } from '../../common/i18n';
import { paged, PageQuery, paging } from '../../common/pagination';
import { PrismaService } from '../../prisma/prisma.service';
import { NotifyService } from '../core/notify.service';
import { SettingsService } from '../core/settings.service';
import { MediaService } from '../media/media.service';
import { LifecycleService } from '../orders/lifecycle.service';

export const RETURN_REASONS = ['damaged', 'wrong_item', 'not_as_described', 'defective', 'allergic_reaction', 'changed_mind'] as const;

const STATUS_TEXT: Record<string, Record<string, string>> = {
  en: { APPROVED: 'approved', REJECTED: 'declined', RECEIVED: 'received', REFUNDED: 'refunded' },
  es: { APPROVED: 'aprobada', REJECTED: 'rechazada', RECEIVED: 'recibida', REFUNDED: 'reembolsada' },
  fr: { APPROVED: 'acceptée', REJECTED: 'refusée', RECEIVED: 'reçue', REFUNDED: 'remboursée' },
};

class ReturnItemDto {
  @ApiProperty() @IsString() orderItemId: string;
  @ApiProperty() @IsInt() @Min(1) quantity: number;
}
class ReturnDto {
  @ApiProperty({ enum: RETURN_REASONS }) @IsIn(RETURN_REASONS) reason: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(1000) comment?: string;
  @ApiProperty({ type: [ReturnItemDto] }) @IsArray() @ArrayNotEmpty() @ValidateNested({ each: true }) @Type(() => ReturnItemDto) items: ReturnItemDto[];
  @ApiPropertyOptional() @IsOptional() @IsArray() @ArrayMaxSize(6) @IsString({ each: true }) photoIds?: string[];
}
class DecisionDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(600) note?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(400) returnAddress?: string;
}
class RefundReturnDto {
  @ApiPropertyOptional({ description: 'vide : montant des articles retournes' }) @IsOptional() @IsInt() @Min(1) amountCents?: number;
  @ApiPropertyOptional({ default: true }) @IsOptional() @IsBoolean() restock?: boolean;
}

@Injectable()
export class ReturnsService {
  constructor(
    private readonly db: PrismaService, private readonly settings: SettingsService, private readonly notify: NotifyService,
    private readonly media: MediaService, private readonly orders: LifecycleService,
  ) {}

  async request(userId: string, orderId: string, d: ReturnDto) {
    const order = await this.db.order.findFirst({ where: { id: orderId, userId }, include: { items: { include: { returnItems: { include: { request: true } } } }, shipments: true } });
    if (!order) throw new NotFoundException('Commande introuvable');
    if (!['SHIPPED', 'PARTIALLY_SHIPPED', 'DELIVERED'].includes(order.status)) throw new BadRequestException({ code: 'NOT_RETURNABLE', message: 'Le retour est possible apres l\'expedition' });
    const rules = await this.settings.get('returns');
    const start = order.deliveredAt ?? order.shipments[order.shipments.length - 1]?.shippedAt ?? order.createdAt;
    if (Date.now() - start.getTime() > Number(rules.windowDays) * 86_400_000) throw new BadRequestException({ code: 'RETURN_WINDOW', message: `Le delai de retour de ${rules.windowDays} jours est depasse` });
    if (new Set(d.items.map((i) => i.orderItemId)).size !== d.items.length) throw new BadRequestException('Article en double');
    for (const i of d.items) {
      const item = order.items.find((x) => x.id === i.orderItemId);
      if (!item || item.isGift) throw new BadRequestException('Article non retournable');
      const already = item.returnItems.filter((r) => r.request.status !== 'REJECTED').reduce((n, r) => n + r.quantity, 0);
      if (i.quantity > item.quantity - already) throw new BadRequestException('Quantite de retour trop elevee');
    }
    const photoIds = await this.media.ownedPhotos(d.photoIds ?? [], userId, 'return');
    if (['damaged', 'defective', 'wrong_item'].includes(d.reason) && !photoIds.length) throw new BadRequestException({ code: 'PHOTO_REQUIRED', message: 'Ajoutez au moins une photo' });
    const created = await this.db.returnRequest.create({ data: { orderId, userId, reason: d.reason, comment: d.comment, photoIds, items: { create: d.items } }, include: { items: true } });
    await this.orders.event(orderId, 'return_requested');
    await this.notify.staff('admin.new_return', { vars: { number: order.number, reason: d.reason }, path: `/admin/returns/${created.id}` });
    return created;
  }

  mine(userId: string) {
    return this.db.returnRequest.findMany({ where: { userId }, include: { items: { include: { orderItem: true } }, order: { select: { number: true } } }, orderBy: { createdAt: 'desc' } });
  }

  async list(q: PageQuery, status?: string) {
    const where = { status: status && status in ReturnStatus ? (status as ReturnStatus) : undefined };
    const [items, total] = await Promise.all([this.db.returnRequest.findMany({ where, include: { order: { select: { number: true, email: true } }, items: true }, orderBy: { createdAt: 'desc' }, ...paging(q) }), this.db.returnRequest.count({ where })]);
    return paged(items, total, q);
  }

  async get(id: string) {
    const r = await this.db.returnRequest.findUnique({ where: { id }, include: { items: { include: { orderItem: true } }, order: true } });
    if (!r) throw new NotFoundException('Retour introuvable');
    return r;
  }

  private async step(id: string, from: ReturnStatus[], to: ReturnStatus, data: { adminNote?: string; returnAddress?: string; refundCents?: number } = {}) {
    const claimed = await this.db.returnRequest.updateMany({ where: { id, status: { in: from } }, data: { status: to, ...data } });
    if (!claimed.count) throw new BadRequestException('Action impossible dans l\'etat actuel du retour');
    const r = await this.get(id);
    await this.orders.event(r.orderId, `return_${to.toLowerCase()}`);
    const note = to === 'APPROVED' ? [r.returnAddress, r.adminNote].filter(Boolean).join('\n') : (r.adminNote ?? '');
    await this.orders.notifyCustomer(r.order, 'return.update', { status: (STATUS_TEXT[r.order.locale] ?? STATUS_TEXT.en)[to], note });
    return r;
  }

  async approve(id: string, d: DecisionDto) {
    const address = d.returnAddress || (await this.settings.get('returns')).address;
    if (!address) throw new BadRequestException('Indiquez l\'adresse de retour (ou enregistrez-la dans les reglages)');
    return this.step(id, ['REQUESTED'], 'APPROVED', { returnAddress: address, adminNote: d.note });
  }

  reject(id: string, d: DecisionDto) {
    if (!d.note) throw new BadRequestException('Expliquez le refus au client');
    return this.step(id, ['REQUESTED', 'APPROVED'], 'REJECTED', { adminNote: d.note });
  }

  receive(id: string, d: DecisionDto) {
    return this.step(id, ['APPROVED'], 'RECEIVED', { adminNote: d.note });
  }

  /**
   * Le retour est réservé (passé « remboursé ») AVANT l'appel au prestataire : un double clic ou deux
   * personnes de l'équipe en même temps ne remboursent jamais deux fois. En cas d'échec, il revient à son état.
   */
  async refund(id: string, d: RefundReturnDto, userId: string) {
    const r = await this.get(id);
    if (!['APPROVED', 'RECEIVED'].includes(r.status)) throw new BadRequestException('Retour non approuve');
    const goods = r.items.reduce((n, i) => n + Math.round(((i.orderItem.unitPriceCents * i.orderItem.quantity - i.orderItem.discountCents) * i.quantity) / i.orderItem.quantity), 0);
    const taxable = r.order.subtotalCents - r.order.discountCents;
    const tax = taxable > 0 ? Math.round((r.order.taxCents * goods) / taxable) : 0;
    const max = r.order.totalCents + r.order.giftCardCents - r.order.refundedCents;
    const amount = Math.min(d.amountCents ?? goods + tax, max);
    if (amount <= 0) throw new BadRequestException('Rien a rembourser sur cette commande');
    const claimed = await this.db.returnRequest.updateMany({ where: { id, status: r.status }, data: { status: 'REFUNDED', refundCents: amount } });
    if (!claimed.count) throw new BadRequestException('Ce retour vient d\'etre traite, rechargez la page');
    try {
      await this.orders.refund(r.orderId, amount, `Retour ${r.id.slice(-6)}`, userId, { silent: true });
    } catch (e) {
      await this.db.returnRequest.update({ where: { id }, data: { status: r.status, refundCents: r.refundCents } });
      throw e;
    }
    if (d.restock ?? true) await this.orders.restock(r.items.map((i) => ({ orderItemId: i.orderItemId, quantity: i.quantity })), 'return', r.order.number, userId);
    await this.orders.event(r.orderId, 'return_refunded');
    const out = await this.get(id);
    await this.orders.notifyCustomer(out.order, 'return.update', { status: (STATUS_TEXT[out.order.locale] ?? STATUS_TEXT.en).REFUNDED, note: formatMoney(amount, out.order.locale) });
    return { ...out, message: formatMoney(amount, 'fr') };
  }

  async photo(returnId: string, mediaId: string) {
    const r = await this.get(returnId);
    if (!r.photoIds.includes(mediaId)) throw new NotFoundException();
    return this.media.file(mediaId);
  }
}

@ApiTags('Mon compte - Retours')
@ApiBearerAuth()
@Controller('me')
class MyReturnsController {
  constructor(private readonly returns: ReturnsService) {}
  @Get('returns') list(@CurrentUser() u: AuthUser) { return this.returns.mine(u.id); }
  @Post('orders/:orderId/returns') request(@CurrentUser() u: AuthUser, @Param('orderId') orderId: string, @Body() dto: ReturnDto) { return this.returns.request(u.id, orderId, dto); }
}

@ApiTags('Admin - Retours')
@ApiBearerAuth()
@Controller('admin/returns')
class AdminReturnsController {
  constructor(private readonly returns: ReturnsService) {}
  @Can('orders.read') @Get() list(@Query() q: PageQuery, @Query('status') status?: string) { return this.returns.list(q, status); }
  @Can('orders.read') @Get(':id') get(@Param('id') id: string) { return this.returns.get(id); }
  @Can('orders.read') @Get(':id/photos/:mediaId')
  async photo(@Param('id') id: string, @Param('mediaId') mediaId: string, @Res() res: Response) {
    const file = await this.returns.photo(id, mediaId);
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(file.data);
  }
  @Can('orders.refund') @HttpCode(200) @Post(':id/approve') approve(@Param('id') id: string, @Body() dto: DecisionDto) { return this.returns.approve(id, dto); }
  @Can('orders.refund') @HttpCode(200) @Post(':id/reject') reject(@Param('id') id: string, @Body() dto: DecisionDto) { return this.returns.reject(id, dto); }
  @Can('orders.update') @HttpCode(200) @Post(':id/receive') receive(@Param('id') id: string, @Body() dto: DecisionDto) { return this.returns.receive(id, dto); }
  @Can('orders.refund') @HttpCode(200) @Post(':id/refund') refund(@Param('id') id: string, @Body() dto: RefundReturnDto, @CurrentUser() u: AuthUser) { return this.returns.refund(id, dto, u.id); }
}

@Module({ controllers: [MyReturnsController, AdminReturnsController], providers: [ReturnsService] })
export class ReturnsModule {}
