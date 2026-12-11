'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { Icon } from './Icon';

/** Barre du bas (mobile) : Accueil · Rayons · Recherche · Favoris · Compte. Le personnel n'a ni favoris ni compte client : Administration à la place. */
export function BottomNav() {
  const { t, href } = useI18n();
  const { user } = useSession();
  const path = usePathname().replace(/^\/[a-z]{2}(?=\/|$)/, '') || '/';
  const items = [
    { to: '/', icon: 'home', label: t('nav.home'), on: path === '/' },
    { to: '/departments', icon: 'grid', label: t('nav.departments'), on: path.startsWith('/departments') || path.startsWith('/c/') },
    { to: '/search', icon: 'search', label: t('nav.search'), on: path.startsWith('/search') },
    ...(user?.isStaff
      ? [{ to: '/admin', icon: 'shield', label: t('bar.admin'), on: false }]
      : [
          { to: '/wishlist', icon: 'heart', label: t('nav.favorites'), on: path.startsWith('/wishlist') },
          { to: user ? '/account' : '/login', icon: 'user', label: t('nav.account'), on: path.startsWith('/account') || path.startsWith('/login') || path.startsWith('/register') },
        ]),
  ];
  return (
    <nav className="bottom-nav" aria-label="Menu">
      {items.map((i) => (
        <Link key={i.to} href={href(i.to)} className={i.on ? 'on' : ''} aria-current={i.on ? 'page' : undefined}>
          <Icon name={i.icon} size={23} />{i.label}
        </Link>
      ))}
    </nav>
  );
}
