/** Regles de prix, sans acces a la base : faciles a tester. Tous les montants sont en centimes. */
export interface PromoRule {
  id: string;
  name: unknown;
  type: 'PERCENT_OFF' | 'AMOUNT_OFF' | 'BUNDLE' | 'FREE_GIFT' | 'FREE_SHIPPING';
  value: number;
  buyQuantity: number | null;
  payQuantity: number | null;
  thresholdCents: number;
  productIds: string[];
  categoryIds: string[];
  giftVariantIds: string[];
  priority: number;
}

export interface Priceable {
  productId: string;
  categoryIds: string[];
  priceCents: number;
  compareAtCents?: number | null;
  clearancePct?: number;
}

export const matches = (p: PromoRule, item: Priceable) =>
  (!p.productIds.length && !p.categoryIds.length) ||
  p.productIds.includes(item.productId) ||
  p.categoryIds.some((c) => item.categoryIds.includes(c));

/** Meilleur prix unitaire : les remises ne se cumulent pas entre elles. */
export function unitPrice(item: Priceable, promos: PromoRule[]) {
  let unit = item.priceCents;
  let promotion: PromoRule | null = null;
  if (item.clearancePct) unit = Math.round((item.priceCents * (100 - item.clearancePct)) / 100);
  for (const p of promos) {
    if (!matches(p, item)) continue;
    let candidate: number | null = null;
    if (p.type === 'PERCENT_OFF') candidate = Math.round((item.priceCents * (100 - Math.min(p.value, 100))) / 100);
    if (p.type === 'AMOUNT_OFF') candidate = Math.max(0, item.priceCents - p.value);
    if (candidate !== null && candidate < unit) {
      unit = candidate;
      promotion = p;
    }
  }
  const original = Math.max(item.compareAtCents ?? 0, item.priceCents);
  const compareAt = original > unit ? original : null;
  return { unitCents: unit, compareAtCents: compareAt, percentOff: compareAt ? Math.round((1 - unit / compareAt) * 100) : 0, promotion };
}

export interface Line extends Priceable {
  key: string;
  quantity: number;
  unitCents: number;
}

/** Lots « 3 pour le prix de 2 » : les unites les moins cheres de chaque groupe sont offertes. */
export function bundleDiscounts(lines: Line[], promos: PromoRule[]) {
  const byLine = new Map<string, number>();
  const used = new Map<string, number>();
  for (const p of [...promos].filter((x) => x.type === 'BUNDLE').sort((a, b) => b.priority - a.priority)) {
    const buy = p.buyQuantity ?? 0;
    const pay = p.payQuantity ?? 0;
    if (buy < 2 || pay < 1 || pay >= buy) continue;
    const units = lines
      .filter((l) => matches(p, l))
      .flatMap((l) => Array.from({ length: Math.max(0, l.quantity - (used.get(l.key) ?? 0)) }, () => ({ key: l.key, price: l.unitCents })))
      .sort((a, b) => b.price - a.price);
    for (let start = 0; start + buy <= units.length; start += buy) {
      units.slice(start, start + buy).forEach((u, i) => {
        used.set(u.key, (used.get(u.key) ?? 0) + 1);
        if (i >= pay) byLine.set(u.key, (byLine.get(u.key) ?? 0) + u.price);
      });
    }
  }
  return byLine;
}

export interface CouponRule {
  type: 'PERCENT' | 'FIXED' | 'FREE_SHIPPING';
  value: number;
  minSubtotalCents: number;
}

export function couponDiscount(coupon: CouponRule | null, amount: number) {
  if (!coupon || amount < coupon.minSubtotalCents) return { cents: 0, freeShipping: false };
  if (coupon.type === 'PERCENT') return { cents: Math.round((amount * Math.min(coupon.value, 100)) / 100), freeShipping: false };
  if (coupon.type === 'FIXED') return { cents: Math.min(coupon.value, amount), freeShipping: false };
  return { cents: 0, freeShipping: true };
}

/** Repartit une remise globale sur les lignes sans perdre un centime (utile aux remboursements). */
export function allocate(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (!sum || total <= 0) return weights.map(() => 0);
  const raw = weights.map((w) => (total * w) / sum);
  const out = raw.map(Math.floor);
  let rest = total - out.reduce((a, b) => a + b, 0);
  const order = raw.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0]);
  for (const [, i] of order) {
    if (rest <= 0) break;
    out[i]++;
    rest--;
  }
  return out;
}
