'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { Icon } from './Icon';

interface Shortcut { to: string; icon: string; label: string; perm: string; strong?: boolean }

const KEY = 'kls_adminbar_off';
const read = () => { try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; } };
const write = (on: boolean) => { try { if (on) sessionStorage.setItem(KEY, '1'); else sessionStorage.removeItem(KEY); } catch { /* stockage indisponible */ } };

/**
 * Barre « Mode administrateur » visible uniquement par l'équipe, sur la boutique :
 * ordinateur → bandeau en haut ; mobile → petit bouton flottant qui déploie les raccourcis
 * et se retire pendant le défilement pour ne rien cacher.
 */
export function AdminBar() {
  const { t, href } = useI18n();
  const { user, can } = useSession();
  const [off, setOff] = useState(false);
  const [open, setOpen] = useState(false);
  const [away, setAway] = useState(false);
  useEffect(() => { setOff(read()); }, []);

  // Mobile : le bouton flottant s'efface quand on fait défiler vers le bas (il ne masque plus les cartes)
  // et revient dès qu'on remonte ou qu'on arrive en bas de page.
  useEffect(() => {
    let last = window.scrollY;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = window.scrollY;
        const bottom = window.innerHeight + y >= document.documentElement.scrollHeight - 40;
        if (Math.abs(y - last) > 6) { setAway(y > last && y > 120 && !bottom); last = y; }
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, []);

  if (!user?.isStaff) return null;

  const all: Shortcut[] = [
    { to: '/admin', icon: 'home', label: t('bar.dashboard'), perm: 'dashboard.read', strong: true },
    { to: '/admin/products/new', icon: 'plus', label: t('bar.newProduct'), perm: 'catalog.write', strong: true },
    { to: '/admin/products?express=1', icon: 'sparkles', label: t('bar.express'), perm: 'catalog.write' },
    { to: '/admin/categories', icon: 'grid', label: t('bar.categories'), perm: 'catalog.read' },
    { to: '/admin/orders', icon: 'bag', label: t('bar.orders'), perm: 'orders.read' },
    { to: '/admin/settings', icon: 'gear', label: t('bar.settings'), perm: 'settings.manage' },
  ];
  const items = all.filter((i) => can(i.perm));
  const hide = () => { write(true); setOff(true); setOpen(false); };
  const show = () => { write(false); setOff(false); };

  if (off) {
    return <button className="abar-peek" onClick={show} aria-label={t('bar.show')}><Icon name="shield" size={18} /><span>{t('bar.admin')}</span></button>;
  }

  return (
    <>
      {/* Ordinateur : bandeau */}
      <div className="abar hide-mobile" role="region" aria-label={t('bar.title')}>
        <div className="container abar-in">
          <span className="abar-tag"><Icon name="shield" size={16} />{t('bar.title')}</span>
          <div className="abar-list">
            {items.map((i) => <Link key={i.to} href={href(i.to)} className={`abar-btn ${i.strong ? 'strong' : ''}`}><Icon name={i.icon} size={15} />{i.label}</Link>)}
          </div>
          <button className="abar-x" onClick={hide} aria-label={t('bar.hide')} title={t('bar.hide')}><Icon name="x" size={16} /></button>
        </div>
      </div>

      {/* Mobile : bouton flottant */}
      <div className={`afab only-mobile ${away && !open ? 'away' : ''}`}>
        {open && <div className="afab-scrim" onClick={() => setOpen(false)} />}
        {open && (
          <div className="afab-menu" role="menu">
            {[...items].reverse().map((i, n) => (
              <Link key={i.to} href={href(i.to)} onClick={() => setOpen(false)} className={`afab-item ${i.strong ? 'strong' : ''}`} style={{ animationDelay: `${n * 40}ms` }} role="menuitem">
                <span>{i.label}</span><i><Icon name={i.icon} size={19} /></i>
              </Link>
            ))}
            <button className="afab-item" onClick={hide} style={{ animationDelay: `${items.length * 40}ms` }}><span>{t('bar.hide')}</span><i><Icon name="x" size={19} /></i></button>
          </div>
        )}
        <button className={`afab-btn ${open ? 'open' : ''}`} onClick={() => setOpen(!open)} aria-expanded={open} aria-label={t('bar.title')}>
          <Icon name={open ? 'x' : 'shield'} size={24} />
        </button>
      </div>
    </>
  );
}
