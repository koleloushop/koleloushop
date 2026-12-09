import { BadRequestException, Body, Controller, Headers, HttpCode, Module, NotFoundException, Param, Post, Req } from '@nestjs/common';
import { ApiHeader, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Type } from 'class-transformer';
import { IsBoolean, IsEmail, IsIn, IsOptional, IsString, Matches, MaxLength, ValidateNested } from 'class-validator';
import Stripe from 'stripe';
import { AddressDto } from '../../common/address.dto';
import { AppRequest, AuthUser, CurrentUser, Lang, OptionalAuth, Public } from '../../common/decorators';
import { env } from '../../config/env';
import { PaymentsService } from '../orders/payments.service';
import { LifecycleService } from '../orders/lifecycle.service';
import { CheckoutService } from './checkout.service';

class CheckoutDto {
  @ApiPropertyOptional() @IsOptional() @IsString() addressId?: string;
  @ApiPropertyOptional() @IsOptional() @ValidateNested() @Type(() => AddressDto) address?: AddressDto;
  @ApiPropertyOptional() @IsOptional() @ValidateNested() @Type(() => AddressDto) billingAddress?: AddressDto;
  @ApiPropertyOptional() @IsOptional() @IsString() rateId?: string;
  @ApiPropertyOptional() @IsOptional() @IsIn(['stripe', 'paypal', 'fake']) provider?: 'stripe' | 'paypal' | 'fake';
  @ApiPropertyOptional() @IsOptional() @IsEmail() email?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(500) note?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() saveAddress?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() marketingConsent?: boolean;
}
class AccessDto {
  @ApiProperty() @IsString() accessToken: string;
}
class FakeCardDto {
  @ApiPropertyOptional() @IsOptional() @IsIn(['visa', 'mastercard', 'amex', 'discover', 'card']) brand?: string;
  @ApiPropertyOptional() @IsOptional() @Matches(/^\d{4}$/) last4?: string;
}
class FakeDto extends AccessDto {
  @ApiProperty() @IsIn(['success', 'failure']) outcome: 'success' | 'failure';
  @ApiPropertyOptional() @IsOptional() @IsIn(['declined', 'insufficient_funds', 'expired_card', 'incorrect_cvc']) reason?: string;
  @ApiPropertyOptional() @IsOptional() @ValidateNested() @Type(() => FakeCardDto) card?: FakeCardDto;
}

const owner = (u: AuthUser | undefined, token?: string) => (u ? { userId: u.id, email: u.email } : { token });

@ApiTags('Boutique - Paiement')
@ApiHeader({ name: 'x-cart-token', required: false })
@Controller('checkout')
class CheckoutController {
  constructor(private readonly checkout: CheckoutService) {}

  @OptionalAuth() @HttpCode(200) @Post('quote')
  quote(@CurrentUser() u: AuthUser | undefined, @Headers('x-cart-token') t: string, @Body() dto: CheckoutDto, @Lang() lang: string) {
    return this.checkout.quote(owner(u, t), dto, lang);
  }

  @OptionalAuth() @Throttle({ default: { limit: 15, ttl: 60_000 } })
  @ApiHeader({ name: 'idempotency-key', required: true })
  @Post('sessions')
  create(@CurrentUser() u: AuthUser | undefined, @Headers('x-cart-token') t: string, @Headers('idempotency-key') key: string, @Body() dto: CheckoutDto, @Lang() lang: string) {
    return this.checkout.create(owner(u, t), dto, lang, key);
  }

  @Public() @HttpCode(200) @Post('paypal/:orderId/capture')
  capture(@Param('orderId') id: string, @Body() dto: AccessDto) { return this.checkout.capturePaypal(id, dto.accessToken); }

  /** Page de retour : confirme le paiement Stripe auprès de Stripe, sans attendre le webhook. */
  @Public() @Throttle({ default: { limit: 30, ttl: 60_000 } }) @HttpCode(200) @Post(':orderId/sync')
  sync(@Param('orderId') id: string, @Body() dto: AccessDto) { return this.checkout.syncStripe(id, dto.accessToken); }

