'use client';
import { post } from './api';
import type { Language } from './types';

/**
 * Langue de saisie du contenu : la langue par défaut choisie dans Admin › Langues (le français au départ).
 * Les autres langues actives sont traduites automatiquement à l'enregistrement.
 */
export function contentLocales(languages: Pick<Language, 'code' | 'isDefault' | 'isActive'>[]) {
  const active = languages.filter((l) => l.isActive !== false);
  const main = (active.find((l) => l.isDefault) ?? active.find((l) => l.code === 'fr') ?? active[0])?.code ?? 'fr';
  return { main, others: active.map((l) => l.code).filter((c) => c !== main) };
}

export type I18nMap = Record<string, string>;
const filled = (s: unknown) => typeof s === 'string' && s.trim() !== '';

/**
 * Traduit des textes d'une langue vers d'autres en une seule requête.
 * Renvoie null si l'assistant n'est pas disponible (clé IA absente, droits...) :
 * la boutique affiche alors le texte de la langue par défaut.
 */
export async function translateTexts(from: string, to: string[], texts: Record<string, string>): Promise<Record<string, Record<string, string>> | null> {
  const src = Object.fromEntries(Object.entries(texts).filter(([, v]) => filled(v)));
  if (!to.length || !Object.keys(src).length) return {};
  try {
    return await post<Record<string, Record<string, string>>>('/admin/ai/translate', { from, to, texts: src });
  } catch {
    return null;
  }
}

/**
 * Langues à (re)traduire pour un champ : celles qui sont vides, ou dont le texte n'a pas été retouché
 * à la main alors que le texte principal a changé depuis l'ouverture du formulaire.
 */
export function staleLocales(value: I18nMap | undefined, initial: I18nMap | undefined, main: string, others: string[]): string[] {
  const v = value || {};
  const i = initial || {};
  if (!filled(v[main])) return [];
  const mainChanged = (v[main] ?? '') !== (i[main] ?? '');
  return others.filter((l) => !filled(v[l]) || (mainChanged && (v[l] ?? '') === (i[l] ?? '')));
}

/**
 * Complète plusieurs champs multilingues { fr, en, es } d'un coup.
 * `entries` : clé → { valeur actuelle, valeur à l'ouverture }. Renvoie les nouvelles valeurs (inchangées si l'IA ne répond pas).
 */
export async function autoTranslate(entries: Record<string, { value: I18nMap; initial?: I18nMap }>, main: string, others: string[]): Promise<Record<string, I18nMap>> {
  const out: Record<string, I18nMap> = Object.fromEntries(Object.entries(entries).map(([k, e]) => [k, { ...(e.value || {}) }]));
  // Regroupe par langue cible pour n'envoyer qu'une requête.
  const needs = Object.entries(entries).map(([k, e]) => [k, staleLocales(e.value, e.initial, main, others)] as const).filter(([, l]) => l.length);
  if (!needs.length) return out;
  const targets = [...new Set(needs.flatMap(([, l]) => l))];
  const texts = Object.fromEntries(needs.map(([k]) => [k, entries[k].value[main]]));
  const res = await translateTexts(main, targets, texts);
  if (!res) return out;
  for (const [k, locs] of needs) for (const l of locs) {
    const tr = res[l]?.[k];
    if (filled(tr)) out[k][l] = String(tr);
  }
  return out;
}

/**
 * Même principe pour un contenu rangé par langue : { fr: { title, body }, en: {...} }.
 * Une langue est (re)traduite si elle est vide, ou si elle n'a pas été retouchée alors que le français a changé.
 */
export async function translateRecords<T extends Record<string, unknown>>(
  recs: Record<string, T>, initial: Record<string, T> | undefined, keys: string[], main: string, others: string[], blank: (locale: string) => T,
): Promise<Record<string, T>> {
  const src = recs[main];
  if (!src || !keys.some((k) => filled(src[k]))) return recs;
  const same = (a?: T, b?: T) => keys.every((k) => String(a?.[k] ?? '') === String(b?.[k] ?? ''));
  const empty = (r?: T) => !keys.some((k) => filled(r?.[k]));
  const mainChanged = !same(src, initial?.[main]);
  const targets = others.filter((l) => empty(recs[l]) || (mainChanged && same(recs[l], initial?.[l])));
  if (!targets.length) return recs;
  const res = await translateTexts(main, targets, Object.fromEntries(keys.map((k) => [k, String(src[k] ?? '')])));
  if (!res) return recs;
  const out = { ...recs };
  for (const l of targets) {
    const o = res[l]; if (!o) continue;
    const prev = out[l] || blank(l);
    out[l] = { ...prev, ...Object.fromEntries(keys.filter((k) => filled(o[k])).map((k) => [k, o[k]])) };
  }
  return out;
}
