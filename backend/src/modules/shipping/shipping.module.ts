import { BadRequestException, Body, Controller, Delete, Get, Global, Module, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { ArrayMaxSize, IsArray, IsBoolean, IsIn, IsInt, IsObject, IsOptional, IsString, Length, Matches, Max, MaxLength, Min } from 'class-validator';
import { Can, Lang, Public } from '../../common/decorators';
import { localized } from '../../common/i18n';
import { json } from '../../common/json';
import { US_STATES } from '../../common/us-address';
import { PrismaService } from '../../prisma/prisma.service';
import { cleanTracking, detectCarrier, trackingLink } from './shipping.rules';
import { ShippingService } from './shipping.service';

class CarrierDto {
  @ApiPropertyOptional() @IsOptional() @Matches(/^[a-z0-9_-]{2,30}$/) code?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(1, 60) name?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() logoUrl?: string;
  @ApiPropertyOptional({ example: 'https://exemple.com/suivi?n={number}' }) @IsOptional() @IsString() @Matches(/^https:\/\/.*\{number\}.*$/, { message: 'Lien https contenant {number}' }) trackingUrl?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200) numberPattern?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isActive?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsInt() position?: number;
}
class ZoneDto {
  @ApiProperty() @IsString() @Length(1, 60) name: string;
  @ApiPropertyOptional() @IsOptional() @IsArray() @IsString({ each: true }) countries?: string[];
  @ApiPropertyOptional() @IsOptional() @IsArray() @ArrayMaxSize(80) @IsString({ each: true }) states?: string[];
  @ApiPropertyOptional() @IsOptional() @IsInt() position?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isActive?: boolean;
}
class RateDto {
  @ApiProperty() @IsObject() name: Record<string, string>;
  @ApiProperty() @IsIn(['FLAT', 'WEIGHT', 'SUBTOTAL', 'PICKUP', 'LOCAL']) type: 'FLAT' | 'WEIGHT' | 'SUBTOTAL' | 'PICKUP' | 'LOCAL';
  @ApiProperty() @IsInt() @Min(0) priceCents: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) perKgCents?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() minWeightGrams?: number | null;
  @ApiPropertyOptional() @IsOptional() @IsInt() maxWeightGrams?: number | null;
  @ApiPropertyOptional() @IsOptional() @IsInt() minSubtotalCents?: number | null;
  @ApiPropertyOptional() @IsOptional() @IsInt() maxSubtotalCents?: number | null;
  @ApiPropertyOptional() @IsOptional() @IsInt() freeOverCents?: number | null;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(90) minDays?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(120) maxDays?: number;
  @ApiPropertyOptional() @IsOptional() @IsArray() @IsString({ each: true }) zipPrefixes?: string[];
  @ApiPropertyOptional() @IsOptional() @IsBoolean() allowsFlammable?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() allowsLithium?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isActive?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsInt() position?: number;
}
class TaxDto {
  @ApiProperty() @IsInt() @Min(0) @Max(2500) rateBps: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() taxShipping?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isActive?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) thresholdCents?: number | null;
}

@ApiTags('Boutique - Livraison')
@Controller()
class ShippingPublicController {
  constructor(private readonly db: PrismaService) {}

  @Public() @Get('shipping/states')
  states() { return Object.entries(US_STATES).map(([code, s]) => ({ code, name: s.name })); }

  /** Delais et tarifs affiches sur la page « Livraison ». */
  @Public() @Get('shipping/rates')
  async rates(@Lang() lang: string) {
    const zones = await this.db.shippingZone.findMany({ where: { isActive: true }, include: { rates: { where: { isActive: true }, orderBy: { position: 'asc' } } }, orderBy: { position: 'asc' } });
    return zones.map((z) => ({ name: z.name, states: z.states, rates: z.rates.map((r) => ({ name: localized(r.name, lang), priceCents: r.priceCents, freeOverCents: r.freeOverCents, minDays: r.minDays, maxDays: r.maxDays })) }));
  }
}

