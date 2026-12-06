import { Body, Controller, Delete, Get, Global, Headers, HttpCode, Module, NotFoundException, Param, Patch, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiProperty, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsEmail, IsInt, IsOptional, IsString, Length, Max, Min, ValidateNested } from 'class-validator';
import { AuthUser, CurrentUser, Lang, OptionalAuth } from '../../common/decorators';
import { SettingsService } from '../core/settings.service';
import { CartOwner, CartService, MAX_QUANTITY } from './cart.service';

class ItemDto {
  @ApiProperty() @IsString() variantId: string;
  @ApiProperty() @IsInt() @Min(1) @Max(MAX_QUANTITY) quantity: number;
}
class QuantityDto {
  @ApiProperty() @IsInt() @Min(0) @Max(MAX_QUANTITY) quantity: number;
}
class CodeDto {
  @ApiProperty() @IsString() @Length(3, 40) code: string;
}
class GiftDto {
  @ApiProperty() @IsOptional() @IsString() variantId: string | null;
}
class ManyDto {
  @ApiProperty({ type: [ItemDto] }) @IsArray() @ArrayMaxSize(100) @ValidateNested({ each: true }) @Type(() => ItemDto) items: ItemDto[];
}
class MergeDto {
  @ApiProperty() @IsString() token: string;
}
class EmailDto {
  @ApiProperty() @IsEmail() email: string;
}

const owner = (u: AuthUser | undefined, token?: string): CartOwner => (u ? { userId: u.id, email: u.email } : { token });

@ApiTags('Boutique - Panier')
@ApiHeader({ name: 'x-cart-token', required: false, description: 'Jeton du panier anonyme' })
@Controller('cart')
class CartController {
  constructor(private readonly carts: CartService, private readonly settings: SettingsService) {}

  @OptionalAuth() @Get()
  async get(@CurrentUser() u: AuthUser | undefined, @Headers('x-cart-token') t: string, @Lang() lang: string) {
    const o = owner(u, t);
    return this.carts.view(await this.carts.find(o), lang, o);
  }

  @OptionalAuth() @Post('items')
  add(@CurrentUser() u: AuthUser | undefined, @Headers('x-cart-token') t: string, @Lang() lang: string, @Body() dto: ItemDto) {
    return this.carts.setItem(owner(u, t), dto.variantId, dto.quantity, lang, 'add');
  }

  @OptionalAuth() @Patch('items/:variantId')
  set(@CurrentUser() u: AuthUser | undefined, @Headers('x-cart-token') t: string, @Lang() lang: string, @Param('variantId') id: string, @Body() dto: QuantityDto) {
    return this.carts.setItem(owner(u, t), id, dto.quantity, lang, 'set');
  }

  @OptionalAuth() @Delete('items/:variantId')
  remove(@CurrentUser() u: AuthUser | undefined, @Headers('x-cart-token') t: string, @Lang() lang: string, @Param('variantId') id: string) {
    return this.carts.setItem(owner(u, t), id, 0, lang, 'set');
  }

  @OptionalAuth() @Delete()
  clear(@CurrentUser() u: AuthUser | undefined, @Headers('x-cart-token') t: string, @Lang() lang: string) { return this.carts.clear(owner(u, t), lang); }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @OptionalAuth() @Post('coupon')
  coupon(@CurrentUser() u: AuthUser | undefined, @Headers('x-cart-token') t: string, @Lang() lang: string, @Body() dto: CodeDto) { return this.carts.setCode(owner(u, t), 'coupon', dto.code, lang); }

  @OptionalAuth() @Delete('coupon')
  noCoupon(@CurrentUser() u: AuthUser | undefined, @Headers('x-cart-token') t: string, @Lang() lang: string) { return this.carts.setCode(owner(u, t), 'coupon', null, lang); }

  @Throttle({ default: { limit: 6, ttl: 60_000 } })
  @OptionalAuth() @Post('gift-card')
  giftCard(@CurrentUser() u: AuthUser | undefined, @Headers('x-cart-token') t: string, @Lang() lang: string, @Body() dto: CodeDto) { return this.carts.setCode(owner(u, t), 'giftCard', dto.code, lang); }

  @OptionalAuth() @Delete('gift-card')
  noGiftCard(@CurrentUser() u: AuthUser | undefined, @Headers('x-cart-token') t: string, @Lang() lang: string) { return this.carts.setCode(owner(u, t), 'giftCard', null, lang); }

  @OptionalAuth() @Put('gift')
  gift(@CurrentUser() u: AuthUser | undefined, @Headers('x-cart-token') t: string, @Lang() lang: string, @Body() dto: GiftDto) { return this.carts.chooseGift(owner(u, t), dto.variantId, lang); }

  @OptionalAuth() @Put('email')
  email(@CurrentUser() u: AuthUser | undefined, @Headers('x-cart-token') t: string, @Lang() lang: string, @Body() dto: EmailDto) { return this.carts.setEmail(owner(u, t), u?.email ?? dto.email, lang); }

  @OptionalAuth() @Post('import')
  async import(@CurrentUser() u: AuthUser | undefined, @Headers('x-cart-token') t: string, @Lang() lang: string, @Body() dto: ManyDto) {
    if (!(await this.settings.enabled('cart_sharing'))) throw new NotFoundException();
    return this.carts.addMany(owner(u, t), dto.items, lang);
  }

  @ApiBearerAuth() @HttpCode(200) @Post('merge')
  merge(@CurrentUser() u: AuthUser, @Lang() lang: string, @Body() dto: MergeDto) { return this.carts.merge(u.id, dto.token, lang); }
}

@Global()
@Module({ controllers: [CartController], providers: [CartService], exports: [CartService] })
export class CartModule {}
