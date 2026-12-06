'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { get, post, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/lib/toast';
import { Icon } from '@/components/Icon';
import { OrderTimeline, ShipmentCard } from '@/components/OrderTracker';
import { AddressView } from '@/components/AddressForm';
import type { CustomerOrder } from '@/lib/types';

/** Lien personnel reçu par e-mail : suivi de commande sans compte. */
export default function OrderByToken() {
  const { token } = useParams<{ token: string }>();
  const { t, href, money, date } = useI18n();
  const toast = useToast();
  const [o, setO] = useState<CustomerOrder | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => { void get<CustomerOrder>(`/orders/access/${token}`, undefined, { auth: false }).then(setO).catch(() => setMissing(true)); }, [token]);

  const answer = async (accept: boolean) => {
    try { setO(await post<CustomerOrder>(`/orders/access/${token}/delay-response`, { accept }, { auth: false })); toast.ok(t('common.saved')); } catch (e) { toast.error(errorText(e)); }
  };

  if (missing) return <div className="container"><div className="empty"><Icon name="search" size={60} /><h2>{t('error.notFound')}</h2><Link className="btn" href={href('/track')}>{t('track.title')}</Link></div></div>;
  if (!o) return <div className="container" style={{ paddingTop: 24 }}><div className="skeleton" style={{ height: 240 }} /></div>;
  return (
    <div className="container stack" style={{ paddingTop: 24, maxWidth: 820 }}>
      <div className="spread"><h1>{t('checkout.orderNumber', { number: o.number })}</h1><span className="badge badge-primary">{t(`order.status.${o.status}`)}</span></div>
      {o.delay && !o.delay.response && (
        <div className="alert alert-warn" style={{ flexDirection: 'column' }}>
          <div className="row"><Icon name="clock" size={18} /><b>{t('order.delayTitle')}</b></div>
          <p>{t('order.delayText', { date: date(o.promisedShipAt) })}</p>
          <div className="row"><button className="btn btn-sm" onClick={() => answer(true)}>{t('order.delayWait')}</button><button className="btn btn-sm btn-ghost" onClick={() => answer(false)}>{t('order.delayCancel')}</button></div>
        </div>
      )}
      <div className="card"><OrderTimeline steps={o.timeline} /></div>
      {o.shipments.map((s) => <ShipmentCard key={s.id} s={s} />)}
      <div className="grid grid-2">
        <div className="card"><div className="card-title"><Icon name="pin" size={18} />{t('checkout.address')}</div><AddressView a={o.shippingAddress} /></div>
        <div className="card">
          <div className="card-title"><Icon name="bag" size={18} />{t('cart.summary')}</div>
          {o.items.map((i) => <div className="kv small" key={i.id}><span>{i.quantity} × {i.name}</span><span>{money(i.unitPriceCents * i.quantity)}</span></div>)}
          <div className="kv"><span>{t('cart.shipping')}</span><span>{money(o.shippingCents)}</span></div>
          <div className="kv"><span>{t('cart.tax')}</span><span>{money(o.taxCents)}</span></div>
          <div className="kv total"><span>{t('cart.total')}</span><span>{money(o.totalCents)}</span></div>
        </div>
      </div>
    </div>
  );
}
