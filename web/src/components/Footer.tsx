import Link from 'next/link';
import { Logo } from './Logo';
import { Newsletter } from './Newsletter';
import { InstallButton } from './InstallPrompt';
import type { Bootstrap } from '@/lib/types';
import type { TFn } from '@/lib/translate';

export function Footer({ boot, lang, t }: { boot: Bootstrap; lang: string; t: TFn }) {
  const s = boot.settings.store;
  const p = (path: string) => `/${lang}${path}`;
  const socials = Object.entries(s.socials || {}).filter(([, v]) => v);
  // Liens d'aide : menu « pied de page » de l'admin, complété sans doublon (FAQ, suivi, contact).
  const known = new Set(boot.menus.footer.map((m) => m.href.replace(/\/$/, '')));
  const extra = [{ href: '/faq', label: t('nav.faq') }, { href: '/track', label: t('track.title') }, { href: '/contact', label: t('nav.contact') }].filter((x) => !known.has(x.href));
  return (
    <footer className="footer">
      <div className="container">
        <div className="foot-grid">
          <div className="col foot-brand">
            <Logo light={s.logoUrl} dark={s.logoDarkUrl} name={s.name} height={36} />
            <p className="muted small" style={{ maxWidth: 320 }}>{t('footer.tagline')}</p>
            {socials.length > 0 && (
              <div className="row-wrap">
                {socials.map(([k, v]) => <a key={k} className="badge badge-primary" href={k === 'whatsapp' && !/^https?:/.test(v) ? `https://wa.me/${v.replace(/\D/g, '')}` : v} target="_blank" rel="noopener noreferrer">{k}</a>)}
              </div>
            )}
          </div>
          <div>
            <h4>{t('nav.departments')}</h4>
            <ul>{boot.menus.main.slice(0, 6).map((m) => <li key={m.href}><Link href={p(m.href)}>{m.label}</Link></li>)}</ul>
          </div>
          <div>
            <h4>{t('nav.help')}</h4>
            <ul>
              {[...boot.menus.footer, ...extra].map((m) => <li key={m.href}><Link href={p(m.href)}>{m.label}</Link></li>)}
            </ul>
          </div>
          <div className="col foot-news">
            <h4 style={{ margin: 0 }}>{t('footer.newsletter')}</h4>
            <Newsletter />
            <p className="hint">{t('footer.newsletterNote')}</p>
            <InstallButton />
          </div>
        </div>
        <div className="legal">
          <span>© {new Date().getFullYear()} {s.legalName || s.name}</span>
          <span className="foot-contact">
            {s.email && <a href={`mailto:${s.email}`}>{s.email}</a>}
            {s.phone && <a href={`tel:${s.phone.replace(/[^+\d]/g, '')}`}>{s.phone}</a>}
            {s.postalAddress && <span>{s.postalAddress}</span>}
          </span>
        </div>
      </div>
    </footer>
  );
}