  /** Paiement simulé : développement (FAKE_PAYMENTS) ou démonstration (PAYMENT_SIMULATION), jamais à côté de Stripe/PayPal en production. */
  @Public() @Throttle({ default: { limit: 20, ttl: 60_000 } }) @HttpCode(200) @Post('fake/:orderId')
  fake(@Param('orderId') id: string, @Body() dto: FakeDto) { return this.checkout.fakePay(id, dto.accessToken, dto.outcome, dto.card, dto.reason); }
}

@ApiTags('Webhooks')
@Controller('webhooks')
class PaymentWebhooksController {
  constructor(private readonly checkout: CheckoutService, private readonly payments: PaymentsService, private readonly orders: LifecycleService) {}

  @Public() @HttpCode(200) @Post('stripe')
  async stripe(@Req() req: AppRequest, @Headers('stripe-signature') signature: string) {
    const secret = env().STRIPE_WEBHOOK_SECRET;
    if (!secret) throw new NotFoundException();
    let event: Stripe.Event;
    try {
      event = this.payments.stripe().webhooks.constructEvent(req.rawBody!, signature, secret);
    } catch {
      throw new BadRequestException('Signature invalide');
    }
    return this.checkout.once('stripe', event.id, async () => {
      if (event.type === 'payment_intent.succeeded' || event.type === 'payment_intent.payment_failed') {
        const intent = event.data.object;
        const orderId = intent.metadata?.orderId;
        if (!orderId || intent.currency !== 'usd') return;
        if (event.type === 'payment_intent.succeeded') await this.orders.markPaid(orderId, { provider: 'stripe', providerRef: intent.id, amountCents: intent.amount_received, method: intent.payment_method_types?.[0] });
        else await this.checkout.failed(orderId, 'stripe', intent.id);
      } else if (event.type === 'charge.dispute.created') {
        const ref = event.data.object.payment_intent;
        if (ref) await this.checkout.disputed('stripe', String(ref));
      } else if (event.type === 'charge.refunded') {
        const charge = event.data.object;
        if (charge.payment_intent) {
          const pi = String(charge.payment_intent);
          await this.checkout.externalRefund('stripe', pi, await this.payments.stripeExternalRefunds(pi));
        }
      }
    });
  }

  @Public() @HttpCode(200) @Post('paypal')
  async paypal(@Req() req: AppRequest, @Body() body: any) {
    const id = env().PAYPAL_WEBHOOK_ID;
    if (!id) throw new NotFoundException();
    const h = req.headers;
    const check = await this.payments.paypal('/v1/notifications/verify-webhook-signature', 'POST', {
      auth_algo: h['paypal-auth-algo'], cert_url: h['paypal-cert-url'], transmission_id: h['paypal-transmission-id'],
      transmission_sig: h['paypal-transmission-sig'], transmission_time: h['paypal-transmission-time'], webhook_id: id, webhook_event: body,
    });
    if (check.verification_status !== 'SUCCESS') throw new BadRequestException('Signature invalide');
    return this.checkout.once('paypal', String(body.id), async () => {
      const resource = body.resource ?? {};
      const ref = resource.supplementary_data?.related_ids?.order_id;
      if (body.event_type === 'PAYMENT.CAPTURE.COMPLETED' && resource.custom_id && ref) await this.orders.markPaid(resource.custom_id, { provider: 'paypal', providerRef: ref, amountCents: Math.round(Number(resource.amount?.value) * 100), method: 'paypal' });
      else if (body.event_type === 'PAYMENT.CAPTURE.DENIED' && resource.custom_id && ref) await this.checkout.failed(resource.custom_id, 'paypal', ref);
      else if (body.event_type === 'CUSTOMER.DISPUTE.CREATED') {
        const invoice = resource.disputed_transactions?.[0]?.invoice_number;
        if (invoice) await this.checkout.disputedByNumber(String(invoice));
      }
    });
  }
}

@Module({ controllers: [CheckoutController, PaymentWebhooksController], providers: [CheckoutService], exports: [CheckoutService] })
export class CheckoutModule {}
