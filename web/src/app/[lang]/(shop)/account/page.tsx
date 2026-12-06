'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { get } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { useBootstrapClient } from '@/components/BootstrapContext';
import { useWishlist } from '@/lib/wishlist';
import { Icon } from '@/components/Icon';
import { OrderTimeline } from '@/components/OrderTracker';
import type { CustomerOrder } from '@/lib/types';

interface Paged<T> { items: T[]; total: number }

/** Tableau de bord client : dernière commande, raccourcis animés, rappels utiles (2FA, e-mail non vérifié…). */
export default function AccountHome() {
  const { t, href, money, date } = useI18n();
  const { user, logout } = useSession();
  const boot = useBootstrapClient();
  const wish = useWishlist();
  const [orders, setOrders] = useState<Paged<CustomerOrder> | null>(null);
  const [convs, setConvs] = useState<{ id: string; status: string }[]>([]);

  const staff = !!user?.isStaff;
  useEffect(() => {
    if (staff) return;
    void get<Paged<CustomerOrder>>('/me/orders', { limit: 5 }).then(setOrders).catch(() => setOrders({ items: [], total: 0 }));
    void get<{ id: string; status: string }[]>('/me/conversations').then(setConvs).catch(() => undefined);
  }, [staff]);

  if (!user) return null;
  if (staff) return <StaffHome />;
  const last = orders?.items[0];
  const inProgress = orders?.items.filter((o) => ['PAID', 'PREPARING', 'PARTIALLY_SHIPPED', 'SHIPPED'].includes(o.status)).length ?? 0;
  const tiles = [
    { to: '/account/orders', icon: 'bag', title: t('account.orders'), sub: orders ? t('acc.home.orders', { n: orders.total }) : '…', hot: inProgress > 0 ? t('acc.home.inProgress', { n: inProgress }) : '' },
    { to: '/account/returns', icon: 'return', title: t('account.returns'), sub: t('acc.home.returnsSub') },
    { to: '/account/messages', icon: 'chat', title: t('account.messages'), sub: convs.length ? t('acc.home.convs', { n: convs.length }) : t('acc.home.messagesSub') },
    { to: '/account/notifications', icon: 'bell', title: t('account.notifications'), sub: user.unreadNotifications ? t('acc.home.unread', { n: user.unreadNotifications }) : t('acc.home.allRead'), hot: user.unreadNotifications ? String(user.unreadNotifications) : '' },
    { to: '/account/addresses', icon: 'pin', title: t('account.addresses'), sub: t('acc.home.addressesSub') },
    { to: '/wishlist', icon: 'heart', title: t('nav.favorites'), sub: t('acc.home.wishlist', { n: wish.count }) },
    ...(boot.features.loyalty ? [{ to: '/account/rewards', icon: 'gift', title: t('acc.nav.rewards'), sub: t('acc.home.rewardsSub') }] : []),
    { to: '/account/security', icon: 'shield', title: t('account.security'), sub: user.twoFactorEnabled ? t('acc.home.secured') : t('acc.home.secureMe') },
  ];

  return (
    <div className="stack">
      <div className="acc-hero card pop-in">
        <div>
          <div className="eyebrow">{t('acc.home.welcome')}</div>
          <h1>{t('acc.home.hello', { name: user.firstName })}</h1>
          <p className="muted">{t('acc.home.lead')}</p>
        </div>
        <Icon name="sparkles" size={64} className="float acc-hero-ico" />
      </div>

      {!user.emailVerified && <div className="alert alert-warn"><Icon name="mail" size={18} /><span>{t('acc.home.verifyEmail')}</span></div>}
      {!user.twoFactorEnabled && user.isStaff && <Link href={href('/account/security')} className="alert alert-warn" style={{ textDecoration: 'none' }}><Icon name="shield" size={18} /><span>{t('acc.home.staff2fa')}</span></Link>}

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

      <div className="acc-tiles">
        {tiles.map((x, i) => (
          <Link key={x.to} href={href(x.to)} className="acc-tile lift rise" style={{ animationDelay: `${i * 45}ms` }}>
            <span className="fiche-icon"><Icon name={x.icon} size={21} /></span>
            <b>{x.title}</b>
            <span className="muted xs">{x.sub}</span>
            {x.hot && <span className="acc-badge acc-tile-badge">{x.hot}</span>}
          </Link>
        ))}
      </div>

      <button className="btn btn-ghost only-mobile" onClick={() => void logout()}><Icon name="logout" size={18} />{t('auth.signOut')}</button>
    </div>
  );
}

