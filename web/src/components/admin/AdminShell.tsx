'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { useBootstrapClient } from '@/components/BootstrapContext';
import { Icon } from '@/components/Icon';
import { Logo } from '@/components/Logo';
import { AdminSearch } from '@/components/admin/AdminSearch';
import { useSetup } from '@/components/admin/Setup';

interface Item { to: string; icon: string; label: string; perm: string }
interface Group { title: string; items: Item[] }

/** Coque de l'administration : menu filtré selon les droits de la personne connectée, tiroir sur mobile. */
export function AdminShell({ children }: { children: ReactNode }) {
  const { t, href } = useI18n();
  const { user, ready, can, logout } = useSession();
  /* Pastille sur « Réglages » : nombre d'étapes de mise en route restantes. */
  const setup = useSetup();
  const setupLeft = setup ? setup.total - setup.done : 0;
  const boot = useBootstrapClient();
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  // Les pages d'invitation et de connexion sont publiques : on la montre sans coque ni garde.
  const bare = /\/admin\/(invite|login)\/?$/.test(path);

  useEffect(() => {
    if (!ready || bare) return;
    // L'administration a sa propre porte d'entrée : jamais celle de la boutique.
    if (!user) router.replace(`${href('/admin/login')}?next=${encodeURIComponent(path)}`);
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
      { to: '/admin/questions', icon: 'chat', label: t('adm.n.questions'), perm: 'reviews.moderate' },
    ] },
    { title: t('adm.g.content'), items: [
      { to: '/admin/content', icon: 'paint', label: t('adm.n.content'), perm: 'content.manage' },
      { to: '/admin/languages', icon: 'globe', label: t('adm.n.languages'), perm: 'translations.manage' },
      { to: '/admin/banners', icon: 'image', label: t('adm.n.banners'), perm: 'content.manage' },
      { to: '/admin/appearance', icon: 'sparkles', label: t('adm.n.appearance'), perm: 'content.manage' },
    ] },
    { title: t('adm.g.settings'), items: [
      { to: '/admin/shipping', icon: 'truck', label: t('adm.n.shipping'), perm: 'shipping.manage' },
      { to: '/admin/settings', icon: 'gear', label: t('adm.n.settings'), perm: '' },
      { to: '/admin/team', icon: 'shield', label: t('adm.n.team'), perm: 'team.manage' },
      { to: '/admin/audit', icon: 'list', label: t('adm.n.audit'), perm: 'audit.read' },
    ] },
  ].map((g) => ({ ...g, items: g.items.filter((i) => !i.perm || can(i.perm)) })).filter((g) => g.items.length), [t, can]);

  if (bare) return <>{children}</>;
  if (!ready || !user) return <div className="screen-center"><span className="spinner" style={{ width: 40, height: 40 }} /></div>;
  // Compte client : aucune page d'administration, un cul-de-sac clair (pas de mélange des deux espaces).
  if (!user.isStaff) return (
    <div className="screen-center">
      <div className="card" style={{ maxWidth: 420, textAlign: 'center', padding: 28 }}>
        <span className="fiche-icon" style={{ margin: '0 auto 12px' }}><Icon name="shield" size={24} /></span>
        <h1 style={{ marginBottom: 6 }}>{t('adm.noAccess.title')}</h1>
        <p className="muted">{t('adm.noAccess.text')}</p>
        <div className="stack" style={{ marginTop: 18 }}>
          <Link href={href('/')} className="btn btn-block">{t('adm.login.shop')}</Link>
          <button className="btn btn-ghost btn-block" onClick={async () => { await logout(); router.replace(href('/admin/login')); }}>{t('adm.login.switch')}</button>
        </div>
      </div>
    </div>
  );
  const active = (to: string) => { const h = href(to); return to === '/admin' ? path === h : path === h || path.startsWith(`${h}/`); };
  const initials = `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`.toUpperCase() || user.email[0].toUpperCase();
  const signOut = async () => { await logout(); router.replace(href('/admin/login')); };

  const nav = (
    <nav className="adm-nav" aria-label="Administration">
      {groups.map((g) => (
        <div key={g.title} className="adm-group">
          <div className="adm-group-title">{g.title}</div>
          {g.items.map((i) => <Link key={i.to} href={href(i.to)} className={`adm-link ${active(i.to) ? 'active' : ''}`}><Icon name={i.icon} size={18} /><span>{i.label}</span>{i.to === '/admin/settings' && setupLeft > 0 && <span className="adm-dot" title={t('adm.setup.left', { n: setupLeft })}>{setupLeft}</span>}</Link>)}
        </div>
      ))}
    </nav>
  );

  /** Carte de la personne connectée, en bas du menu : compte, préférences d'affichage et déconnexion. */
  const me = (
    <div className="adm-me">
      <Link href={href('/admin/profile')} className="adm-me-id" title={t('adm.profile.title')}>
        <span className="adm-avatar">{initials}</span>
        <span className="adm-me-txt"><b className="truncate">{[user.firstName, user.lastName].filter(Boolean).join(' ') || user.email}</b><span className="muted xs truncate">{user.email}</span></span>
      </Link>
      <div className="adm-me-actions">
        <Link href={`${href('/admin/settings')}#prefs`} className="adm-me-btn" title={t('adm.prefs.title')} aria-label={t('adm.prefs.title')}><Icon name="paint" size={18} /></Link>
        <button className="adm-me-btn danger" onClick={() => void signOut()} title={t('auth.signOut')} aria-label={t('auth.signOut')}><Icon name="logout" size={18} /></button>
      </div>
    </div>
  );

  return (
    <div className="adm">
      <header className="adm-top">
        <button className="hbtn adm-burger" onClick={() => setOpen(true)} aria-label={t('nav.menu')}><Icon name="menu" size={22} /></button>
        <Link href={href('/admin')} className="adm-logo"><Logo light={boot.settings.store.logoUrl} dark={boot.settings.store.logoDarkUrl} name={boot.settings.store.name} height={30} /><span className="badge badge-primary hide-mobile">Admin</span></Link>
        <div className="adm-top-end">
          <Link href={href('/')} className="adm-shop-btn" target="_blank" aria-label={t('adm.viewShop')}><Icon name="store" size={18} /><span>{t('adm.viewShop')}</span></Link>
          <Link href={href('/admin/profile')} className="adm-avatar adm-avatar-top" aria-label={t('adm.profile.title')} title={t('adm.profile.title')}>{initials}</Link>
        </div>
      </header>
      <aside className="adm-side"><div className="adm-side-scroll">{nav}</div>{me}</aside>
      {open && <><div className="scrim" onClick={() => setOpen(false)} /><div className="drawer left adm-drawer"><div className="drawer-head"><b>{boot.settings.store.name}</b><button className="btn btn-icon btn-sm btn-ghost" onClick={() => setOpen(false)} aria-label={t('common.close')}><Icon name="x" size={18} /></button></div><div className="drawer-body">{nav}<Link href={href('/')} className="adm-link" style={{ marginTop: 12 }}><Icon name="store" size={18} /><span>{t('adm.viewShop')}</span></Link></div>{me}</div></>}
      <main className="adm-main">
        <TfaTip />
        <SearchBar />
        {children}
      </main>
    </div>
  );
}

