'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { useBootstrapClient } from './BootstrapContext';
import { Icon } from './Icon';
import { accountGroups } from './accountNav';
import { initials } from '@/lib/format';

/** Compte dans l'en-tête (ordinateur) : « Se connecter » pour un visiteur ; pour un client, une pastille avec ses rubriques et la déconnexion. */
export function AccountMenu() {
  const { t, href } = useI18n();
  const { user, ready, logout } = useSession();
  const boot = useBootstrapClient();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const out = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', out); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', out); document.removeEventListener('keydown', esc); };
  }, []);

  if (user?.isStaff) return null;
  if (!user) {
    return ready
      ? <Link href={href('/login')} className="hdr-signin hdr-d"><Icon name="user" size={18} />{t('auth.signIn')}</Link>
      : <span className="hdr-d" style={{ width: 96 }} />;
  }
  const groups = accountGroups(t, boot, user);
  const go = () => setOpen(false);
  return (
    <div ref={ref} className="hdr-d" style={{ position: 'relative' }}>
      <button type="button" className="hdr-me" aria-haspopup="menu" aria-expanded={open} aria-label={t('nav.account')} onClick={() => setOpen((v) => !v)}>
        <span className="avatar sm">{initials(user.firstName, user.lastName)}</span>
        {!!user.unreadNotifications && <span className="count">{user.unreadNotifications > 9 ? '9+' : user.unreadNotifications}</span>}
      </button>
      {open && (
        <div className="menu-pop acc-pop" role="menu">
          <Link href={href('/account')} onClick={go} className="acc-pop-user">
            <span className="avatar">{initials(user.firstName, user.lastName)}</span>
            <span style={{ minWidth: 0 }}><b className="truncate" style={{ display: 'block' }}>{user.firstName} {user.lastName}</b><span className="muted xs truncate" style={{ display: 'block' }}>{user.email}</span></span>
          </Link>
          {groups.map((g) => (
            <div key={g.key}>
              <div className="acc-pop-grp">{g.title}</div>
              {g.items.map((i) => (
                <Link key={i.to} href={href(i.to)} onClick={go} role="menuitem"><Icon name={i.icon} size={17} />{i.label}{!!i.badge && <span className="acc-badge" style={{ marginLeft: 'auto' }}>{i.badge > 9 ? '9+' : i.badge}</span>}</Link>
              ))}
            </div>
          ))}
          <button type="button" role="menuitem" className="acc-pop-out" onClick={async () => { go(); await logout(); router.replace(href('/')); }}><Icon name="logout" size={17} />{t('auth.signOut')}</button>
        </div>
      )}
    </div>
  );
}
