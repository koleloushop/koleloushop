export interface RateRule {
  id: string;
  name: unknown;
  type: 'FLAT' | 'WEIGHT' | 'SUBTOTAL' | 'PICKUP' | 'LOCAL';
  priceCents: number;
  perKgCents: number;
  minWeightGrams: number | null;
  maxWeightGrams: number | null;
  minSubtotalCents: number | null;
  maxSubtotalCents: number | null;
  freeOverCents: number | null;
  minDays: number;
  maxDays: number;
  zipPrefixes: string[];
  allowsFlammable: boolean;
  allowsLithium: boolean;
  isActive: boolean;
  position: number;
}
export interface ZoneRule {
  countries: string[];
  states: string[];
  position: number;
  isActive: boolean;
  rates: RateRule[];
}
export interface Parcel {
  country: string;
  state: string;
  zip: string;
  weightGrams: number;
  subtotalCents: number;
  flammable: boolean;
  lithium: boolean;
  freeShipping: boolean;
}

export const findZone = <Z extends ZoneRule>(zones: Z[], country: string, state: string) =>
  [...zones].filter((z) => z.isActive && z.countries.includes(country)).sort((a, b) => (b.states.length ? 1 : 0) - (a.states.length ? 1 : 0) || a.position - b.position)
    .find((z) => !z.states.length || z.states.includes(state));

/** Modes de livraison possibles pour un colis, avec la raison de ceux qui sont bloques. */
export function quoteRates(zones: ZoneRule[], p: Parcel) {
  const zone = findZone(zones, p.country, p.state);
  const options: { rate: RateRule; priceCents: number }[] = [];
  const blocked: ('flammable' | 'lithium')[] = [];
  for (const r of zone ? [...zone.rates].sort((a, b) => a.position - b.position) : []) {
    if (!r.isActive) continue;
    if (r.zipPrefixes.length && !r.zipPrefixes.some((x) => p.zip.startsWith(x))) continue;
    if (r.minWeightGrams !== null && p.weightGrams < r.minWeightGrams) continue;
    if (r.maxWeightGrams !== null && p.weightGrams > r.maxWeightGrams) continue;
    if (r.minSubtotalCents !== null && p.subtotalCents < r.minSubtotalCents) continue;
    if (r.maxSubtotalCents !== null && p.subtotalCents > r.maxSubtotalCents) continue;
    if (p.flammable && !r.allowsFlammable) { blocked.push('flammable'); continue; }
    if (p.lithium && !r.allowsLithium) { blocked.push('lithium'); continue; }
    let price = r.priceCents;
    if (r.type === 'WEIGHT') price += Math.ceil(p.weightGrams / 1000) * r.perKgCents;
    if ((r.freeOverCents !== null && p.subtotalCents >= r.freeOverCents) || (p.freeShipping && r.type !== 'LOCAL')) price = 0;
    options.push({ rate: r, priceCents: price });
  }
  return { options, blocked: [...new Set(blocked)] };
}

export function taxFor(rate: { rateBps: number; taxShipping: boolean } | null, goodsCents: number, shippingCents: number) {
  if (!rate) return 0;
  const base = Math.max(0, goodsCents) + (rate.taxShipping ? shippingCents : 0);
  return Math.round((base * rate.rateBps) / 10_000);
}

export const trackingLink = (template: string, number: string) => template.replace('{number}', encodeURIComponent(number));
export const cleanTracking = (v: string) => v.replace(/[\s-]/g, '').toUpperCase();

export function detectCarrier<C extends { numberPattern: string | null; position: number }>(carriers: C[], number: string): C | null {
  const n = cleanTracking(number);
  return [...carriers].sort((a, b) => a.position - b.position).find((c) => {
    if (!c.numberPattern) return false;
    try { return new RegExp(c.numberPattern).test(n); } catch { return false; }
  }) ?? null;
}
