'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { useBootstrapClient } from '@/components/BootstrapContext';
import { Icon } from '@/components/Icon';
import { Logo } from '@/components/Logo';
import { LangMenu } from '@/components/LangMenu';
import { ThemeToggle } from '@/components/ThemeToggle';
import { AdminSearch } from '@/components/admin/AdminSearch';

interface Item { to: string; icon: string; label: string; perm: string }
interface Group { title: string; items: Item[] }

/** Coque de l'administration : menu filtré selon les droits de la personne connectée, tiroir sur mobile. */
export default function AdminLayout({ children }: { children: ReactNode }) {
  const { t, href } = useI18n();
  const { user, ready, can, logout } = useSession();
  const boot = useBootstrapClient();
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  // La page d'invitation est publique : on la montre sans coque ni garde.
  const bare = /\/admin\/invite\/?$/.test(path);

  useEffect(() => {
    if (!ready || bare) return;
    if (!user) router.replace(`${href('/login')}?next=${encodeURIComponent(path)}`);
    else if (!user.isStaff) router.replace(href('/account'));
  }, [ready, user, router, href, path, bare]);
  useEffect(() => { setOpen(false); }, [path]);

  const groups: Group[] = useMemo(() => [
    { title: t('adm.g.pilot'), items: [
      { to: '/admin', icon: 'home', label: t('adm.n.dashboard'), perm: 'dashboard.read' },
      { to: '/admin/reports', icon: 'chart', label: t('adm.n.reports'), perm: 'reports.read' },
    ] },
    { title: t('adm.g.sales'), items: [
      { to: '/admin/orders', icon: 'bag', label: t('adm.n.orders'), perm: 'orders.read' },
      { to: '/admin/returns', icon: 'return', label: t('adm.n.returns'), perm: 'orders.read' },
      { to: '/admin/customers', icon: 'users', label: t('adm.n.customers'), perm: 'customers.read' },
    ] },
    { title: t('adm.g.catalog'), items: [
      { to: '/admin/products', icon: 'tag', label: t('adm.n.products'), perm: 'catalog.read' },
      { to: '/admin/categories', icon: 'grid', label: t('adm.n.categories'), perm: 'catalog.read' },
      { to: '/admin/collections', icon: 'layers', label: t('adm.n.collections'), perm: 'catalog.read' },
      { to: '/admin/brands', icon: 'flag', label: t('adm.n.brands'), perm: 'catalog.read' },
      { to: '/admin/media', icon: 'camera', label: t('adm.n.media'), perm: 'media.manage' },
    ] },
    { title: t('adm.g.stock'), items: [
      { to: '/admin/inventory', icon: 'box', label: t('adm.n.inventory'), perm: 'inventory.read' },
      { to: '/admin/suppliers', icon: 'truck', label: t('adm.n.suppliers'), perm: 'inventory.read' },
    ] },
    { title: t('adm.g.marketing'), items: [
      { to: '/admin/coupons', icon: 'ticket', label: t('adm.n.coupons'), perm: 'marketing.manage' },
      { to: '/admin/promotions', icon: 'percent', label: t('adm.n.promotions'), perm: 'marketing.manage' },
      { to: '/admin/gift-cards', icon: 'gift', label: t('adm.n.giftCards'), perm: 'marketing.manage' },
      { to: '/admin/campaigns', icon: 'spark', label: t('adm.n.campaigns'), perm: 'marketing.manage' },
      { to: '/admin/emails', icon: 'mail', label: t('adm.n.emails'), perm: 'marketing.manage' },
    ] },
    { title: t('adm.g.support'), items: [
      { to: '/admin/messages', icon: 'chat', label: t('adm.n.messages'), perm: 'messages.manage' },
      { to: '/admin/reviews', icon: 'star', label: t('adm.n.reviews'), perm: 'reviews.moderate' },
    ] },
    { title: t('adm.g.content'), items: [
      { to: '/admin/content', icon: 'paint', label: t('adm.n.content'), perm: 'content.manage' },
      { to: '/admin/languages', icon: 'globe', label: t('adm.n.languages'), perm: 'translations.manage' },
      { to: '/admin/banners', icon: 'image', label: t('adm.n.banners'), perm: 'content.manage' },
      { to: '/admin/appearance', icon: 'sparkles', label: t('adm.n.appearance'), perm: 'content.manage' },
    ] },
    { title: t('adm.g.settings'), items: [
      { to: '/admin/shipping', icon: 'truck', label: t('adm.n.shipping'), perm: 'shipping.manage' },
      { to: '/admin/settings', icon: 'gear', label: t('adm.n.settings'), perm: 'settings.manage' },
      { to: '/admin/team', icon: 'shield', label: t('adm.n.team'), perm: 'team.manage' },
      { to: '/admin/audit', icon: 'list', label: t('adm.n.audit'), perm: 'audit.read' },
    ] },
  ].map((g) => ({ ...g, items: g.items.filter((i) => can(i.perm)) })).filter((g) => g.items.length), [t, can]);

  if (bare) return <>{children}</>;
  if (!ready || !user || !user.isStaff) return <div className="screen-center"><span className="spinner" style={{ width: 40, height: 40 }} /></div>;
  const active = (to: string) => { const h = href(to); return to === '/admin' ? path === h : path === h || path.startsWith(`${h}/`); };

  const nav = (
    <nav className="adm-nav" aria-label="Administration">
      {groups.map((g) => (
        <div key={g.title} className="adm-group">
          <div className="adm-group-title">{g.title}</div>
          {g.items.map((i) => <Link key={i.to} href={href(i.to)} className={`adm-link ${active(i.to) ? 'active' : ''}`}><Icon name={i.icon} size={18} /><span>{i.label}</span></Link>)}
        </div>
      ))}
    </nav>
  );

  return (
    <div className="adm">
      <header className="adm-top">
        <button className="hbtn adm-burger" onClick={() => setOpen(true)} aria-label={t('nav.menu')}><Icon name="menu" size={22} /></button>
        <Link href={href('/admin')} className="adm-logo"><Logo light={boot.settings.store.logoUrl} dark={boot.settings.store.logoDarkUrl} name={boot.settings.store.name} height={30} /><span className="badge badge-primary hide-mobile">Admin</span></Link>
        <AdminSearch />
        <div className="row" style={{ gap: 2 }}>
          <LangMenu /><ThemeToggle />
          <Link href={href('/')} className="hbtn adm-desk-only" aria-label={t('adm.viewShop')} target="_blank"><Icon name="store" size={21} /></Link>
          <Link href={href('/account')} className="hbtn adm-desk-only" aria-label={t('bar.myAccount')} title={t('bar.myAccount')}><Icon name="user" size={21} /></Link>
          <button className="hbtn" onClick={async () => { await logout(); router.replace(href('/login')); }} aria-label={t('auth.signOut')}><Icon name="logout" size={21} /></button>
        </div>
      </header>
      <aside className="adm-side">{nav}</aside>
      {open && <><div className="scrim" onClick={() => setOpen(false)} /><div className="drawer left"><div className="drawer-head"><b>{boot.settings.store.name}</b><button className="btn btn-icon btn-sm btn-ghost" onClick={() => setOpen(false)} aria-label={t('common.close')}><Icon name="x" size={18} /></button></div><div className="drawer-body">{nav}<Link href={href('/')} className="adm-link" style={{ marginTop: 12 }}><Icon name="store" size={18} /><span>{t('adm.viewShop')}</span></Link><Link href={href('/account')} className="adm-link"><Icon name="user" size={18} /><span>{t('bar.myAccount')}</span></Link></div></div></>}
      <main className="adm-main">{children}</main>
    </div>
  );
}
