import 'server-only';
import { cookies, headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { API_URL, FALLBACK_LOCALE, LOCALE_COOKIE, THEME_COOKIE } from './config';
import type { Bootstrap } from './types';

export class ServerApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

interface Opts { lang?: string; revalidate?: number | false; token?: string; cartToken?: string; query?: Record<string, string | number | boolean | undefined | null> }

/** Appel serveur → backend (rendu des pages publiques, SEO). */
export async function apiGet<T>(path: string, opts: Opts = {}): Promise<T> {
  const url = new URL(`${API_URL}/v1${path}`);
  if (opts.lang) url.searchParams.set('lang', opts.lang);
  for (const [k, v] of Object.entries(opts.query || {})) if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
  const res = await fetch(url, {
    headers: { Accept: 'application/json', ...(opts.lang ? { 'Accept-Language': opts.lang } : {}), ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : {}) },
    next: opts.revalidate === false ? undefined : { revalidate: opts.revalidate ?? 30 },
    cache: opts.revalidate === false ? 'no-store' : undefined,
  });
  if (!res.ok) throw new ServerApiError(res.status, `${res.status} ${path}`);
  return (await res.json()) as T;
}

/** Comme apiGet, mais renvoie null si la ressource n'existe pas (404). */
export async function apiTry<T>(path: string, opts: Opts = {}): Promise<T | null> {
  try {
    return await apiGet<T>(path, opts);
  } catch (e) {
    if (e instanceof ServerApiError && (e.status === 404 || e.status === 400)) return null;
    throw e;
  }
}

export async function getBootstrap(lang: string): Promise<Bootstrap> {
  return apiGet<Bootstrap>('/bootstrap', { lang, revalidate: 20 });
}

/** Langue validée : celle de l'URL si elle est active dans le backend, sinon 404. */
export async function resolveLocale(lang: string): Promise<{ lang: string; boot: Bootstrap }> {
  let boot: Bootstrap;
  try {
    boot = await getBootstrap(lang);
  } catch {
    // Le backend ne répond pas : page d'erreur propre plutôt que page blanche.
    throw new ServerApiError(503, 'Backend indisponible');
  }
  const active = boot.languages.filter((l) => l.isActive).map((l) => l.code);
  if (!active.includes(lang)) notFound();
  return { lang, boot };
}

export async function detectLocale(): Promise<string> {
  const jar = await cookies();
  const saved = jar.get(LOCALE_COOKIE)?.value;
  if (saved && /^[a-z]{2}$/.test(saved)) return saved;
  const accept = (await headers()).get('accept-language') || '';
  const m = accept.toLowerCase().match(/\b(fr|es|en)\b/);
  return m ? m[1] : FALLBACK_LOCALE;
}

export async function readTheme(): Promise<'light' | 'dark' | 'system'> {
  const v = (await cookies()).get(THEME_COOKIE)?.value;
  return v === 'dark' || v === 'system' ? v : 'light';
}
