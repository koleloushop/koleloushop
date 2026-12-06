'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { THEME_COOKIE } from './config';

export type ThemeMode = 'light' | 'dark' | 'system';
interface ThemeCtx { mode: ThemeMode; resolved: 'light' | 'dark'; setMode: (m: ThemeMode) => void; toggle: () => void }
const Ctx = createContext<ThemeCtx | null>(null);

const systemDark = () => typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;

export function ThemeProvider({ initial, children }: { initial: ThemeMode; children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(initial);
  const [sys, setSys] = useState(false);

  useEffect(() => {
    setSys(systemDark());
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const on = () => setSys(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  const resolved: 'light' | 'dark' = mode === 'system' ? (sys ? 'dark' : 'light') : mode;

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = resolved;
    root.style.colorScheme = resolved;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', resolved === 'dark' ? '#121014' : '#FFFFFF');
  }, [resolved]);

  const setMode = useCallback((m: ThemeMode) => {
    setModeState(m);
    document.cookie = `${THEME_COOKIE}=${m}; path=/; max-age=31536000; samesite=lax`;
  }, []);

  const value = useMemo(() => ({ mode, resolved, setMode, toggle: () => setMode(resolved === 'dark' ? 'light' : 'dark') }), [mode, resolved, setMode]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTheme(): ThemeCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('ThemeProvider manquant');
  return v;
}
