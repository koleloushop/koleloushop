export const FALLBACK_LOCALE = 'en';

export function normalizeLocale(value: unknown): string {
  const v = String(value ?? '').trim().toLowerCase().slice(0, 2);
  return /^[a-z]{2}$/.test(v) ? v : FALLBACK_LOCALE;
}

/** Choisit la traduction demandee, sinon l'anglais, sinon la premiere disponible. */
export function pickTranslation<T extends { locale: string }>(list: T[], locale: string): T | undefined {
  return list.find((t) => t.locale === locale) ?? list.find((t) => t.locale === FALLBACK_LOCALE) ?? list[0];
}

/** Meme regle pour un champ JSON { "fr": ..., "en": ..., "es": ... }. */
export function localized<T = string>(value: unknown, locale: string): T | undefined {
  if (!value || typeof value !== 'object') return value as T | undefined;
  const map = value as Record<string, T>;
  return map[locale] ?? map[FALLBACK_LOCALE] ?? Object.values(map)[0];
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
