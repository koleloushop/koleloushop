'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { get } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { useBootstrapClient } from './BootstrapContext';
import { Icon } from './Icon';
import { initials } from '@/lib/format';
import type { CustomerOrder } from '@/lib/types';

const ACTIVE = ['PAID', 'PREPARING', 'PARTIALLY_SHIPPED', 'SHIPPED'];

/**
 * Bandeau personnalisé de l'accueil : un client retrouve ses raccourcis et sa commande en cours ;
 * un visiteur voit une invitation à créer son compte (mode « join », placé plus bas dans la page).
 */
export function HomeWelcome({ mode }: { mode: 'top' | 'join' }) {
  const { t, href } = useI18n();
  const { user, ready } = useSession();
  const boot = useBootstrapClient();
  const [order, setOrder] = useState<CustomerOrder | null>(null);
  const customer = !!user && !user.isStaff;

  useEffect(() => {
    if (!customer || mode !== 'top') return;
    void get<{ items: CustomerOrder[] }>('/me/orders', { limit: 5 }).then((d) => setOrder(d.items.find((o) => ACTIVE.includes(o.status)) || null)).catch(() => undefined);
  }, [customer, mode]);

  if (!ready) return null;

  if (mode === 'join') {
    if (user) return null;
    return (
      <section className="section" style={{ paddingTop: 8 }}>
        <div className="container">
          <div className="hw-join pop-in">
            <span className="hw-join-ico"><Icon name="gift" size={26} /></span>
            <div className="grow"><h2>{t('home.guestTitle')}</h2><p>{t('home.guestText')}</p></div>
            <div className="hw-join-btns"><Link href={href('/register')} className="btn">{t('auth.signUp')}</Link><Link href={href('/login')} className="btn btn-soft">{t('auth.signIn')}</Link></div>
          </div>
        </div>
      </section>
    );
  }

  if (!customer || !user) return null;
  const quick = [
    { to: '/account/orders', icon: 'bag', label: t('home.q.orders') },
    ...(boot.features.wishlist ? [{ to: '/wishlist', icon: 'heart', label: t('home.q.favs') }] : []),
    { to: '/account/messages', icon: 'chat', label: t('home.q.messages') },
    { to: '/account/preferences', icon: 'gear', label: t('home.q.prefs') },
  ];
  return (
    <div className="container hw">
      <div className="hw-card pop-in">
        <div className="hw-me">
          <span className="avatar">{initials(user.firstName, user.lastName)}</span>
          <div style={{ minWidth: 0 }}><b className="truncate" style={{ display: 'block' }}>{t('home.hi', { name: user.firstName })}</b><span className="muted xs hw-sub">{t('home.hiText')}</span></div>
        </div>
        <div className="hw-quick">
          {quick.map((q) => <Link key={q.to} href={href(q.to)} className="hw-q" aria-label={q.label}><Icon name={q.icon} size={19} /><span>{q.label}</span></Link>)}
        </div>
        {order && (
          <Link href={href(`/account/orders/${order.id}`)} className="hw-order">
            <Icon name="truck" size={18} /><span className="grow truncate">{t('home.orderInProgress', { number: order.number })}</span><b>{t('home.orderSee')}</b><Icon name="chev" size={15} />
          </Link>
        )}
      </div>
    </div>
  );
}
