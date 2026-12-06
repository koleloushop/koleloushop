/** Réglages communs au serveur et au navigateur. */
export const API_URL = (process.env.API_URL || 'http://localhost:4000').replace(/\/$/, '');
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');

/** Langue de repli tant que le backend n'a pas répondu (le backend reste la source de vérité). */
export const FALLBACK_LOCALE = 'en';
export const LOCALE_COOKIE = 'kls_lang';
export const THEME_COOKIE = 'kls_theme';
export const CART_STORAGE = 'kls_cart_token';
export const COOKIE_CONSENT = 'kls_cookies';
