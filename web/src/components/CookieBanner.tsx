'use client';
import { useEffect, useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { COOKIE_CONSENT } from '@/lib/config';

export function CookieBanner() {
  const { t } = useI18n();
  const [show, setShow] = useState(false);
  useEffect(() => {
    try { setShow(!localStorage.getItem(COOKIE_CONSENT)); } catch { setShow(false); }
  }, []);
  if (!show) return null;
  const choose = (v: 'all' | 'essential') => {
    try { localStorage.setItem(COOKIE_CONSENT, v); } catch { /* stockage indisponible */ }
    setShow(false);
  };
  return (
    <div className="cookie" role="dialog" aria-label="Cookies">
      <p className="small">{t('cookies.message')}</p>
      <div className="row">
        <button className="btn btn-ghost btn-sm grow" onClick={() => choose('essential')}>{t('cookies.refuse')}</button>
        <button className="btn btn-sm grow" onClick={() => choose('all')}>{t('cookies.accept')}</button>
      </div>
    </div>
  );
}
