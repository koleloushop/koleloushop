'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { del, get, put } from './api';
import { useSession } from './session';

const KEY = 'kls_wishlist';
interface Ctx { ids: Set<string>; has: (id: string) => boolean; toggle: (id: string) => Promise<boolean>; count: number }
const C = createContext<Ctx | null>(null);

const readLocal = (): string[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const writeLocal = (ids: string[]) => { try { localStorage.setItem(KEY, JSON.stringify(ids)); } catch { /* stockage indisponible */ } };

/** Favoris : synchronisés avec le compte quand on est connecté, locaux sinon (puis fusionnés à la connexion). */
export function WishlistProvider({ children }: { children: ReactNode }) {
  const { user, ready } = useSession();
  const [ids, setIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!ready) return;
    let alive = true;
    (async () => {
      if (!user) { setIds(new Set(readLocal())); return; }
      const local = readLocal();
      try {
        for (const id of local) await put(`/me/wishlist/${id}`);
        if (local.length) writeLocal([]);
        const rows = await get<{ productId: string }[]>('/me/wishlist');
        if (alive) setIds(new Set(rows.map((r) => r.productId)));
      } catch { /* liste indisponible */ }
    })();
    return () => { alive = false; };
  }, [user, ready]);

  const toggle = useCallback(async (id: string) => {
    const on = !ids.has(id);
    const next = new Set(ids);
    if (on) next.add(id); else next.delete(id);
    setIds(next);
    if (user) {
      try { if (on) await put(`/me/wishlist/${id}`); else await del(`/me/wishlist/${id}`); } catch { setIds(ids); return !on; }
    } else writeLocal([...next]);
    return on;
  }, [ids, user]);

  const value = useMemo(() => ({ ids, has: (id: string) => ids.has(id), toggle, count: ids.size }), [ids, toggle]);
  return <C.Provider value={value}>{children}</C.Provider>;
}

export function useWishlist(): Ctx {
  const v = useContext(C);
  if (!v) throw new Error('WishlistProvider manquant');
  return v;
}
