'use client';
import { setApiLocale } from '@/lib/api';

/** Transmet la langue courante au client API (en-tête Accept-Language). */
export function ApiLocale({ locale }: { locale: string }) {
  setApiLocale(locale);
  return null;
}
