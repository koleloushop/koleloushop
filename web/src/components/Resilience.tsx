'use client';
import { useEffect } from 'react';

const KEY = 'kls-chunk-reload';

/**
 * Erreur typique d'une version périmée du site dans le navigateur : déploiement en cours,
 * fichiers remplacés, réseau mobile coupé… (les navigateurs et Turbopack/webpack n'emploient pas les mêmes messages).
 */
const STALE_BUILD = new RegExp([
  'ChunkLoadError', 'Loading (?:CSS )?chunk [\\w-]+ failed', 'Failed to load chunk', 'Failed to fetch dynamically imported module',
  'error loading dynamically imported module', 'Importing a module script failed', 'Failed to fetch RSC payload', "reading 'call'", "Cannot find module '\\./",
].join('|'), 'i');

const messageOf = (e: unknown) => String((e as { message?: string } | null)?.message ?? e ?? '');
export const isChunkError = (e: unknown) => STALE_BUILD.test(messageOf(e));

/** Recharge la page une seule fois (garde-fou de 30 s contre les boucles). */
export function reloadOnce(): boolean {
  try {
    if (Date.now() - Number(sessionStorage.getItem(KEY) ?? 0) < 30_000) return false;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch { /* stockage indisponible : on recharge quand même */ }
  window.location.reload();
  return true;
}

/** Filet de sécurité : un fichier du site ne se charge pas (version périmée) → un seul rechargement automatique, sans perdre l'utilisateur sur une page « morte ». */
export function Resilience() {
  useEffect(() => {
    const onError = (ev: ErrorEvent) => { if (isChunkError(ev.error ?? ev.message)) reloadOnce(); };
    const onRejection = (ev: PromiseRejectionEvent) => { if (isChunkError(ev.reason)) reloadOnce(); };
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    return () => { window.removeEventListener('error', onError); window.removeEventListener('unhandledrejection', onRejection); };
  }, []);
  return null;
}
