'use client';
import { useEffect, useRef, useState } from 'react';
import { useBootstrapClient } from './BootstrapContext';
import { useI18n } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';

/* Bibliothèques officielles de Google et d'Apple : chargées seulement sur les pages de connexion. */
type GoogleId = {
  initialize: (o: Record<string, unknown>) => void;
  renderButton: (el: HTMLElement, o: Record<string, unknown>) => void;
  prompt: () => void;
  cancel: () => void;
};
type AppleAuth = { init: (o: Record<string, unknown>) => void };
declare global {
  interface Window { google?: { accounts: { id: GoogleId } }; AppleID?: { auth: AppleAuth } }
}

const loaded = new Map<string, Promise<void>>();
function loadScript(src: string): Promise<void> {
  let p = loaded.get(src);
  if (!p) {
    p = new Promise<void>((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src; s.async = true; s.defer = true;
      s.onload = () => resolve();
      s.onerror = () => { loaded.delete(src); s.remove(); reject(new Error(src)); };
      document.head.appendChild(s);
    });
    loaded.set(src, p);
  }
  return p;
}

export type SocialProvider = 'google' | 'apple';
export interface SocialNames { firstName?: string; lastName?: string }

/** Identifiants publics Google / Apple renvoyés par le backend (vides = boutons masqués). */
export function useSocialConfig() {
  const auth = useBootstrapClient().auth;
  return { google: auth?.google || null, apple: auth?.apple || null };
}

/**
 * Boutons officiels « Continuer avec Google » et « Continuer avec Apple ».
 * Google affiche aussi sa fenêtre « One Tap » en haut de l'écran (option `oneTap`).
 * Le jeton reçu est vérifié par le backend, qui crée le compte ou relie celui qui a le même e-mail.
 */
export function SocialButtons({ onToken, onError, oneTap = false, lastUsed, lastLabel }: {
  onToken: (provider: SocialProvider, idToken: string, names?: SocialNames) => void;
  onError?: (provider: SocialProvider) => void;
  oneTap?: boolean;
  lastUsed?: string | null;
  lastLabel?: string;
}) {
  const cfg = useSocialConfig();
  const { locale } = useI18n();
  const { resolved } = useTheme();
  const gRef = useRef<HTMLDivElement>(null);
  const handlers = useRef({ onToken, onError });
  handlers.current = { onToken, onError };
  const [gState, setG] = useState<'wait' | 'ok' | 'off'>('wait');
  const [aState, setA] = useState<'wait' | 'ok' | 'off'>('wait');

  // ── Google ──
  useEffect(() => {
    if (!cfg.google) return;
    let alive = true;
    loadScript('https://accounts.google.com/gsi/client').then(() => {
      const id = window.google?.accounts.id;
      const el = gRef.current;
      if (!alive || !id || !el) return;
      id.initialize({
        client_id: cfg.google, ux_mode: 'popup', auto_select: false, cancel_on_tap_outside: true,
        use_fedcm_for_prompt: true, itp_support: true, context: 'signin',
        callback: (r: { credential?: string }) => { if (r.credential) handlers.current.onToken('google', r.credential); },
      });
      el.innerHTML = '';
      id.renderButton(el, {
        type: 'standard', theme: resolved === 'dark' ? 'filled_black' : 'outline', size: 'large', shape: 'pill',
        text: 'continue_with', logo_alignment: 'center', locale, width: Math.round(Math.min(400, Math.max(200, el.clientWidth))),
      });
      setG('ok');
      if (oneTap) id.prompt();
    }).catch(() => alive && setG('off'));
    return () => { alive = false; try { window.google?.accounts.id.cancel(); } catch { /* déjà fermé */ } };
  }, [cfg.google, locale, resolved, oneTap]);

  // ── Apple ──
  useEffect(() => {
    if (!cfg.apple) return;
    let alive = true;
    const lang = ({ fr: 'fr_FR', es: 'es_ES' } as Record<string, string>)[locale] ?? 'en_US';
    const ok = (e: Event) => {
      const d = (e as CustomEvent<{ authorization?: { id_token?: string }; user?: { name?: SocialNames } }>).detail;
      if (d?.authorization?.id_token) handlers.current.onToken('apple', d.authorization.id_token, d.user?.name);
    };
    const ko = (e: Event) => {
      const err = (e as CustomEvent<{ error?: string }>).detail?.error;
      if (err !== 'popup_closed_by_user' && err !== 'user_cancelled_authorize') handlers.current.onError?.('apple');
    };
    document.addEventListener('AppleIDSignInOnSuccess', ok);
    document.addEventListener('AppleIDSignInOnFailure', ko);
    loadScript(`https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/${lang}/appleid.auth.js`).then(() => {
      if (!alive || !window.AppleID) return;
      // L'adresse de retour doit être déclarée telle quelle chez Apple (Services ID > Return URLs).
      window.AppleID.auth.init({ clientId: cfg.apple, scope: 'name email', redirectURI: `${window.location.origin}/login`, usePopup: true });
      setA('ok');
    }).catch(() => alive && setA('off'));
    return () => {
      alive = false;
      document.removeEventListener('AppleIDSignInOnSuccess', ok);
      document.removeEventListener('AppleIDSignInOnFailure', ko);
    };
  }, [cfg.apple, locale]);

  const showG = !!cfg.google && gState !== 'off';
  const showA = !!cfg.apple && aState !== 'off';
  if (!showG && !showA) return null;
  const badge = (p: SocialProvider) => lastUsed === p && lastLabel ? <span className="auth-last">{lastLabel}</span> : null;
  return (
    <div className="auth-social">
      {showG && (
        <div className={`auth-provider ${gState === 'wait' ? 'is-loading' : ''}`}>
          <div ref={gRef} className="auth-google" />
          {badge('google')}
        </div>
      )}
      {showA && (
        <div className={`auth-provider ${aState === 'wait' ? 'is-loading' : ''}`}>
          {/* Bouton rendu par Apple lui-même (logo et libellé officiels). */}
          <div id="appleid-signin" className="auth-apple" data-color={resolved === 'dark' ? 'white' : 'black'} data-border="false"
            data-type="continue" data-mode="center-align" data-border-radius="50" data-height="44" data-width="100%" />
          {badge('apple')}
        </div>
      )}
    </div>
  );
}
