'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { useBootstrapClient } from '@/components/BootstrapContext';
import { Icon } from '@/components/Icon';
import { initials } from '@/lib/format';

/** Coque de l'espace client : protège l'accès, menu latéral sur ordinateur, onglets défilants sur mobile. */
export default function AccountLayout({ children }: { children: ReactNode }) {
  const { t, href } = useI18n();
  const { user, ready, logout } = useSession();
  const boot = useBootstrapClient();
  const path = usePathname();
  const router = useRouter();

  // Onglets défilants sur mobile : l'onglet actif est ramené au centre (sans faire défiler la page)
  useEffect(() => {
    const el = document.querySelector<HTMLElement>('.acc-nav .acc-link.active');
    const nav = el?.parentElement;
    if (el && nav && nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: el.offsetLeft - (nav.clientWidth - el.clientWidth) / 2, behavior: 'smooth' });
  }, [path, ready, user]);

  useEffect(() => {
    if (ready && !user) router.replace(`${href('/login')}?next=${encodeURIComponent(path)}`);
  }, [ready, user, router, href, path]);

  if (!ready || !user) return <div className="container" style={{ paddingTop: 24 }}><div className="skeleton" style={{ height: 120, marginBottom: 14 }} /><div className="skeleton" style={{ height: 260 }} /></div>;

  const staff = !!user.isStaff;
  // Le personnel garde un espace compte sobre (profil, sécurité, notifications) : les achats, retours et adresses sont réservés aux clients.
  const items = staff ? [
    { to: '/account', icon: 'home', label: t('acc.nav.home'), exact: true },
    { to: '/account/notifications', icon: 'bell', label: t('account.notifications'), badge: user.unreadNotifications || 0 },
    { to: '/account/profile', icon: 'user', label: t('account.profile') },
    { to: '/account/security', icon: 'shield', label: t('account.security') },
  ] : [
    { to: '/account', icon: 'home', label: t('acc.nav.home'), exact: true },
    { to: '/account/orders', icon: 'bag', label: t('account.orders') },
    { to: '/account/payments', icon: 'dollar', label: t('pay.tx.title') },
    { to: '/account/returns', icon: 'return', label: t('account.returns') },
    { to: '/account/messages', icon: 'chat', label: t('account.messages') },
    { to: '/account/notifications', icon: 'bell', label: t('account.notifications'), badge: user.unreadNotifications || 0 },
    { to: '/account/addresses', icon: 'pin', label: t('account.addresses') },
    { to: '/account/profile', icon: 'user', label: t('account.profile') },
    { to: '/account/security', icon: 'shield', label: t('account.security') },
    ...(boot.features.loyalty ? [{ to: '/account/rewards', icon: 'gift', label: t('acc.nav.rewards') }] : []),
    { to: '/account/privacy', icon: 'lock', label: t('acc.nav.privacy') },
  ];
  const active = (to: string, exact?: boolean) => { const h = href(to); return exact ? path === h : path === h || path.startsWith(`${h}/`); };

  return (
    <div className="container acc">
      <aside className="acc-side">
        <div className="acc-user card">
          <span className="avatar">{initials(user.firstName, user.lastName)}</span>
          <div style={{ minWidth: 0 }}><b className="truncate" style={{ display: 'block' }}>{user.firstName} {user.lastName}</b><span className="muted xs truncate" style={{ display: 'block' }}>{user.email}</span></div>
        </div>
        <nav className="acc-nav" aria-label={t('nav.account')}>
          {staff && <Link href={href('/admin')} className="acc-link acc-admin"><Icon name="gear" size={19} /><span>{t('acc.nav.admin')}</span></Link>}
          {items.map((i) => (
            <Link key={i.to} href={href(i.to)} className={`acc-link ${active(i.to, i.exact) ? 'active' : ''}`} aria-current={active(i.to, i.exact) ? 'page' : undefined}>
              <Icon name={i.icon} size={19} /><span>{i.label}</span>
              {!!i.badge && <span className="acc-badge">{i.badge > 9 ? '9+' : i.badge}</span>}
            </Link>
          ))}
          <button className="acc-link acc-out hide-mobile" onClick={async () => { await logout(); router.replace(href('/')); }}><Icon name="logout" size={19} /><span>{t('auth.signOut')}</span></button>
        </nav>
      </aside>
      <section className="acc-main">{children}</section>
    </div>
  );
}
