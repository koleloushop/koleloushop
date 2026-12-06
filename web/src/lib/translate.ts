import { DICT } from './dict';

const INDEX: Record<string, number> = { en: 0, fr: 1, es: 2 };

/** Texte du backend en priorité (modifiable dans l'administration), sinon dictionnaire local. */
export function translate(strings: Record<string, string>, locale: string, key: string, vars?: Record<string, string | number>): string {
  let text = strings[key];
  if (text === undefined) {
    const row = DICT[key];
    text = row ? row[INDEX[locale] ?? 0] || row[0] : key;
  }
  if (vars) for (const [k, v] of Object.entries(vars)) text = text.split(`{{${k}}}`).join(String(v));
  return text;
}

export type TFn = (key: string, vars?: Record<string, string | number>) => string;
export const makeT = (strings: Record<string, string>, locale: string): TFn => (key, vars) => translate(strings, locale, key, vars);
