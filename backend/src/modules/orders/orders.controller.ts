import { BadRequestException, Body, Controller, Delete, Get, Headers, HttpCode, Param, Patch, Post, Query, Req, Res, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayNotEmpty, IsArray, IsBoolean, IsDateString, IsEmail, IsInt, IsOptional, IsString, Length, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import { Response } from 'express';
import { AppRequest, AuthUser, Can, CurrentUser, Lang, Public } from '../../common/decorators';
import { PageQuery } from '../../common/pagination';
import { CartService } from '../cart/cart.service';
import { LifecycleService } from './lifecycle.service';
import { customerOrder, shipmentView, timeline } from './order.view';
import { OrdersService } from './orders.service';
import { ShipmentsService } from './shipments.service';

class ReasonDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(300) reason?: string;
}
class DelayResponseDto {
  @ApiProperty() @IsBoolean() accept: boolean;
}
class NoteDto {
  @ApiProperty() @IsString() @Length(1, 1000) message: string;
  @ApiPropertyOptional({ description: 'visible par le client' }) @IsOptional() @IsBoolean() isPublic?: boolean;
}
class RestockItem {
  @ApiProperty() @IsString() orderItemId: string;
  @ApiProperty() @IsInt() @Min(1) quantity: number;
}
class RefundDto {
  @ApiProperty() @IsInt() @Min(1) amountCents: number;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(300) reason?: string;
  @ApiPropertyOptional({ type: [RestockItem] }) @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => RestockItem) restock?: RestockItem[];
}
class DelayDto {
  @ApiProperty() @IsDateString() newDate: string;
}
class ShipmentDto {
  @ApiPropertyOptional({ description: 'id ou code ; devine d\'apres le numero si absent' }) @IsOptional() @IsString() carrierId?: string;
  @ApiProperty() @IsString() @Length(5, 60) trackingNumber: string;
  @ApiPropertyOptional({ type: [RestockItem] }) @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => RestockItem) items?: RestockItem[];
  @ApiPropertyOptional() @IsOptional() @IsDateString() estimatedAt?: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(1_000_000) costCents?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() notify?: boolean;
}
class CorrectDto {
  @ApiPropertyOptional() @IsOptional() @IsString() carrierId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(5, 60) trackingNumber?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() estimatedAt?: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) costCents?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() notify?: boolean;
}
class TrackDto {
  @ApiProperty() @IsString() @Length(1, 30) status: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200) message?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) location?: string;
}
class SlipsDto {
  @ApiProperty() @IsArray() @ArrayNotEmpty() @ArrayMaxSize(100) @IsString({ each: true }) ids: string[];
}
class LookupDto {
  @ApiProperty() @IsString() @Length(3, 30) number: string;
  @ApiProperty() @IsEmail() email: string;
}

const pdf = (res: Response, buffer: Buffer, name: string) => {
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${name}"`);
  res.send(buffer);
};

@ApiTags('Mon compte - Commandes')
@ApiBearerAuth()
@Controller('me/orders')
export class MyOrdersController {
  constructor(private readonly orders: OrdersService, private readonly lifecycle: LifecycleService, private readonly carts: CartService) {}

  @Get() list(@CurrentUser() u: AuthUser, @Query() q: PageQuery) { return this.orders.mine(u.id, q); }

  @Get(':id') async get(@CurrentUser() u: AuthUser, @Param('id') id: string) { return customerOrder(await this.orders.owned(id, u.id)); }

  @Get(':id/tracking')
  async tracking(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    const o = await this.orders.owned(id, u.id);
    return { number: o.number, status: o.status, promisedShipAt: o.promisedShipAt, timeline: timeline(o), shipments: o.shipments.map(shipmentView) };
  }

  @Get(':id/invoice')
  async invoice(@CurrentUser() u: AuthUser, @Param('id') id: string, @Res() res: Response) {
    await this.orders.owned(id, u.id);
    const file = await this.lifecycle.invoice(id);
    pdf(res, file.buffer, file.name);
  }

