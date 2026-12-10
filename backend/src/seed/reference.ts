import { RateType } from '@prisma/client';

export const THEME = {
  light: { bg: '#FFFFFF', surface: '#F7F7F9', text: '#282C34', textMuted: '#5A6270', border: '#E8E9ED', primary: '#531B24', onPrimary: '#FFFFFF', accent: '#531B24', tint: '#F8ECEE', gold: '#8A6420' },
  dark: { bg: '#121014', surface: '#1C181E', text: '#F4F1F3', textMuted: '#B7B0B8', border: '#2E2830', primary: '#8E3141', onPrimary: '#FFFFFF', accent: '#E8919F', tint: '#2A1A1F', gold: '#D9B36C' },
  font: 'Plus Jakarta Sans',
  radius: 16,
};

export const CARRIERS = [
  { code: 'usps', name: 'USPS', trackingUrl: 'https://tools.usps.com/go/TrackConfirmAction?tLabels={number}', numberPattern: '^(9[1-5]\\d{18,20}|[A-Z]{2}\\d{9}US)$' },
  { code: 'ups', name: 'UPS', trackingUrl: 'https://www.ups.com/track?tracknum={number}', numberPattern: '^1Z[0-9A-Z]{16}$' },
  { code: 'fedex', name: 'FedEx', trackingUrl: 'https://www.fedex.com/fedextrack/?trknbr={number}', numberPattern: '^(\\d{12}|\\d{15})$' },
  { code: 'dhl', name: 'DHL', trackingUrl: 'https://www.dhl.com/us-en/home/tracking.html?tracking-id={number}', numberPattern: '^(\\d{10}|JD\\d{18})$' },
  { code: 'ontrac', name: 'OnTrac', trackingUrl: 'https://www.ontrac.com/tracking/?number={number}', numberPattern: '^[CD]\\d{14}$' },
];

const n = (fr: string, en: string, es: string) => ({ fr, en, es });

export const ZONES = [
  { name: 'États-Unis', states: [] as string[], position: 1, rates: [
    { name: n('Standard (voie terrestre)', 'Standard Ground', 'Estándar terrestre'), type: RateType.WEIGHT, priceCents: 595, perKgCents: 150, freeOverCents: 7500, minDays: 3, maxDays: 6 },
    { name: n('Rapide (Priority)', 'Priority', 'Prioritario'), type: RateType.FLAT, priceCents: 1195, minDays: 1, maxDays: 3, allowsFlammable: false, allowsLithium: false },
    { name: n('Retrait sur place', 'Local pickup', 'Recoger en tienda'), type: RateType.PICKUP, priceCents: 0, minDays: 1, maxDays: 2, isActive: false },
    { name: n('Livraison locale', 'Local delivery', 'Entrega local'), type: RateType.LOCAL, priceCents: 700, minDays: 1, maxDays: 2, isActive: false },
  ] },
  { name: 'Alaska, Hawaï et territoires', states: ['AK', 'HI', 'PR', 'GU', 'VI', 'AS', 'MP'], position: 0, rates: [
    { name: n('USPS Priority', 'USPS Priority', 'USPS Priority'), type: RateType.WEIGHT, priceCents: 1495, perKgCents: 350, minDays: 3, maxDays: 8, allowsFlammable: false, allowsLithium: false },
  ] },
];

/** Taux d'Etat indicatifs, tous inactifs : a verifier avant activation (taux locaux et seuils). */
export const TAXES = [
  { state: 'TX', rateBps: 825, taxShipping: true, thresholdCents: 50_000_000 },
  { state: 'CA', rateBps: 725, taxShipping: false, thresholdCents: 50_000_000 },
  { state: 'NY', rateBps: 400, taxShipping: true, thresholdCents: 50_000_000 },
  { state: 'FL', rateBps: 600, taxShipping: false, thresholdCents: 10_000_000 },
  { state: 'GA', rateBps: 400, taxShipping: true, thresholdCents: 10_000_000 },
  { state: 'IL', rateBps: 625, taxShipping: false, thresholdCents: 10_000_000 },
];

