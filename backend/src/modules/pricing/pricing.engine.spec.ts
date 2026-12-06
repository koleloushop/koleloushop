import { allocate, bundleDiscounts, couponDiscount, PromoRule, unitPrice } from './pricing.engine';

const promo = (p: Partial<PromoRule>): PromoRule => ({ id: 'p', name: {}, type: 'PERCENT_OFF', value: 0, buyQuantity: null, payQuantity: null, thresholdCents: 0, productIds: [], categoryIds: [], giftVariantIds: [], priority: 0, ...p });

describe('regles de prix', () => {
  const item = { productId: 'a', categoryIds: ['c'], priceCents: 1000 };

  it('retient la meilleure remise sans cumul', () => {
    const r = unitPrice({ ...item, clearancePct: 40 }, [promo({ value: 20 }), promo({ id: 'q', type: 'AMOUNT_OFF', value: 500 })]);
    expect(r.unitCents).toBe(500);
    expect(r.compareAtCents).toBe(1000);
    expect(r.percentOff).toBe(50);
  });

  it('ignore une promotion qui vise un autre rayon', () => {
    expect(unitPrice(item, [promo({ value: 50, categoryIds: ['autre'] })]).unitCents).toBe(1000);
  });

  it('offre les unites les moins cheres des lots 3 pour 2', () => {
    const d = bundleDiscounts([
      { key: 'x', ...item, quantity: 2, unitCents: 1000 },
      { key: 'y', ...item, quantity: 1, unitCents: 400 },
    ], [promo({ type: 'BUNDLE', buyQuantity: 3, payQuantity: 2 })]);
    expect([...d.entries()]).toEqual([['y', 400]]);
  });

  it('ne depasse jamais le montant du panier', () => {
    expect(couponDiscount({ type: 'FIXED', value: 5000, minSubtotalCents: 0 }, 1200).cents).toBe(1200);
    expect(couponDiscount({ type: 'PERCENT', value: 10, minSubtotalCents: 5000 }, 1200).cents).toBe(0);
  });

  it('repartit une remise au centime pres', () => {
    const parts = allocate(1000, [333, 333, 334]);
    expect(parts.reduce((a, b) => a + b, 0)).toBe(1000);
  });
});
