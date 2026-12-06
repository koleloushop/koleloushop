'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { post, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { Icon } from '@/components/Icon';

function Return() {
  const sp = useSearchParams();
  const router = useRouter();
  const { t, href } = useI18n();
  const [error, setError] = useState('');
  const done = useRef(false);
  const order = sp.get('order') || '';
  const token = sp.get('token_access') || '';
  const cancelled = sp.get('cancelled') === '1';

  useEffect(() => {
    if (done.current || cancelled || !order || !token) return;
    done.current = true;
    post(`/checkout/paypal/${order}/capture`, { accessToken: token }, { auth: false })
      .then(() => router.replace(`${href('/checkout/success')}?order=${order}&token=${token}`))
      .catch((e) => setError(errorText(e)));
  }, [order, token, cancelled, router, href]);

  if (cancelled || error) return <div className="empty"><Icon name="alert" size={60} /><h2>{cancelled ? t('checkout.cancelled') : t('checkout.failed')}</h2>{error && <p>{error}</p>}<Link className="btn" href={href('/cart')}>{t('cart.title')}</Link></div>;
  return <div className="empty"><span className="spinner" style={{ width: 44, height: 44 }} /><p>{t('checkout.confirming')}</p></div>;
}

export default function PaypalReturn() {
  return <div className="container" style={{ paddingTop: 40 }}><Suspense fallback={null}><Return /></Suspense></div>;
}
