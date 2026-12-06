'use client';
import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import type { Bootstrap } from './types';
import { translate } from './translate';
import { LOCALE_COOKIE } from './config';
import { money as fmtMoney, dateShort, dateTime, relativeTime } from './format';

interface I18n {
  locale: string;
  languages: Bootstrap['languages'];
  t: (key: string, vars?: Record<string, string | number>) => string;
  /** Préfixe une route interne avec la langue courante. */
  href: (path: string) => string;
  switchLocale: (code: string) => void;
  money: (cents: number | null | undefined) => string;
  date: (v: string | Date | null | undefined) => string;
  dateTime: (v: string | Date | null | undefined) => string;
  ago: (v: string | Date | null | undefined) => string;
}

const Ctx = createContext<I18n | null>(null);
export function I18nProvider({ locale, strings, languages, currency, children }: { locale: string; strings: Record<string, string>; languages: Bootstrap['languages']; currency: string; children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const t = useCallback((key: string, vars?: Record<string, string | number>) => translate(strings, locale, key, vars), [strings, locale]);

  const value = useMemo<I18n>(() => ({
    locale, languages, t,
    href: (path: string) => (path.startsWith('http') || path.startsWith('#') ? path : `/${locale}${path === '/' ? '' : path.startsWith('/') ? path : `/${path}`}`),
    switchLocale: (code: string) => {
      document.cookie = `${LOCALE_COOKIE}=${code}; path=/; max-age=31536000; samesite=lax`;
      const rest = pathname.replace(/^\/[a-z]{2}(?=\/|$)/, '');
      router.push(`/${code}${rest}${typeof window !== 'undefined' ? window.location.search : ''}`);
    },
    money: (c) => fmtMoney(c, currency, locale),
    date: (v) => dateShort(v, locale),
    dateTime: (v) => dateTime(v, locale),
    ago: (v) => relativeTime(v, locale),
  }), [locale, languages, t, pathname, router, currency]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n(): I18n {
  const v = useContext(Ctx);
  if (!v) throw new Error('I18nProvider manquant');
  return v;
}
export const useT = () => useI18n().t;
