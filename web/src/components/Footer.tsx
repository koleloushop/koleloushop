import Link from 'next/link';
import { Logo } from './Logo';
import { Newsletter } from './Newsletter';
import type { Bootstrap } from '@/lib/types';
import type { TFn } from '@/lib/translate';

export function Footer({ boot, lang, t }: { boot: Bootstrap; lang: string; t: TFn }) {
  const s = boot.settings.store;
  const p = (path: string) => `/${lang}${path}`;
  const socials = Object.entries(s.socials || {}).filter(([, v]) => v);
  return (
    <footer className="footer">
      <div className="container">
        <div className="foot-grid">
          <div className="col">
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
              {boot.menus.footer.map((m) => <li key={m.href}><Link href={p(m.href)}>{m.label}</Link></li>)}
              <li><Link href={p('/faq')}>{t('nav.faq')}</Link></li>
              <li><Link href={p('/track')}>{t('track.title')}</Link></li>
              <li><Link href={p('/contact')}>{t('nav.contact')}</Link></li>
            </ul>
          </div>
          <div className="col">
            <h4 style={{ margin: 0 }}>{t('footer.newsletter')}</h4>
            <Newsletter />
            <p className="hint">{t('footer.newsletterNote')}</p>
          </div>
        </div>
        <div className="legal">
          <span>© {new Date().getFullYear()} {s.legalName || s.name}</span>
          <span>{s.email}{s.phone ? ` · ${s.phone}` : ''}</span>
        </div>
      </div>
    </footer>
  );
}
