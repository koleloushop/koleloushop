import { Injectable, Logger } from '@nestjs/common';
import Stripe from 'stripe';
import { addBusinessDays } from '../../common/business-days';
import { localized } from '../../common/i18n';
import { env } from '../../config/env';
import { PrismaService } from '../../prisma/prisma.service';
import { SettingsService } from '../core/settings.service';
import { Parcel, quoteRates, taxFor } from './shipping.rules';

@Injectable()
export class ShippingService {
  private readonly logger = new Logger('Shipping');
  constructor(private readonly db: PrismaService, private readonly settings: SettingsService) {}

  async handlingDays(productDays = 0) {
    const s = await this.settings.get('shipping');
    const base = Math.max(Number(s.handlingDays), productDays);
    return s.vacation?.enabled ? base + Number(s.vacation.extraDays ?? 0) : base;
  }

  async options(parcel: Parcel, locale: string, productHandlingDays = 0) {
    const zones = await this.db.shippingZone.findMany({ where: { isActive: true }, include: { rates: true } });
    const { options, blocked } = quoteRates(zones, parcel);
    const handling = await this.handlingDays(productHandlingDays);
    const now = new Date();
    return {
      blocked,
      options: options.map((o) => ({
        id: o.rate.id, name: localized(o.rate.name, locale) ?? '', type: o.rate.type, priceCents: o.priceCents, handlingDays: handling,
        estimatedFrom: addBusinessDays(now, handling + o.rate.minDays), estimatedTo: addBusinessDays(now, handling + o.rate.maxDays),
      })),
    };
  }

  /** Taxes : table par Etat (reglable dans l'administration) ou Stripe Tax. */
  async tax(address: { country: string; state: string; zip: string; city?: string; line1?: string }, goodsCents: number, shippingCents: number) {
    const s = await this.settings.get('tax');
    if (s.provider === 'stripe' && env().STRIPE_TAX_ENABLED && env().STRIPE_SECRET_KEY && goodsCents > 0) {
      try {
        const stripe = new Stripe(env().STRIPE_SECRET_KEY!);
        const calc = await stripe.tax.calculations.create({
          currency: 'usd',
          line_items: [{ amount: goodsCents, reference: 'goods' }],
          shipping_cost: { amount: shippingCents },
          customer_details: { address: { country: address.country, state: address.state, postal_code: address.zip, city: address.city, line1: address.line1 }, address_source: 'shipping' },
        });
        return { cents: calc.tax_amount_exclusive, details: { provider: 'stripe', calculationId: calc.id, state: address.state } };
      } catch (e) {
        this.logger.error(`Stripe Tax : ${(e as Error).message}. Repli sur la table.`);
      }
    }
    const rate = await this.db.taxRate.findFirst({ where: { country: address.country, state: address.state, isActive: true } });
    return { cents: taxFor(rate, goodsCents, shippingCents), details: { provider: 'table', state: address.state, rateBps: rate?.rateBps ?? 0, taxShipping: rate?.taxShipping ?? false } };
  }
}
