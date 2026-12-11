'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { useCart } from '@/lib/cart';
import { useSession } from '@/lib/session';
import { Icon } from './Icon';
import { Logo } from './Logo';
import { SearchBox } from './SearchBox';
import { LangMenu } from './LangMenu';
import { ThemeToggle } from './ThemeToggle';
import { MobileMenu } from './MobileMenu';
import type { Bootstrap } from '@/lib/types';

export function Header({ boot }: { boot: Bootstrap }) {
  const { t, href, money } = useI18n();
  const { count, setOpen } = useCart();
  const { user } = useSession();
  const pathname = usePathname();
  const [menu, setMenu] = useState(false);
  const s = boot.settings;
  const bar = s.shipping.freeShippingBarCents;
  const isHome = pathname.replace(/^\/[a-z]{2}/, '') === '';

  return (
    <>
      {bar > 0 && <div className="announce">{t('announce.free', { amount: money(bar) })}</div>}
      <header className="hdr">
        <div className="container">
          <div className="hdr-main">
            <button className="hbtn burger only-mobile" aria-label={t('nav.menu')} onClick={() => setMenu(true)}><Icon name="menu" size={26} stroke={2.2} /></button>
            <Link href={href('/')} className="logo" aria-label={s.store.name}>
              <Logo light={s.store.logoUrl} dark={s.store.logoDarkUrl} name={s.store.name} />
            </Link>
            <div className="hdr-search hide-mobile"><SearchBox /></div>
            <div className="hdr-actions">
              <div className="hdr-d"><LangMenu /></div>
              <div className="hdr-d"><ThemeToggle /></div>
              {boot.features.wishlist && !user?.isStaff && <Link href={href('/wishlist')} className="hbtn hdr-d" aria-label={t('nav.favorites')} title={t('nav.favorites')}><Icon name="heart" size={22} /></Link>}
              {user?.isStaff && <Link href={href('/admin')} className="hbtn-admin"><Icon name="shield" size={17} />{t('bar.admin')}</Link>}
              {!user?.isStaff && <Link href={href(user ? '/account' : '/login')} className="hbtn hdr-d" aria-label={t('nav.account')} title={t('nav.account')}><Icon name="user" size={22} /></Link>}
              <button className="hbtn" aria-label={t('nav.cart')} onClick={() => setOpen(true)}>
                <Icon name="bag" size={22} />
                {count > 0 && <span key={count} className="count bump">{count > 99 ? '99+' : count}</span>}
              </button>
            </div>
          </div>
          <div className="hdr-search-m"><SearchBox /></div>
        </div>
        <nav className="navrow" aria-label={t('nav.departments')}>
          <div className="container">
            <ul>
              {boot.menus.main.map((m) => {
                const target = href(m.href);
                return <li key={m.href}><Link href={target} className={pathname === target || pathname.startsWith(`${target}/`) ? 'on' : ''}>{m.label}</Link></li>;
              })}
            </ul>
          </div>
        </nav>
      </header>
      {menu && <MobileMenu boot={boot} onClose={() => setMenu(false)} />}
      {isHome && null}
    </>
  );
}