@ApiTags('Admin - Expedition et taxes')
@ApiBearerAuth()
@Controller('admin/shipping')
class ShippingAdminController {
  constructor(private readonly db: PrismaService) {}

  @Can('orders.read') @Get('carriers') carriers() { return this.db.carrier.findMany({ orderBy: { position: 'asc' } }); }

  @Can('orders.ship') @Get('detect')
  async detect(@Query('number') number: string) {
    if (!number) throw new BadRequestException('Numero requis');
    const carrier = detectCarrier(await this.db.carrier.findMany({ where: { isActive: true } }), number);
    return { number: cleanTracking(number), carrier, trackingUrl: carrier ? trackingLink(carrier.trackingUrl, cleanTracking(number)) : null };
  }

  @Can('shipping.manage') @Post('carriers')
  addCarrier(@Body() dto: CarrierDto) {
    if (!dto.code || !dto.name || !dto.trackingUrl) throw new BadRequestException('code, name et trackingUrl sont requis');
    return this.db.carrier.create({ data: { ...dto, code: dto.code, name: dto.name, trackingUrl: dto.trackingUrl } });
  }
  @Can('shipping.manage') @Patch('carriers/:id') editCarrier(@Param('id') id: string, @Body() dto: CarrierDto) { return this.db.carrier.update({ where: { id }, data: dto }); }
  @Can('shipping.manage') @Delete('carriers/:id')
  async removeCarrier(@Param('id') id: string) {
    const c = await this.db.carrier.findUniqueOrThrow({ where: { id }, include: { _count: { select: { shipments: true } } } });
    if (c.isSystem || c._count.shipments) return this.db.carrier.update({ where: { id }, data: { isActive: false } });
    return this.db.carrier.delete({ where: { id } });
  }

  @Can('shipping.manage') @Get('zones') zones() { return this.db.shippingZone.findMany({ include: { rates: { orderBy: { position: 'asc' } } }, orderBy: { position: 'asc' } }); }
  @Can('shipping.manage') @Post('zones') addZone(@Body() dto: ZoneDto) { return this.db.shippingZone.create({ data: dto }); }
  @Can('shipping.manage') @Put('zones/:id') editZone(@Param('id') id: string, @Body() dto: ZoneDto) { return this.db.shippingZone.update({ where: { id }, data: dto }); }
  @Can('shipping.manage') @Delete('zones/:id') removeZone(@Param('id') id: string) { return this.db.shippingZone.delete({ where: { id } }); }
  @Can('shipping.manage') @Post('zones/:id/rates') addRate(@Param('id') zoneId: string, @Body() dto: RateDto) { return this.db.shippingRate.create({ data: { ...dto, name: json(dto.name), zoneId } }); }
  @Can('shipping.manage') @Put('rates/:id') editRate(@Param('id') id: string, @Body() dto: RateDto) { return this.db.shippingRate.update({ where: { id }, data: { ...dto, name: json(dto.name) } }); }
  @Can('shipping.manage') @Delete('rates/:id') removeRate(@Param('id') id: string) { return this.db.shippingRate.delete({ where: { id } }); }

  @Can('shipping.manage') @Get('taxes') taxes() { return this.db.taxRate.findMany({ orderBy: { state: 'asc' } }); }
  @Can('shipping.manage') @Put('taxes/:state')
  setTax(@Param('state') state: string, @Body() dto: TaxDto) {
    const code = state.toUpperCase();
    if (!US_STATES[code]) throw new BadRequestException('Etat inconnu');
    return this.db.taxRate.upsert({ where: { country_state: { country: 'US', state: code } }, create: { state: code, ...dto }, update: dto });
  }
}

@Global()
@Module({ controllers: [ShippingPublicController, ShippingAdminController], providers: [ShippingService], exports: [ShippingService] })
export class ShippingModule {}
