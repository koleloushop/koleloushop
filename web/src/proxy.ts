import { NextResponse, type NextRequest } from 'next/server';
import { FALLBACK_LOCALE, LOCALE_COOKIE } from './lib/config';

/** Ajoute le préfixe de langue (/fr, /en, /es…) à toute adresse qui n'en a pas. */
export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (/^\/[a-z]{2}(\/|$)/.test(pathname)) return NextResponse.next();

  const saved = req.cookies.get(LOCALE_COOKIE)?.value;
  let lang = saved && /^[a-z]{2}$/.test(saved) ? saved : '';
  if (!lang) {
    const m = (req.headers.get('accept-language') || '').toLowerCase().match(/\b(fr|es|en)\b/);
    lang = m ? m[1] : FALLBACK_LOCALE;
  }
  const url = req.nextUrl.clone();
  url.pathname = `/${lang}${pathname === '/' ? '' : pathname}`;
  url.search = search;
  return NextResponse.redirect(url);
}

export const config = {
  // On laisse passer l'API (/v1), les fichiers (/files), les ressources statiques et Next lui-même.
  matcher: ['/((?!v1/|files/|_next/|brand/|api/|.*\\..*).*)'],
};
