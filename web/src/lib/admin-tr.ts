import type { Values } from '@/components/admin/form';

type Row = Record<string, unknown>;
type Tr = Record<string, unknown>;

/** Lignes avec `translations: [{locale, name, …}]` → champs à plusieurs langues { name: {fr, en, es} } pour le formulaire. */
export function fromTr<T extends Row>(row: T, keys: string[]): T {
  const list = (Array.isArray(row.translations) ? row.translations : []) as Tr[];
  const out: Row = { ...row };
  for (const k of keys) out[k] = Object.fromEntries(list.map((x) => [String(x.locale), String(x[k] ?? '')]));
  return out as T;
}

/** Inverse : champs à plusieurs langues → `translations`. Seules les langues où le premier champ est rempli sont envoyées. */
export function toTr(body: Values, keys: string[]): Values {
  const first = (body[keys[0]] || {}) as Record<string, string>;
  const locales = Object.keys(first).filter((l) => first[l]?.trim());
  const out: Values = { ...body };
  out.translations = locales.map((l) => ({ locale: l, ...Object.fromEntries(keys.map((k) => [k, ((body[k] || {}) as Record<string, string>)[l] ?? ''])) }));
  for (const k of keys) delete out[k];
  return out;
}

/** Nom d'une ligne traduite dans la langue courante (avec repli). */
export function trName(row: Row, locale: string, key = 'name'): string {
  const list = (Array.isArray(row.translations) ? row.translations : []) as Tr[];
  const pick = list.find((x) => x.locale === locale) || list.find((x) => x.locale === 'fr') || list[0];
  return String(pick?.[key] ?? '—');
}