  /** « Commander a nouveau » : les articles encore disponibles retournent au panier. */
  @Post(':id/reorder')
  async reorder(@CurrentUser() u: AuthUser, @Param('id') id: string, @Lang() lang: string) {
    const o = await this.orders.owned(id, u.id);
    return this.carts.addMany({ userId: u.id, email: u.email }, o.items.filter((i) => i.variantId && !i.isGift).map((i) => ({ variantId: i.variantId!, quantity: i.quantity })), lang);
  }

  @HttpCode(200) @Post(':id/cancel')
  async cancel(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() dto: ReasonDto) {
    // Le client annule seul tant que la commande n'est pas en préparation (même règle que le bouton affiché).
    const mine = await this.orders.owned(id, u.id);
    if (!['PENDING_PAYMENT', 'PAID'].includes(mine.status)) throw new BadRequestException({ code: 'NOT_CANCELLABLE', message: 'Commande deja en preparation : contactez-nous ou demandez un retour' });
    return customerOrder(await this.lifecycle.cancel(id, dto.reason || 'Annulee par le client'));
  }

  @HttpCode(200) @Post(':id/delay-response')
  async delay(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() dto: DelayResponseDto) {
    await this.orders.owned(id, u.id);
    return customerOrder(await this.lifecycle.delayResponse(id, dto.accept));
  }
}

@ApiTags('Mon compte - Transactions')
@ApiBearerAuth()
@Controller('me/transactions')
export class MyTransactionsController {
  constructor(private readonly orders: OrdersService) {}

  @Get() list(@CurrentUser() u: AuthUser) { return this.orders.transactions(u.id); }
}

@ApiTags('Boutique - Suivi sans compte')
@Controller('orders')
export class GuestOrdersController {
  constructor(private readonly orders: OrdersService, private readonly lifecycle: LifecycleService) {}

  @Public() @Throttle({ default: { limit: 8, ttl: 60_000 } })
  @HttpCode(200) @Post('track')
  track(@Body() dto: LookupDto) { return this.orders.lookup(dto.number, dto.email); }

  /** Lien personnel contenu dans les e-mails. */
  @Public() @Get('access/:token') byToken(@Param('token') token: string) { return this.orders.byAccessToken(token); }

  @Public() @HttpCode(200) @Post('access/:token/delay-response')
  async delay(@Param('token') token: string, @Body() dto: DelayResponseDto) {
    const o = await this.orders.byAccessToken(token);
    return customerOrder(await this.lifecycle.delayResponse(o.id, dto.accept));
  }
}

@ApiTags('Admin - Commandes et expeditions')
@ApiBearerAuth()
@Controller('admin/orders')
export class AdminOrdersController {
  constructor(private readonly orders: OrdersService, private readonly lifecycle: LifecycleService, private readonly shipments: ShipmentsService) {}

  @Can('orders.read') @Get()
  list(@Query() q: PageQuery, @Query('status') status?: string, @Query('from') from?: string, @Query('to') to?: string, @Query('late') late?: string, @Query('toShip') toShip?: string) {
    return this.orders.list(q, { status, from, to, late, toShip });
  }

  @Can('orders.read') @HttpCode(200) @Post('packing-slips')
  async slips(@Body() dto: SlipsDto, @Res() res: Response) { pdf(res, await this.orders.slips(dto.ids), 'packing-slips.pdf'); }

