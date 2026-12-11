import type { ProductCard } from './types';

const KEY = 'kls_viewed';
const MAX = 12;
const FIELDS: (keyof ProductCard)[] = ['id', 'name', 'slug', 'shortDescription', 'brand', 'priceCents', 'compareAtCents', 'percentOff', 'isNew', 'isFeatured', 'inStock', 'variantCount', 'defaultVariantId', 'image', 'rating', 'prop65'];

/** Produits vus récemment : conservés sur l'appareil (aucune donnée envoyée au serveur). */
export function recordViewed(p: ProductCard) {
  try {
    const card = Object.fromEntries(FIELDS.map((k) => [k, p[k] ?? null])) as unknown as ProductCard;
    const list = getViewed().filter((x) => x.id !== p.id);
    localStorage.setItem(KEY, JSON.stringify([card, ...list].slice(0, MAX)));
  } catch { /* stockage indisponible : sans importance */ }
}

export function getViewed(): ProductCard[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? v.filter((x) => x && typeof x.id === 'string' && x.slug) : [];
  } catch { return []; }
}

export const clearViewed = () => { try { localStorage.removeItem(KEY); } catch { /* ignore */ } };
