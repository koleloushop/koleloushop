'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, get, post, refreshSession, lastRefreshTransient, setAccessToken, setSessionLostHandler, getCartToken, setCartToken } from './api';
import type { User } from './types';
import { saveLastLogin, type LoginMethod } from './last-login';

interface LoginResult { ok: boolean; twoFactorRequired?: boolean; user?: User | null }
interface Session {
  user: User | null;
  ready: boolean;
  login: (email: string, password: string, twoFactorCode?: string) => Promise<LoginResult>;
  /** Connexion à partir d'une réponse du backend (vérification e-mail, lien magique, invitation…). */
  adopt: (data: { accessToken: string; user?: User }, method?: LoginMethod) => Promise<User | null>;
  logout: () => Promise<void>;
  reload: () => Promise<User | null>;
  can: (permission: string) => boolean;
  setUser: (u: User | null) => void;
}

const Ctx = createContext<Session | null>(null);

/** Témoin lisible par le site (le cookie de session du backend est, lui, invisible) : évite un appel inutile quand personne n'est connecté. */
const hasMarker = () => typeof document !== 'undefined' && document.cookie.includes('kls_auth=1');
const setMarker = (on: boolean) => { document.cookie = `kls_auth=${on ? '1' : ''}; path=/; max-age=${on ? 2592000 : 0}; samesite=lax`; };

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  const load = useCallback(async (): Promise<User | null> => {
    try {
      const me = await get<User>('/me');
      setUser(me);
      return me;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  const mergeCart = useCallback(async () => {
    const token = getCartToken();
    if (!token) return;
    try { await post('/cart/merge', { token }); } catch { /* panier vide ou expiré */ }
    setCartToken(null);
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      // sur /admin et /account on tente toujours le renouvellement, même si le témoin a disparu (cookie effacé, autre sous-domaine…)
      const t = hasMarker() || /^\/[a-z]{2}\/(admin|account)(\/|$)/.test(window.location.pathname) ? await refreshSession() : null;
      if (alive && t) { setMarker(true); await load(); }
      // le témoin n'est effacé que si la session est vraiment expirée (pas sur un raté réseau / serveur qui se réveille)
      else if (!t && !lastRefreshTransient) setMarker(false);
      if (alive) setReady(true);
    })();
    setSessionLostHandler(() => setUser(null));
    return () => { alive = false; setSessionLostHandler(null); };
  }, [load]);

  const adopt = useCallback(async (data: { accessToken: string; user?: User }, method?: LoginMethod) => {
    setAccessToken(data.accessToken);
    setMarker(true);
    await mergeCart();
    const me = await load();
    // la page de connexion proposera « Continuer en tant que … » avec la même méthode
    if (me) saveLastLogin(me, method);
    window.dispatchEvent(new Event('kls:session'));
    return me;
  }, [load, mergeCart]);

  const login = useCallback(async (email: string, password: string, twoFactorCode?: string): Promise<LoginResult> => {
    const res = await post<{ accessToken?: string; twoFactorRequired?: boolean; user?: User }>('/auth/login', { email, password, ...(twoFactorCode ? { twoFactorCode } : {}) }, { auth: false });
    if (res.twoFactorRequired) return { ok: false, twoFactorRequired: true };
    if (res.accessToken) { const me = await adopt({ accessToken: res.accessToken, user: res.user }, 'password'); return { ok: true, user: me }; }
    return { ok: false };
  }, [adopt]);

  const logout = useCallback(async () => {
    try { await post('/auth/logout'); } catch { /* déjà déconnecté */ }
    setAccessToken(null);
    setMarker(false);
    setUser(null);
    window.dispatchEvent(new Event('kls:session'));
  }, []);

  const can = useCallback((p: string) => {
    const list = user?.permissions || [];
    return list.includes('*') || list.includes(p);
  }, [user]);

  const value = useMemo(() => ({ user, ready, login, adopt, logout, reload: load, can, setUser }), [user, ready, login, adopt, logout, load, can]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession(): Session {
  const v = useContext(Ctx);
  if (!v) throw new Error('SessionProvider manquant');
  return v;
}

export { api };
