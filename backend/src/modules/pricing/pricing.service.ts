import { BadRequestException, Global, Injectable, Module } from '@nestjs/common';
import { Coupon } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { SettingsService } from '../core/settings.service';
import { PromoRule } from './pricing.engine';

export const activeWindow = (now = new Date()) => ({
  AND: [{ OR: [{ startsAt: null }, { startsAt: { lte: now } }] }, { OR: [{ endsAt: null }, { endsAt: { gt: now } }] }],
});

@Injectable()
export class PricingService {
  constructor(private readonly db: PrismaService, private readonly settings: SettingsService) {}

  async promotions(): Promise<PromoRule[]> {
    return this.db.promotion.findMany({ where: { isActive: true, ...activeWindow() }, orderBy: { priority: 'desc' } });
  }

  /** Remise de destockage la plus forte parmi les lots encore en stock. */
  async clearance(variantIds: string[]): Promise<Map<string, number>> {
    if (!variantIds.length || !(await this.settings.enabled('auto_clearance'))) return new Map();
    const rows = await this.db.lot.groupBy({
      by: ['variantId'],
      where: { variantId: { in: variantIds }, quantity: { gt: 0 }, clearancePct: { gt: 0 }, OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
      _max: { clearancePct: true },
    });
    return new Map(rows.map((r) => [r.variantId, r._max.clearancePct ?? 0]));
  }

  async coupon(code: string, subtotalCents: number, userId?: string | null, email?: string | null): Promise<Coupon> {
    const fail = (message: string) => new BadRequestException({ code: 'COUPON', message });
    const c = await this.db.coupon.findFirst({ where: { code: code.trim().toUpperCase(), isActive: true, ...activeWindow() } });
    if (!c) throw fail('Code inconnu ou expire');
    if (c.maxUses !== null && c.usedCount >= c.maxUses) throw fail('Ce code a atteint sa limite');
    if (subtotalCents < c.minSubtotalCents) throw fail(`Montant minimal non atteint (${(c.minSubtotalCents / 100).toFixed(2)} $)`);
    const who = userId ? { userId } : email ? { email: email.toLowerCase() } : null;
    if (who) {
      const base = { ...who, status: { notIn: ['PENDING_PAYMENT' as const, 'CANCELLED' as const] } };
      if (c.firstOrderOnly && (await this.db.order.count({ where: base }))) throw fail('Reserve a la premiere commande');
      if (c.maxUsesPerUser !== null && (await this.db.order.count({ where: { ...base, couponCode: c.code } })) >= c.maxUsesPerUser) throw fail('Vous avez deja utilise ce code');
    }
    return c;
  }

  async giftCard(code: string) {
    if (!(await this.settings.enabled('gift_cards'))) throw new BadRequestException({ code: 'GIFT_CARD', message: 'Cartes cadeaux non activees' });
    const card = await this.db.giftCard.findUnique({ where: { code: code.replace(/[\s-]/g, '').toUpperCase() } });
    if (!card || !card.isActive || card.balanceCents <= 0 || (card.expiresAt && card.expiresAt < new Date()))
      throw new BadRequestException({ code: 'GIFT_CARD', message: 'Carte cadeau inconnue, expiree ou vide' });
    return card;
  }
}

@Global()
@Module({ providers: [PricingService], exports: [PricingService] })
export class PricingModule {}