  @Can('orders.ship') @Post('shipments/import')
  @ApiConsumes('multipart/form-data') @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 1_000_000 } }))
  import(@UploadedFile() file: Express.Multer.File, @CurrentUser() u: AuthUser) { return this.shipments.import(file, u.id); }

  @Can('orders.read') @Get(':id') get(@Param('id') id: string) { return this.orders.detail(id); }

  @Can('orders.read') @Get(':id/packing-slip')
  async slip(@Param('id') id: string, @Res() res: Response) { pdf(res, await this.orders.slips([id]), 'packing-slip.pdf'); }

  @Can('orders.read') @Get(':id/invoice')
  async invoice(@Param('id') id: string, @Res() res: Response) {
    const file = await this.lifecycle.invoice(id);
    pdf(res, file.buffer, file.name);
  }

  @Can('orders.update') @HttpCode(200) @Post(':id/preparing')
  async preparing(@Param('id') id: string, @CurrentUser() u: AuthUser) {
    await this.orders.setPreparing(id, u.id);
    return this.orders.detail(id);
  }

  @Can('orders.update') @Post(':id/notes')
  async note(@Param('id') id: string, @Body() dto: NoteDto, @CurrentUser() u: AuthUser) {
    await this.lifecycle.get(id);
    return this.lifecycle.event(id, 'note', dto.message, { userId: u.id, isPublic: dto.isPublic ?? false });
  }

  /** Annuler une commande payée la rembourse : il faut aussi le droit de rembourser. */
  @Can('orders.update', 'orders.refund') @HttpCode(200) @Post(':id/cancel')
  async cancel(@Param('id') id: string, @Body() dto: ReasonDto, @CurrentUser() u: AuthUser) {
    await this.lifecycle.cancel(id, dto.reason || 'Annulee par la boutique', u.id);
    return this.orders.detail(id);
  }

  @Can('orders.refund') @Post(':id/refunds')
  async refund(@Param('id') id: string, @Body() dto: RefundDto, @CurrentUser() u: AuthUser) {
    const order = await this.lifecycle.get(id);
    const restock = dto.restock ?? [];
    for (const r of restock) if (!order.items.some((i) => i.id === r.orderItemId && r.quantity <= i.quantity)) throw new BadRequestException('Remise en stock invalide');
    await this.lifecycle.refund(id, dto.amountCents, dto.reason ?? '', u.id);
    await this.lifecycle.restock(restock, 'refund', order.number, u.id);
    return this.orders.detail(id);
  }

  @Can('orders.update') @HttpCode(200) @Post(':id/delay')
  async delay(@Param('id') id: string, @Body() dto: DelayDto, @CurrentUser() u: AuthUser) {
    await this.lifecycle.delay(id, new Date(dto.newDate), u.id);
    return this.orders.detail(id);
  }

  @Can('orders.ship') @Post(':id/shipments')
  async ship(@Param('id') id: string, @Body() dto: ShipmentDto, @CurrentUser() u: AuthUser) {
    await this.shipments.create(id, dto, u.id);
    return this.orders.detail(id);
  }

  @Can('orders.ship') @HttpCode(200) @Post(':id/delivered')
  async delivered(@Param('id') id: string) {
    await this.shipments.delivered(id);
    return this.orders.detail(id);
  }
}

@ApiTags('Admin - Commandes et expeditions')
@ApiBearerAuth()
@Controller('admin/shipments')
export class AdminShipmentsController {
  constructor(private readonly shipments: ShipmentsService) {}
  @Can('orders.ship') @Patch(':id') correct(@Param('id') id: string, @Body() dto: CorrectDto, @CurrentUser() u: AuthUser) { return this.shipments.correct(id, dto, u.id); }
  @Can('orders.ship') @Post(':id/events') track(@Param('id') id: string, @Body() dto: TrackDto) { return this.shipments.track(id, dto); }
  @Can('orders.ship') @Delete(':id') remove(@Param('id') id: string, @CurrentUser() u: AuthUser) { return this.shipments.remove(id, u.id); }
}

@ApiTags('Webhooks')
@Controller('webhooks/tracking')
export class TrackingWebhookController {
  constructor(private readonly shipments: ShipmentsService) {}
  @Public() @HttpCode(200) @Post()
  handle(@Req() req: AppRequest, @Headers('x-signature') signature: string, @Body() body: Record<string, string>) {
    return this.shipments.webhook(req.rawBody, signature ?? '', body);
  }
}
