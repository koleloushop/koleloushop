export const FALLBACK_LOCALE = 'en';

export function normalizeLocale(value: unknown): string {
  const v = String(value ?? '').trim().toLowerCase().slice(0, 2);
  return /^[a-z]{2}$/.test(v) ? v : FALLBACK_LOCALE;
}

/**
 * Langue par defaut du contenu (produits, rayons, pages...) : celle que l'admin a choisie
 * dans Admin > Langues. Les textes sont saisis dans cette langue ; les autres en sont traduites.
 * Mise a jour par SettingsService au demarrage et a chaque changement de langue par defaut.
 */
let contentLocale = 'fr';
export const defaultContentLocale = () => contentLocale;
export function setDefaultContentLocale(code: string | null | undefined) {
  if (code && /^[a-z]{2}$/.test(code)) contentLocale = code;
}

/** Choisit la traduction demandee, sinon la langue par defaut de la boutique, sinon l'anglais, sinon la premiere. */
export function pickTranslation<T extends { locale: string }>(list: T[], locale: string): T | undefined {
  return list.find((t) => t.locale === locale)
    ?? list.find((t) => t.locale === contentLocale)
    ?? list.find((t) => t.locale === FALLBACK_LOCALE)
    ?? list[0];
}

/** Meme regle pour un champ JSON { "fr": ..., "en": ..., "es": ... } (les valeurs vides sont ignorees). */
export function localized<T = string>(value: unknown, locale: string): T | undefined {
  if (!value || typeof value !== 'object') return value as T | undefined;
  const map = value as Record<string, T>;
  const ok = (v: T | undefined) => v !== undefined && v !== null && (v as unknown) !== '';
  for (const l of [locale, contentLocale, FALLBACK_LOCALE]) if (ok(map[l])) return map[l];
  return Object.values(map).find(ok);
}

export function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90) || 'item';
}

export const foldText = (v: string) =>
  v.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

export function formatMoney(cents: number, locale = 'en', currency = 'USD'): string {
  const map: Record<string, string> = { en: 'en-US', es: 'es-US', fr: 'fr-FR' };
  return new Intl.NumberFormat(map[locale] ?? locale, { style: 'currency', currency }).format(cents / 100);
}

export function formatDate(date: Date, locale = 'en'): string {
  const map: Record<string, string> = { en: 'en-US', es: 'es-US', fr: 'fr-FR' };
  return new Intl.DateTimeFormat(map[locale] ?? locale, { dateStyle: 'medium', timeZone: 'America/New_York' }).format(date);
}