/** Accueil du compte pour l'équipe : raccourcis d'administration d'abord, réglages personnels ensuite. */
function StaffHome() {
  const { t, href } = useI18n();
  const { user, logout, can } = useSession();
  if (!user) return null;
  const adm = [
    { to: '/admin', icon: 'home', title: t('bar.dashboard'), sub: t('staff.dashSub'), perm: 'dashboard.read' },
    { to: '/admin/products/new', icon: 'plus', title: t('bar.newProduct'), sub: t('staff.newSub'), perm: 'catalog.write' },
    { to: '/admin/products?express=1', icon: 'sparkles', title: t('bar.express'), sub: t('staff.expressSub'), perm: 'catalog.write' },
    { to: '/admin/products', icon: 'tag', title: t('adm.n.products'), sub: t('staff.productsSub'), perm: 'catalog.read' },
    { to: '/admin/categories', icon: 'grid', title: t('bar.categories'), sub: t('staff.categoriesSub'), perm: 'catalog.read' },
    { to: '/admin/orders', icon: 'bag', title: t('bar.orders'), sub: t('staff.ordersSub'), perm: 'orders.read' },
    { to: '/admin/messages', icon: 'chat', title: t('adm.n.messages'), sub: t('staff.messagesSub'), perm: 'messages.manage' },
    { to: '/admin/settings', icon: 'gear', title: t('bar.settings'), sub: t('staff.settingsSub'), perm: 'settings.manage' },
  ].filter((x) => can(x.perm));
  const me = [
    { to: '/account/security', icon: 'shield', title: t('account.security'), sub: user.twoFactorEnabled ? t('acc.home.secured') : t('acc.home.secureMe') },
    { to: '/account/profile', icon: 'user', title: t('account.profile'), sub: user.email },
    { to: '/account/notifications', icon: 'bell', title: t('account.notifications'), sub: user.unreadNotifications ? t('acc.home.unread', { n: user.unreadNotifications }) : t('acc.home.allRead') },
    { to: '/', icon: 'store', title: t('adm.viewShop'), sub: t('staff.shopSub') },
  ];
  const tile = (x: { to: string; icon: string; title: string; sub: string }, i: number) => (
    <Link key={x.to} href={href(x.to)} className="acc-tile lift rise" style={{ animationDelay: `${i * 45}ms` }}>
      <span className="fiche-icon"><Icon name={x.icon} size={21} /></span>
      <b>{x.title}</b>
      <span className="muted xs truncate" style={{ maxWidth: '100%' }}>{x.sub}</span>
    </Link>
  );
  return (
    <div className="stack">
      <div className="acc-hero card pop-in">
        <div>
          <div className="eyebrow">{t('staff.eyebrow')}</div>
          <h1>{t('acc.home.hello', { name: user.firstName })}</h1>
          <p className="muted">{t('staff.lead')}</p>
          <Link href={href('/admin')} className="btn btn-sm" style={{ marginTop: 10 }}><Icon name="gear" size={16} />{t('staff.open')}</Link>
        </div>
        <Icon name="shield" size={64} className="float acc-hero-ico" />
      </div>
      {!user.twoFactorEnabled && <Link href={href('/account/security')} className="alert alert-warn" style={{ textDecoration: 'none' }}><Icon name="shield" size={18} /><span>{t('acc.home.staff2fa')}</span></Link>}
      <h2 className="eyebrow" style={{ margin: '6px 2px 0' }}>{t('staff.manage')}</h2>
      <div className="acc-tiles">{adm.map(tile)}</div>
      <h2 className="eyebrow" style={{ margin: '10px 2px 0' }}>{t('staff.mine')}</h2>
      <div className="acc-tiles">{me.map(tile)}</div>
      <button className="btn btn-ghost only-mobile" onClick={() => void logout()}><Icon name="logout" size={18} />{t('auth.signOut')}</button>
    </div>
  );
}
