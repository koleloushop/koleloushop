'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { Icon } from './Icon';
import { Logo } from './Logo';
import { deptPhoto } from './Visuals';
import { accountGroups } from './accountNav';
import { initials } from '@/lib/format';
import type { Bootstrap, Category } from '@/lib/types';

/**
 * Menu burger : le compte en premier (connexion / inscription pour un visiteur ; pour un client ses raccourcis,
 * toutes ses rubriques et la déconnexion), puis les rayons, l'aide et les préférences (langue, thème, notifications).
 */
export function MobileMenu({ boot, onClose }: { boot: Bootstrap; onClose: () => void }) {
  const { t, href } = useI18n();
  const { user, logout } = useSession();
  const router = useRouter();
  const [open, setOpen] = useState<string | null>(null);
  const [more, setMore] = useState(false);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', esc);
    return () => { document.body.style.overflow = prev; document.removeEventListener('keydown', esc); };
  }, [onClose]);

  const s = boot.settings.store;
  const staff = !!user?.isStaff;
  const customer = !!user && !staff;
  const groups = customer ? accountGroups(t, boot, user) : [];
  const unread = user?.unreadNotifications || 0;
  const signOut = async () => { onClose(); await logout(); router.replace(href('/')); };

  // Aide : liens du pied de page + FAQ et contact, sans doublon
  const help = [...boot.menus.footer.map((m) => ({ href: m.href, label: m.label })), { href: '/faq', label: t('nav.faq') }, { href: '/contact', label: t('nav.contact') }]
    .filter((m, i, a) => a.findIndex((x) => x.href === m.href) === i);

  const quick = [
    { to: '/account/orders', icon: 'bag', label: t('home.q.orders') },
    ...(boot.features.wishlist ? [{ to: '/wishlist', icon: 'heart', label: t('nav.favorites') }] : []),
    { to: '/account/messages', icon: 'chat', label: t('account.messages') },
    { to: '/account/notifications', icon: 'bell', label: t('account.notifications'), badge: unread },
  ];

  return (
    <>
      <div className="scrim" onClick={onClose} />
      <aside className="drawer left mm" role="dialog" aria-modal="true" aria-label={t('nav.menu')} style={{ width: 'min(380px, 92vw)' }}>
        <div className="drawer-head">
          <Logo light={s.logoUrl} dark={s.logoDarkUrl} name={s.name} height={32} />
          <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose} aria-label={t('common.close')}><Icon name="x" size={18} /></button>
        </div>

        <div className="drawer-body col" style={{ gap: 6 }}>
          {!user && (
            <div className="mm-guest pop-in">
              <span className="mm-guest-ico"><Icon name="user" size={22} /></span>
              <div><b>{t('menu.hello')}</b><p className="muted small">{t('menu.guestText')}</p></div>
              <div className="mm-guest-btns">
                <Link href={href('/login')} onClick={onClose} className="btn btn-block">{t('auth.signIn')}</Link>
                <Link href={href('/register')} onClick={onClose} className="btn btn-soft btn-block">{t('auth.signUp')}</Link>
              </div>
            </div>
          )}

          {staff && (
            <Link href={href('/admin')} onClick={onClose} className="mm-user pop-in">
              <span className="avatar">{initials(user!.firstName, user!.lastName)}</span>
              <span className="grow" style={{ minWidth: 0 }}><b className="truncate" style={{ display: 'block' }}>{user!.firstName} {user!.lastName}</b><span className="muted small">{t('menu.adminSub')}</span></span>
              <Icon name="shield" size={18} />
            </Link>
          )}

          {customer && (
            <>
              <Link href={href('/account')} onClick={onClose} className="mm-user pop-in">
                <span className="avatar">{initials(user!.firstName, user!.lastName)}</span>
                <span className="grow" style={{ minWidth: 0 }}><b className="truncate" style={{ display: 'block' }}>{user!.firstName} {user!.lastName}</b><span className="muted small truncate" style={{ display: 'block' }}>{user!.email}</span></span>
                <span className="mm-user-go">{t('menu.seeAccount')}<Icon name="chev" size={15} /></span>
              </Link>
              <div className="mm-quick">
                {quick.map((q, i) => (
                  <Link key={q.to} href={href(q.to)} onClick={onClose} className="mm-q rise" style={{ ['--i' as string]: i }}>
                    <Icon name={q.icon} size={21} /><span>{q.label}</span>
                    {!!q.badge && <i className="acc-badge">{q.badge > 9 ? '9+' : q.badge}</i>}
                  </Link>
                ))}
              </div>
              <button type="button" className="mm-toggle" aria-expanded={more} onClick={() => setMore((v) => !v)}>
                <Icon name="user" size={18} /><span className="grow">{t('menu.myAccount')}</span><Icon name={more ? 'up' : 'down'} size={18} />
              </button>
              {more && (
                <div className="mm-acc fade-in">
                  {groups.map((g) => (
                    <div key={g.key}>
                      <div className="mm-grp">{g.title}</div>
                      {g.items.map((i) => (
                        <Link key={i.to} href={href(i.to)} onClick={onClose} className="mm-row"><Icon name={i.icon} size={18} /><span className="grow">{i.label}</span>{!!i.badge && <i className="acc-badge">{i.badge > 9 ? '9+' : i.badge}</i>}<Icon name="chev" size={15} /></Link>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </>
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
          {help.map((m) => <Link key={m.href} href={href(m.href)} onClick={onClose} style={{ color: 'var(--text)', fontWeight: 600, padding: '8px 4px' }}>{m.label}</Link>)}

          {!staff && (
            <>
              <h4 className="eyebrow" style={{ margin: '14px 4px 4px' }}>{t('menu.settings')}</h4>
              <Link href={href(customer ? '/account/preferences' : '/preferences')} onClick={onClose} className="mm-row mm-prefs">
                <span className="fiche-icon"><Icon name="gear" size={18} /></span>
                <span className="grow"><b className="small">{t('menu.prefs')}</b><span className="muted xs" style={{ display: 'block' }}>{t('menu.prefsSub')}</span></span>
                <Icon name="chev" size={15} />
              </Link>
            </>
          )}
        </div>

        {user && (
          <div className="drawer-foot">
            <button type="button" className="mm-out" onClick={() => void signOut()}><Icon name="logout" size={18} />{t('auth.signOut')}</button>
          </div>
        )}
      </aside>
    </>
  );
}
