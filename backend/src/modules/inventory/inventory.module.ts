import { Body, Controller, Delete, Get, Global, Module, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsDateString, IsEmail, IsInt, IsOptional, IsString, Length, Max, MaxLength, Min, NotEquals, ValidateNested } from 'class-validator';
import { AuthUser, Can, CurrentUser } from '../../common/decorators';
import { PageQuery } from '../../common/pagination';
import { PrismaService } from '../../prisma/prisma.service';
import { InventoryService } from './inventory.service';

class AdjustDto {
  @ApiProperty() @IsString() variantId: string;
  @ApiProperty() @IsInt() @NotEquals(0) @Min(-100000) @Max(100000) delta: number;
  @ApiProperty({ example: 'casse' }) @IsString() @Length(2, 80) reason: string;
}
class CountItem {
  @ApiPropertyOptional() @IsOptional() @IsString() variantId?: string;
  @ApiPropertyOptional({ description: 'code-barres ou SKU scanne' }) @IsOptional() @IsString() code?: string;
  @ApiProperty() @IsInt() @Min(0) counted: number;
}
class CountDto {
  @ApiProperty({ type: [CountItem] }) @IsArray() @ArrayMaxSize(1000) @ValidateNested({ each: true }) @Type(() => CountItem) items: CountItem[];
}
class ReceiveDto {
  @ApiProperty() @IsString() variantId: string;
  @ApiProperty() @IsString() @Length(1, 60) code: string;
  @ApiProperty() @IsInt() @Min(1) @Max(100000) quantity: number;
  @ApiPropertyOptional() @IsOptional() @IsString() supplierId?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() expiresAt?: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) unitCostCents?: number;
}
class SupplierDto {
  @ApiProperty() @IsString() @Length(1, 80) name: string;
  @ApiPropertyOptional() @IsOptional() @IsEmail() email?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(30) phone?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(500) notes?: string;
}

@ApiTags('Admin - Stock')
@ApiBearerAuth()
@Controller('admin/inventory')
class InventoryController {
  constructor(private readonly stock: InventoryService, private readonly db: PrismaService) {}

  @Can('inventory.read') @Get() list(@Query() q: PageQuery, @Query('filter') filter?: string) { return this.stock.overview(q, filter); }
  @Can('inventory.read') @Get('expiring') expiring(@Query('days') days?: string) { return this.stock.expiring(Math.min(Number(days) || 120, 730)); }
  @Can('inventory.read') @Get('variants/:id/movements') movements(@Param('id') id: string) { return this.stock.movements(id); }
  @Can('inventory.write') @Post('adjust') adjust(@Body() dto: AdjustDto, @CurrentUser() u: AuthUser) { return this.stock.adjust(dto.variantId, dto.delta, dto.reason, u.id); }
  @Can('inventory.write') @Post('count') count(@Body() dto: CountDto, @CurrentUser() u: AuthUser) { return this.stock.count(dto.items, u.id); }
  @Can('inventory.write') @Post('lots') receive(@Body() dto: ReceiveDto, @CurrentUser() u: AuthUser) { return this.stock.receive(dto, u.id); }

  @Can('inventory.read') @Get('suppliers') suppliers() { return this.db.supplier.findMany({ orderBy: { name: 'asc' } }); }
  @Can('inventory.write') @Post('suppliers') addSupplier(@Body() dto: SupplierDto) { return this.db.supplier.create({ data: dto }); }
  @Can('inventory.write') @Patch('suppliers/:id') editSupplier(@Param('id') id: string, @Body() dto: SupplierDto) { return this.db.supplier.update({ where: { id }, data: dto }); }
  @Can('inventory.write') @Delete('suppliers/:id') removeSupplier(@Param('id') id: string) { return this.db.supplier.delete({ where: { id } }); }
}

@Global()
@Module({ controllers: [InventoryController], providers: [InventoryService], exports: [InventoryService] })
export class InventoryModule {}
