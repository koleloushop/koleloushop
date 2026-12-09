'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { get, post } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useCart } from '@/lib/cart';
import { Icon } from '@/components/Icon';
import { OrderTimeline, ShipmentCard } from '@/components/OrderTracker';
import { AddressView } from '@/components/AddressForm';
import { usePaymentLabel } from '@/components/PaymentRow';
import { useSession } from '@/lib/session';
import type { CustomerOrder } from '@/lib/types';

function Success() {
  const sp = useSearchParams();
  const token = sp.get('token') || '';
  const orderId = sp.get('order') || '';
  const { t, href, money, date } = useI18n();
  const cart = useCart();
  const { user } = useSession();
  const payLabel = usePaymentLabel();
  const [order, setOrder] = useState<CustomerOrder | null>(null);
  const [tries, setTries] = useState(0);
  const failed = sp.get('redirect_status') === 'failed';

  useEffect(() => { void cart.refresh(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  useEffect(() => {
    if (!token) return;
    let alive = true;
    const load = async () => {
      try {
        // Stripe : on demande au serveur de vérifier le paiement auprès de Stripe (sans attendre le webhook).
        if (orderId && sp.get('payment_intent') && [0, 2, 5, 9].includes(tries)) await post(`/checkout/${orderId}/sync`, { accessToken: token }, { auth: false }).catch(() => undefined);
        const o = await get<CustomerOrder>(`/orders/access/${token}`, undefined, { auth: false });
        if (!alive) return;
        setOrder(o);
        if (o.status === 'PENDING_PAYMENT' && tries < 12) setTimeout(() => alive && setTries((n) => n + 1), 2000);
      } catch { /* commande introuvable */ }
    };
    void load();
    return () => { alive = false; };
  }, [token, tries]);

  if (failed) return <div className="empty"><Icon name="alert" size={64} /><h2>{t('checkout.failed')}</h2><Link className="btn" href={href('/checkout')}>{t('common.retry')}</Link></div>;
  const waiting = !order || order.status === 'PENDING_PAYMENT';
  const paid = order?.payments?.find((p) => p.status === 'SUCCEEDED');
  return (
    <div className="stack" style={{ maxWidth: 760, margin: '0 auto' }}>
      <div className="center col" style={{ alignItems: 'center' }}>
        {waiting ? <span className="spinner" style={{ width: 44, height: 44 }} /> : <div className="success-anim"><svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7" /></svg></div>}
        <h1>{waiting ? t('checkout.confirming') : t('checkout.thanks')}</h1>
        {order && <p className="muted">{t('checkout.orderNumber', { number: order.number })} · {t('checkout.confirmationMail')}</p>}
        {order && !waiting && paid && (
          <div className="row-wrap" style={{ justifyContent: 'center' }}>
            <span className="badge badge-ok"><Icon name="lock" size={12} />{t('pay.paidWith', { method: payLabel(paid) })} · {money(paid.amountCents)}</span>
            {order.simulated && <span className="badge badge-sim">{t('pay.sim.badge')}</span>}
          </div>
        )}
        {waiting && tries >= 12 && <p className="alert alert-warn" style={{ maxWidth: 520 }}><Icon name="alert" size={18} />{t('checkout.slowConfirm')}</p>}
      </div>
      {order && !waiting && (
        <>
          <div className="card"><OrderTimeline steps={order.timeline} />{order.promisedShipAt && <p className="hint center" style={{ marginTop: 12 }}>{t('checkout.shipBy', { date: date(order.promisedShipAt) })}</p>}</div>
          <div className="grid grid-2">
            <div className="card"><div className="card-title"><Icon name="pin" size={18} />{t('checkout.address')}</div><AddressView a={order.shippingAddress} /></div>
            <div className="card"><div className="card-title"><Icon name="bag" size={18} />{t('cart.summary')}</div>
              {order.items.map((i) => <div className="kv small" key={i.id}><span>{i.quantity} × {i.name}</span><span>{money(i.unitPriceCents * i.quantity)}</span></div>)}
              <div className="kv total"><span>{t('cart.total')}</span><span>{money(order.totalCents)}</span></div>
            </div>
          </div>
          {order.shipments.map((s) => <ShipmentCard key={s.id} s={s} />)}
          <div className="row-wrap" style={{ justifyContent: 'center' }}>
            <Link className="btn" href={user ? href(`/account/orders/${order.id}`) : href(`/orders/${token}`)}><Icon name="truck" size={16} />{t('checkout.trackOrder')}</Link>
            {user && <Link className="btn btn-soft" href={href('/account/payments')}><Icon name="dollar" size={16} />{t('pay.tx.title')}</Link>}
            <Link className="btn btn-ghost" href={href('/')}>{t('cart.keepShopping')}</Link>
          </div>
        </>
      )}
    </div>
  );
}

export default function SuccessPage() {
  return <div className="container" style={{ paddingTop: 28 }}><Suspense fallback={<div className="skeleton" style={{ height: 200 }} />}><Success /></Suspense></div>;
}
