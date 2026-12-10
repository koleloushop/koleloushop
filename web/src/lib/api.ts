'use client';
import { CART_STORAGE } from './config';

/**
 * Client API du navigateur.
 *  - jeton d'accès conservé en mémoire uniquement (jamais dans le stockage du navigateur) ;
 *  - rafraîchissement automatique via le cookie httpOnly du backend ;
 *  - jeton de panier anonyme conservé localement.
 */

export class ApiError extends Error {
  status: number;
  code: string;
  details: unknown;
  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

let accessToken: string | null = null;
let locale = 'en';
let refreshing: Promise<string | null> | null = null;
let onSessionLost: (() => void) | null = null;

export const setAccessToken = (t: string | null) => { accessToken = t; };
export const getAccessToken = () => accessToken;
export const setApiLocale = (l: string) => { locale = l; };
export const setSessionLostHandler = (fn: (() => void) | null) => { onSessionLost = fn; };

export function getCartToken(): string | null {
  try { return localStorage.getItem(CART_STORAGE); } catch { return null; }
}
export function setCartToken(t: string | null) {
  try { if (t) localStorage.setItem(CART_STORAGE, t); else localStorage.removeItem(CART_STORAGE); } catch { /* stockage indisponible */ }
}

function messageOf(body: unknown, fallback: string): { code: string; message: string; details?: unknown } {
  if (body && typeof body === 'object') {
    const b = body as { code?: string; message?: unknown };
    const m = Array.isArray(b.message) ? b.message.join(' · ') : typeof b.message === 'string' ? b.message : fallback;
    return { code: b.code || 'ERROR', message: m, details: b };
  }
  return { code: 'ERROR', message: fallback };
}

/** true si le dernier échec de renouvellement venait du réseau / du serveur (et non d'une vraie session expirée). */
export let lastRefreshTransient = false;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Renouvelle le jeton d'accès avec le cookie de session.
 * Un 401 = session vraiment expirée. Tout le reste (serveur qui se réveille chez Render, coupure réseau, 5xx, 429)
 * est réessayé plusieurs fois : on ne déconnecte JAMAIS quelqu'un pour un simple raté passager.
 */
export async function refreshSession(): Promise<string | null> {
  if (refreshing) return refreshing;
  refreshing = (async () => {
    const waits = [0, 800, 1800, 3500, 7000, 12000, 15000];
    for (let i = 0; i < waits.length; i++) {
      if (waits[i]) await sleep(waits[i]);
      try {
        const res = await fetch('/v1/auth/refresh', { method: 'POST', credentials: 'include', cache: 'no-store', headers: { 'X-Requested-With': 'kolelou-web', Accept: 'application/json' } });
        if (res.ok) {
          const data = (await res.json()) as { accessToken?: string };
          accessToken = data.accessToken || null;
          lastRefreshTransient = false;
          return accessToken;
        }
        if (res.status === 401 || res.status === 403) { accessToken = null; lastRefreshTransient = false; return null; }
      } catch { /* réseau coupé : on réessaie */ }
    }
    lastRefreshTransient = true;
    return null;
  })().finally(() => { setTimeout(() => { refreshing = null; }, 0); });
  return refreshing;
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined | null>;
  headers?: Record<string, string>;
  /** false : n'envoie pas le jeton (routes publiques) */
  auth?: boolean;
  signal?: AbortSignal;
  form?: FormData;
  raw?: boolean;
}

function buildUrl(path: string, query?: RequestOptions['query']): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(query || {})) if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
  const s = qs.toString();
  return `/v1${path}${s ? `?${s}` : ''}`;
}

async function once(path: string, o: RequestOptions, token: string | null): Promise<Response> {
  const headers: Record<string, string> = { Accept: 'application/json', 'Accept-Language': locale, 'X-Requested-With': 'kolelou-web', ...(o.headers || {}) };
  if (o.body !== undefined && !o.form) headers['Content-Type'] = 'application/json';
  if (token && o.auth !== false) headers.Authorization = `Bearer ${token}`;
  const cart = getCartToken();
  if (cart && !headers['x-cart-token']) headers['x-cart-token'] = cart;
  return fetch(buildUrl(path, o.query), {
    method: o.method || (o.body !== undefined || o.form ? 'POST' : 'GET'),
    headers,
    body: o.form ? o.form : o.body !== undefined ? JSON.stringify(o.body) : undefined,
    credentials: 'include',
    signal: o.signal,
  });
}

export async function api<T = unknown>(path: string, o: RequestOptions = {}): Promise<T> {
  let res = await once(path, o, accessToken);
  if (res.status === 401 && o.auth !== false) {
    const fresh = await refreshSession();
    if (fresh) res = await once(path, o, fresh);
    else if (onSessionLost && accessToken === null && !lastRefreshTransient) onSessionLost();
  }
  if (o.raw) return res as unknown as T;
  const text = await res.text();
  let data: unknown = null;
  if (text) { try { data = JSON.parse(text); } catch { data = text; } }
  if (!res.ok) {
    const { code, message, details } = messageOf(data, `HTTP ${res.status}`);
    throw new ApiError(res.status, code, message, details);
  }
  return data as T;
}

/** Télécharge un fichier protégé (facture, CSV…) avec le jeton courant. */
export async function download(path: string, filename: string, query?: RequestOptions['query']): Promise<void> {
  const res = await api<Response>(path, { query, raw: true });
  if (!res.ok) throw new ApiError(res.status, 'DOWNLOAD', `HTTP ${res.status}`);
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export const get = <T,>(path: string, query?: RequestOptions['query'], o: RequestOptions = {}) => api<T>(path, { ...o, query, method: 'GET' });
export const post = <T,>(path: string, body?: unknown, o: RequestOptions = {}) => api<T>(path, { ...o, body: body ?? {}, method: 'POST' });
export const put = <T,>(path: string, body?: unknown, o: RequestOptions = {}) => api<T>(path, { ...o, body: body ?? {}, method: 'PUT' });
export const patch = <T,>(path: string, body?: unknown, o: RequestOptions = {}) => api<T>(path, { ...o, body: body ?? {}, method: 'PATCH' });
export const del = <T,>(path: string, o: RequestOptions = {}) => api<T>(path, { ...o, method: 'DELETE' });

export function errorText(e: unknown, fallback = 'Error'): string {
  if (e instanceof ApiError) return e.message;
  if (e instanceof Error) return e.message;
  return fallback;
}