type Field = { key: string; label: object; type?: string; unit?: string; options?: string[]; requiredToPublish?: boolean; filterable?: boolean; translatable?: boolean };
export const ATTRIBUTE_SETS: { key: string; name: object; fields: Field[] }[] = [
  { key: 'cosmetic', name: n('Cosmétique', 'Cosmetics', 'Cosméticos'), fields: [
    { key: 'ingredients', label: n('Ingrédients', 'Ingredients', 'Ingredientes'), type: 'textarea', translatable: true },
    { key: 'usage', label: n('Mode d\'emploi', 'How to use', 'Modo de empleo'), type: 'textarea', translatable: true },
    { key: 'warnings', label: n('Avertissements', 'Warnings', 'Advertencias'), type: 'textarea', translatable: true },
    { key: 'skinType', label: n('Type de peau', 'Skin type', 'Tipo de piel'), type: 'select', options: ['all', 'dry', 'oily', 'sensitive'], filterable: true },
    { key: 'lot', label: n('Numéro de lot', 'Batch number', 'Número de lote') },
    { key: 'expiry', label: n('Date limite', 'Expiry date', 'Fecha de caducidad'), type: 'date' },
  ] },
  { key: 'appliance', name: n('Électroménager', 'Appliance', 'Electrodoméstico'), fields: [
    { key: 'power', label: n('Puissance', 'Power', 'Potencia'), type: 'number', unit: 'W', filterable: true },
    { key: 'voltage', label: n('Tension', 'Voltage', 'Voltaje'), type: 'select', options: ['110-120 V', '100-240 V'], requiredToPublish: true, filterable: true },
    { key: 'warranty', label: n('Garantie', 'Warranty', 'Garantía'), translatable: true },
    { key: 'certification', label: n('Certification', 'Certification', 'Certificación'), type: 'select', options: ['UL', 'ETL', 'CSA', 'FCC'], requiredToPublish: true },
    { key: 'serial', label: n('Numéro de série', 'Serial number', 'Número de serie') },
  ] },
  { key: 'kitchen', name: n('Ustensile de cuisine', 'Cookware', 'Utensilio de cocina'), fields: [
    { key: 'material', label: n('Matière', 'Material', 'Material'), type: 'select', options: ['stainless', 'aluminum', 'cast-iron', 'ceramic', 'wood', 'silicone', 'glass'], filterable: true },
    { key: 'induction', label: n('Compatible induction', 'Induction compatible', 'Apto para inducción'), type: 'boolean', filterable: true },
    { key: 'washing', label: n('Lavage', 'Care', 'Lavado'), translatable: true },
  ] },
];

export const FRAMES = [
  { key: 'burgundy-line', name: n('Filet bordeaux', 'Burgundy line', 'Filete burdeos'), style: 'line', config: { color: '#531B24' } },
  { key: 'passepartout', name: n('Passe-partout', 'Matted', 'Paspartú'), style: 'passepartout', config: { color: '#531B24', paper: '#FFFFFF' } },
  { key: 'arch', name: n('Arche', 'Arch', 'Arco'), style: 'arch', config: { color: '#531B24', paper: '#F8ECEE' } },
  { key: 'polaroid', name: n('Polaroïd', 'Polaroid', 'Polaroid'), style: 'polaroid', config: { color: '#531B24', paper: '#FFFFFF' } },
  { key: 'showcase', name: n('Présentoir', 'Showcase', 'Expositor'), style: 'showcase', config: { color: '#531B24', accent: '#C9A45C' } },
  { key: 'holiday', name: n('Fêtes', 'Holiday', 'Fiestas'), style: 'holiday', config: { color: '#531B24', accent: '#D9B36C' } },
];
