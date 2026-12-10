'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { get } from './api';
import { useToast } from './toast';

/** Texte d'un objet traduit {en,fr,es} ou d'une liste de traductions [{locale,name}] dans la langue demandée. */
export function pick(v: unknown, locale: string, key = 'name'): string {
  if (!v) return '';
  if (typeof v === 'string') return v;
  if (Array.isArray(v)) {
    const row = (v.find((x) => x?.locale === locale) || v.find((x) => x?.locale === 'fr') || v.find((x) => x?.locale === 'en') || v[0]) as Record<string, unknown> | undefined;
    return row ? String(row[key] ?? '') : '';
  }
  if (typeof v === 'object') {
    const o = v as Record<string, unknown>;
    const x = o[locale] || o.fr || o.en || Object.values(o).find(Boolean);
    return typeof x === 'string' ? x : x && typeof x === 'object' ? String((x as Record<string, unknown>)[key] ?? '') : '';
  }
  return String(v);
}

/** Dollars saisis → cents entiers (sans erreur d'arrondi). */
export const toCents = (v: string | number | null | undefined): number => Math.round(Number(String(v ?? '').replace(',', '.')) * 100) || 0;
export const fromCents = (c: number | null | undefined): string => (c === null || c === undefined ? '' : (c / 100).toFixed(2));

export interface Paged<T> { items: T[]; total: number; page: number; limit: number; pages: number }

/** Liste paginée avec recherche et filtres (annule les requêtes obsolètes). */
export function useAdminList<T>(path: string, params: Record<string, string | number | boolean | undefined> = {}, opts: { limit?: number; paged?: boolean } = {}) {
  const [data, setData] = useState<Paged<T> | null>(null);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const seq = useRef(0);
  const toast = useToast();
  const key = JSON.stringify(params);
  useEffect(() => { setPage(1); }, [key]);
  const load = useCallback(async () => {
    const id = ++seq.current;
    try {
      const res = await get<Paged<T> | T[]>(path, { ...params, ...(opts.paged === false ? {} : { page, limit: opts.limit || 20 }) });
      if (id !== seq.current) return;
      if (Array.isArray(res)) setData({ items: res, total: res.length, page: 1, limit: res.length, pages: 1 });
      else setData(res);
      setError('');
    } catch (e) { if (id === seq.current) { const m = e instanceof Error ? e.message : 'Error'; setError(m); toast.error(m); setData({ items: [], total: 0, page: 1, limit: 20, pages: 1 }); } }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, key, page, opts.limit, opts.paged]);
  useEffect(() => { void load(); }, [load]);
  return { data, error, page, setPage, reload: load, loading: !data };
}

/** Anti-rebond pour les champs de recherche. */
export function useDebounced<T>(value: T, ms = 350): T {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}