/** Recherche globale, juste au-dessus du contenu. Raccourci : « / » ou Ctrl+K. */
function SearchBar() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      const typing = el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
      if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing)) {
        e.preventDefault();
        box.current?.querySelector('input')?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  return (
    <div className="adm-searchbar" ref={box}>
      <AdminSearch />
      <kbd className="adm-kbd hide-mobile" aria-hidden="true">/</kbd>
    </div>
  );
}

/** Simple proposition (jamais obligatoire) d'activer la double authentification ; masquée 14 jours après « Plus tard ». */
function TfaTip() {
  const { t, href } = useI18n();
  const { user } = useSession();
  const [hide, setHide] = useState(true);
  useEffect(() => {
    try { const at = Number(localStorage.getItem('kls_tfa_later') || 0); setHide(Date.now() - at < 14 * 86_400_000); } catch { setHide(false); }
  }, []);
  if (hide || !user || user.twoFactorEnabled) return null;
  const later = () => { try { localStorage.setItem('kls_tfa_later', String(Date.now())); } catch { /* stockage indisponible */ } setHide(true); };
  return (
    <div className="tfa-tip rise" role="note">
      <span className="tfa-ic"><Icon name="shield" size={20} /></span>
      <div className="grow"><b>{t('adm.tfa.title')}</b><p className="muted small">{t('adm.tfa.text')}</p></div>
      <div className="tfa-act"><Link href={`${href('/admin/profile?tab=security')}`} className="btn btn-sm">{t('adm.tfa.cta')}</Link><button className="btn btn-ghost btn-sm" onClick={later}>{t('adm.tfa.later')}</button></div>
    </div>
  );
}
