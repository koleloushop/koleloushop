/** Utilitaires d'affichage : argent (centimes), dates, URLs de fichiers. */

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

export function money(cents: number | null | undefined, currency = 'USD', locale = 'en'): string {
  const value = (cents ?? 0) / 100;
  const tag = locale === 'fr' ? 'fr-FR' : locale === 'es' ? 'es-US' : 'en-US';
  try {
    return new Intl.NumberFormat(tag, { style: 'currency', currency, currencyDisplay: 'narrowSymbol' }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
}

const tagOf = (locale: string) => (locale === 'fr' ? 'fr-FR' : locale === 'es' ? 'es-US' : 'en-US');

export function dateShort(value: string | Date | null | undefined, locale = 'en'): string {
  if (!value) return '';
  const d = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat(tagOf(locale), { day: 'numeric', month: 'short', year: 'numeric' }).format(d);
}

export function dateTime(value: string | Date | null | undefined, locale = 'en'): string {
  if (!value) return '';
  const d = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat(tagOf(locale), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(d);
}

export function relativeTime(value: string | Date | null | undefined, locale = 'en'): string {
  if (!value) return '';
  const d = typeof value === 'string' ? new Date(value) : value;
  const diff = (d.getTime() - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(tagOf(locale), { numeric: 'auto' });
  const abs = Math.abs(diff);
  if (abs < 60) return rtf.format(Math.round(diff), 'second');
  if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour');
  if (abs < 86400 * 30) return rtf.format(Math.round(diff / 86400), 'day');
  return dateShort(d, locale);
}

/**
 * Les fichiers du backend sont servis sous /files. On garde seulement le chemin :
 * le site les relaie (même origine), ce qui évite tout souci de CORS ou d'adresse locale.
 */
export function fileUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith('/files/')) return url;
  try {
    const u = new URL(url);
    if (u.pathname.startsWith('/files/')) return u.pathname + u.search;
  } catch {
    /* adresse relative ou invalide */
  }
  return url;
}

export function initials(first?: string | null, last?: string | null): string {
  return `${(first || '').trim().charAt(0)}${(last || '').trim().charAt(0)}`.toUpperCase() || '·';
}

export function slugify(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

export function debounce<T extends (...a: never[]) => void>(fn: T, ms: number) {
  let t: ReturnType<typeof setTimeout> | undefined;
  return (...a: Parameters<T>) => {
    if (t) clearTimeout(t);
    t = setTimeout(() => fn(...a), ms);
  };
}

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}
