'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ApiError, del, get, post, put, patch, setCartToken, getCartToken, errorText } from './api';
import { useSession } from './session';
import { useToast } from './toast';
import { useT } from './i18n';
import type { Cart } from './types';

interface CartCtx {
  cart: Cart | null;
  loading: boolean;
  open: boolean;
  setOpen: (v: boolean) => void;
  count: number;
  add: (variantId: string, quantity?: number, opts?: { silent?: boolean }) => Promise<boolean>;
  setQty: (variantId: string, quantity: number) => Promise<void>;
  remove: (variantId: string) => Promise<void>;
  clear: () => Promise<void>;
  coupon: (code: string | null) => Promise<void>;
  giftCard: (code: string | null) => Promise<void>;
  chooseGift: (variantId: string | null) => Promise<void>;
  refresh: () => Promise<void>;
}

const Ctx = createContext<CartCtx | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const { ready, user } = useSession();
  const toast = useToast();
  const t = useT();
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);

  const adopt = useCallback((c: Cart) => {
    if (c.token && !user) setCartToken(c.token);
    setCart(c);
    return c;
  }, [user]);

  const refresh = useCallback(async () => {
    try { adopt(await get<Cart>('/cart')); } catch { /* panier indisponible : on garde l'état précédent */ } finally { setLoading(false); }
  }, [adopt]);

  useEffect(() => { if (ready) void refresh(); }, [ready, user?.id, refresh]);
  useEffect(() => {
    const on = () => void refresh();
    window.addEventListener('kls:session', on);
    return () => window.removeEventListener('kls:session', on);
  }, [refresh]);

  const run = useCallback(async (fn: () => Promise<Cart>): Promise<boolean> => {
    try { adopt(await fn()); return true; } catch (e) {
      toast.error(e instanceof ApiError ? e.message : errorText(e, t('error.generic')));
      return false;
    }
  }, [adopt, toast, t]);

  const value = useMemo<CartCtx>(() => ({
    cart, loading, open, setOpen, count: cart?.count ?? 0,
    add: async (variantId, quantity = 1, opts) => {
      const ok = await run(() => post<Cart>('/cart/items', { variantId, quantity }));
      if (ok) { if (!opts?.silent) toast.ok(t('product.added')); }
      return ok;
    },
    setQty: async (variantId, quantity) => { await run(() => (quantity <= 0 ? del<Cart>(`/cart/items/${variantId}`) : patch<Cart>(`/cart/items/${variantId}`, { quantity }))); },
    remove: async (variantId) => { await run(() => del<Cart>(`/cart/items/${variantId}`)); },
    clear: async () => { await run(() => del<Cart>('/cart')); },
    coupon: async (code) => { await run(() => (code ? post<Cart>('/cart/coupon', { code }) : del<Cart>('/cart/coupon'))); },
    giftCard: async (code) => { await run(() => (code ? post<Cart>('/cart/gift-card', { code }) : del<Cart>('/cart/gift-card'))); },
    chooseGift: async (variantId) => { await run(() => put<Cart>('/cart/gift', { variantId })); },
    refresh,
  }), [cart, loading, open, run, toast, t, refresh]);

  void getCartToken;
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart(): CartCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('CartProvider manquant');
  return v;
}
