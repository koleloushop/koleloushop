'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { get } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { Icon } from '@/components/Icon';
import { OrderTimeline } from '@/components/OrderTracker';
import { ProductShelf } from '@/components/ProductShelf';
import type { CustomerOrder } from '@/lib/types';

interface Paged<T> { items: T[]; total: number }

/** Tableau de bord client (réservé aux clients : le personnel a son propre espace dans /admin/profile) : dernière commande, boutique « Nos produits », rappels utiles (2FA, e-mail non vérifié…). */
export default function AccountHome() {
  const { t, href, money, date } = useI18n();
  const { user } = useSession();
  const [orders, setOrders] = useState<Paged<CustomerOrder> | null>(null);

  useEffect(() => {
    void get<Paged<CustomerOrder>>('/me/orders', { limit: 5 }).then(setOrders).catch(() => setOrders({ items: [], total: 0 }));
  }, []);

  if (!user) return null;
  const last = orders?.items[0];

  return (
    <div className="stack">
      <div className="acc-hero card pop-in">
        <div>
          <div className="eyebrow">{t('acc.home.welcome')}</div>
          <h1>{t('acc.home.hello', { name: user.firstName })}</h1>
          <p className="muted">{t('acc.home.lead')}</p>
          <a href="#produits" className="btn btn-sm" style={{ marginTop: 12 }}><Icon name="store" size={16} />{t('acc.shop.cta')}</a>
        </div>
        <div className="acc-hero-side">
          <Icon name="sparkles" size={56} className="float acc-hero-ico" />
        </div>
      </div>

      {!user.emailVerified && <div className="alert alert-warn"><Icon name="mail" size={18} /><span>{t('acc.home.verifyEmail')}</span></div>}

      {last && (
        <div className="card rise">
          <div className="spread" style={{ marginBottom: 12 }}>
            <div><div className="muted xs">{t('acc.home.lastOrder')}</div><b>{t('checkout.orderNumber', { number: last.number })}</b> <span className="muted small">· {date(last.createdAt)} · {money(last.totalCents)}</span></div>
            <span className="badge badge-primary">{t(`order.status.${last.status}`)}</span>
          </div>
          {last.timeline?.length > 0 && !['CANCELLED', 'REFUNDED', 'PENDING_PAYMENT'].includes(last.status) && <OrderTimeline steps={last.timeline} />}
          <Link className="btn btn-soft btn-sm" style={{ marginTop: 14 }} href={href(`/account/orders/${last.id}`)}>{t('acc.home.seeOrder')}<Icon name="chev" size={15} /></Link>
        </div>
      )}

      <ProductShelf />
    </div>
  );
}
