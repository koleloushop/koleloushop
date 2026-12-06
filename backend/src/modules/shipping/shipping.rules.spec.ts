import { addBusinessDays } from '../../common/business-days';
import { addressProblems } from '../../common/us-address';
import { CARRIERS, ZONES } from '../../seed/reference';
import { clearanceFor } from '../inventory/clearance';
import { detectCarrier, quoteRates, taxFor, ZoneRule } from './shipping.rules';

const zones = ZONES.map((z) => ({ ...z, countries: ['US'], isActive: true, rates: z.rates.map((r, i) => ({ id: `${z.position}-${i}`, perKgCents: 0, minWeightGrams: null, maxWeightGrams: null, minSubtotalCents: null, maxSubtotalCents: null, freeOverCents: null, zipPrefixes: [], allowsFlammable: true, allowsLithium: true, isActive: true, position: i, ...r })) })) as unknown as ZoneRule[];
const parcel = { country: 'US', state: 'TX', zip: '77002', weightGrams: 800, subtotalCents: 3000, flammable: false, lithium: false, freeShipping: false };

describe('livraison et conformite', () => {
  it('calcule le tarif au poids puis offre la livraison au-dela du seuil', () => {
    expect(quoteRates(zones, parcel).options[0].priceCents).toBe(595 + 150);
    expect(quoteRates(zones, { ...parcel, subtotalCents: 8000 }).options[0].priceCents).toBe(0);
  });

  it('interdit la voie aerienne aux parfums', () => {
    const r = quoteRates(zones, { ...parcel, flammable: true });
    expect(r.options).toHaveLength(1);
    expect(r.blocked).toEqual(['flammable']);
  });

  it('utilise la zone Hawai', () => {
    expect(quoteRates(zones, { ...parcel, state: 'HI', zip: '96813' }).options).toHaveLength(1);
  });

  it('devine le transporteur', () => {
    const carriers = CARRIERS.map((c, position) => ({ ...c, position }));
    expect(detectCarrier(carriers, '9400 1118 9922 3857 4123 45')?.code).toBe('usps');
    expect(detectCarrier(carriers, '1Z999AA10123456784')?.code).toBe('ups');
    expect(detectCarrier(carriers, 'abc')).toBeNull();
  });

  it('calcule la taxe de vente', () => {
    expect(taxFor({ rateBps: 825, taxShipping: true }, 10000, 500)).toBe(866);
    expect(taxFor(null, 10000, 500)).toBe(0);
  });

  it('refuse un code ZIP qui ne correspond pas a l\'Etat', () => {
    expect(addressProblems({ state: 'TX', zip: '77002', phone: '(713) 555-0142' })).toEqual([]);
    expect(addressProblems({ state: 'NY', zip: '77002', phone: '7135550142' })).toHaveLength(1);
  });

  it('saute les week-ends et jours feries americains', () => {
    // vendredi 3 juillet 2026 (ferie) puis week-end
    expect(addBusinessDays(new Date('2026-07-02T15:00:00Z'), 1).toISOString().slice(0, 10)).toBe('2026-07-06');
  });

  it('brade les dates courtes mais jamais un produit perime', () => {
    const rules = [{ days: 90, pct: 40 }, { days: 45, pct: 50 }];
    const now = new Date('2026-01-01');
    expect(clearanceFor(new Date('2026-03-01'), rules, now)).toBe(40);
    expect(clearanceFor(new Date('2026-01-20'), rules, now)).toBe(50);
    expect(clearanceFor(new Date('2025-12-20'), rules, now)).toBe(0);
  });
});
