'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { useBootstrapClient } from '@/components/BootstrapContext';
import { Icon } from '@/components/Icon';
import { initials } from '@/lib/format';
import { accountGroups } from '@/components/accountNav';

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

  // Séparation stricte : le personnel n'a pas d'espace client, son profil vit dans l'administration.
  const staff = !!user?.isStaff;
  useEffect(() => {
    if (!ready) return;
    if (!user) { router.replace(`${href('/login')}?next=${encodeURIComponent(path)}`); return; }
    if (staff) {
      const m = /\/account\/(security|notifications)\/?$/.exec(path);
      router.replace(href(m ? `/admin/profile?tab=${m[1]}` : '/admin/profile'));
    }
  }, [ready, user, staff, router, href, path]);

  if (!ready || !user || staff) return <div className="container" style={{ paddingTop: 24 }}><div className="skeleton" style={{ height: 120, marginBottom: 14 }} /><div className="skeleton" style={{ height: 260 }} /></div>;

  const groups = accountGroups(t, boot, user);
  const active = (to: string, exact?: boolean) => { const h = href(to); return exact ? path === h : path === h || path.startsWith(`${h}/`); };

  return (
    <div className="container acc">
      <aside className="acc-side">
        <div className="acc-user card">
          <span className="avatar">{initials(user.firstName, user.lastName)}</span>
          <div style={{ minWidth: 0 }}><b className="truncate" style={{ display: 'block' }}>{user.firstName} {user.lastName}</b><span className="muted xs truncate" style={{ display: 'block' }}>{user.email}</span></div>
        </div>
        <nav className="acc-nav" aria-label={t('nav.account')}>
          <Link href={href('/account')} className={`acc-link ${active('/account', true) ? 'active' : ''}`} aria-current={active('/account', true) ? 'page' : undefined}><Icon name="home" size={19} /><span>{t('acc.nav.home')}</span></Link>
          {groups.map((g) => (
            <div key={g.key} className="acc-grp" role="group" aria-label={g.title}>
              <span className="acc-grp-title">{g.title}</span>
              {g.items.map((i) => (
                <Link key={i.to} href={href(i.to)} className={`acc-link ${active(i.to) ? 'active' : ''}`} aria-current={active(i.to) ? 'page' : undefined}>
                  <Icon name={i.icon} size={19} /><span>{i.label}</span>
                  {!!i.badge && <span className="acc-badge">{i.badge > 9 ? '9+' : i.badge}</span>}
                </Link>
              ))}
            </div>
          ))}
          <button className="acc-link acc-out hide-mobile" onClick={async () => { await logout(); router.replace(href('/')); }}><Icon name="logout" size={19} /><span>{t('auth.signOut')}</span></button>
        </nav>
      </aside>
      <section className="acc-main">{children}</section>
    </div>
  );
}
