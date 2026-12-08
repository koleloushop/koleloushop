'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { useTheme } from '@/lib/theme';
import { Icon } from './Icon';
import { Logo } from './Logo';
import { deptPhoto } from './Visuals';
import type { Bootstrap, Category } from '@/lib/types';

export function MobileMenu({ boot, onClose }: { boot: Bootstrap; onClose: () => void }) {
  const { t, href, languages, locale, switchLocale } = useI18n();
  const { user } = useSession();
  const { mode, setMode } = useTheme();
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);

  const s = boot.settings.store;
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <aside className="drawer left" role="dialog" aria-modal="true" aria-label={t('nav.menu')} style={{ width: 'min(360px, 92vw)' }}>
        <div className="drawer-head">
          <Logo light={s.logoUrl} dark={s.logoDarkUrl} name={s.name} height={32} />
          <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose} aria-label={t('common.close')}><Icon name="x" size={18} /></button>
        </div>
        <div className="drawer-body col" style={{ gap: 6 }}>
          <Link href={href(user ? '/account' : '/login')} onClick={onClose} className="card-flat row" style={{ textDecoration: 'none', color: 'inherit' }}>
            <span className="avatar"><Icon name="user" size={22} /></span>
            <span className="grow"><b>{user ? `${user.firstName} ${user.lastName}` : t('auth.signIn')}</b><div className="muted small">{user ? user.email : t('auth.signUp')}</div></span>
            <Icon name="chev" size={18} />
          </Link>
          {user?.isStaff && (
            <Link href={href('/admin')} onClick={onClose} className="row" style={{ padding: '12px 8px', fontWeight: 800, color: 'var(--accent)' }}><Icon name="store" size={20} />{t('admin.title')}</Link>
          )}
          <h4 className="eyebrow" style={{ margin: '14px 4px 4px' }}>{t('nav.departments')}</h4>
          {boot.categories.map((c: Category) => (
            <div key={c.id}>
              <div className="row" style={{ borderRadius: 14, padding: '6px 8px' }}>
                <Link href={href(`/c/${c.slug}`)} onClick={onClose} className="row grow" style={{ color: 'var(--text)', fontWeight: 700, textDecoration: 'none' }}>
                  <span className="mm-thumb" style={{ background: c.color || 'var(--tint)' }}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={deptPhoto(c.icon, c.imageUrl)} alt="" loading="lazy" /></span>{c.name}
                </Link>
                {c.children.length > 0 && <button className="btn btn-ghost btn-icon btn-sm" aria-label={c.name} aria-expanded={open === c.id} onClick={() => setOpen(open === c.id ? null : c.id)}><Icon name={open === c.id ? 'up' : 'down'} size={18} /></button>}
              </div>
              {open === c.id && (
                <div className="col fade-in" style={{ paddingLeft: 58, gap: 2, paddingBottom: 6 }}>
                  {c.children.map((k) => <Link key={k.id} href={href(`/c/${k.slug}`)} onClick={onClose} style={{ color: 'var(--muted)', fontWeight: 600, padding: '7px 0' }}>{k.name}</Link>)}
                </div>
              )}
            </div>
          ))}
          <h4 className="eyebrow" style={{ margin: '14px 4px 4px' }}>{t('nav.help')}</h4>
          {boot.menus.footer.map((m) => <Link key={m.href} href={href(m.href)} onClick={onClose} style={{ color: 'var(--text)', fontWeight: 600, padding: '8px 4px' }}>{m.label}</Link>)}
          <Link href={href('/faq')} onClick={onClose} style={{ color: 'var(--text)', fontWeight: 600, padding: '8px 4px' }}>{t('nav.faq')}</Link>
          <Link href={href('/contact')} onClick={onClose} style={{ color: 'var(--text)', fontWeight: 600, padding: '8px 4px' }}>{t('nav.contact')}</Link>
        </div>
        <div className="drawer-foot col">
          <div className="tabs" role="radiogroup" aria-label={t('account.language')}>
            {languages.map((l) => <button key={l.code} role="radio" aria-checked={l.code === locale} className={`tab ${l.code === locale ? 'active' : ''}`} onClick={() => { onClose(); switchLocale(l.code); }}>{l.code.toUpperCase()}</button>)}
          </div>
          <div className="tabs" role="radiogroup" aria-label={t('account.theme')}>
            {(['light', 'dark', 'system'] as const).map((m) => <button key={m} role="radio" aria-checked={mode === m} className={`tab ${mode === m ? 'active' : ''}`} onClick={() => setMode(m)}>{t(`account.theme.${m}`)}</button>)}
          </div>
        </div>
      </aside>
    </>
  );
}
