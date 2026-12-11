'use client';
import Link from 'next/link';
import { patch, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { useTheme, type ThemeMode } from '@/lib/theme';
import { usePwa } from '@/lib/pwa';
import { useToast } from '@/lib/toast';
import { Icon } from './Icon';
import { InstallButton } from './InstallPrompt';
import { NotificationPrefs } from './NotificationPrefs';
import type { User } from '@/lib/types';

const FLAG: Record<string, string> = { fr: 'FR', en: 'EN', es: 'ES' };
const MODES: { mode: ThemeMode; icon: string }[] = [{ mode: 'light', icon: 'sun' }, { mode: 'dark', icon: 'moon' }, { mode: 'system', icon: 'gear' }];

/**
 * Préférences : langue, apparence, unités, notifications, raccourcis du compte.
 * Un visiteur règle langue et apparence (gardées sur l'appareil) ; un client les retrouve sur tous ses appareils.
 */
export function PreferencesPanel() {
  const { t, href, languages, locale, switchLocale } = useI18n();
  const { user, setUser } = useSession();
  const { mode, setMode } = useTheme();
  const toast = useToast();
  const pwa = usePwa();
  const customer = !!user && !user.isStaff;

  const save = async (body: Partial<User>) => {
    if (!customer || !user) return;
    try { const next = await patch<User>('/me', body); setUser({ ...user, ...next }); toast.ok(t('pref.saved')); } catch (e) { toast.error(errorText(e)); }
  };
  const pickLocale = async (code: string) => {
    if (code === locale) return;
    if (customer) await save({ locale: code });
    switchLocale(code);
  };
  const pickTheme = (m: ThemeMode) => { setMode(m); void save({ theme: m }); };
  const unit = user?.unitSystem || 'imperial';

  const shortcuts = [
    { to: '/account/security', icon: 'key', title: t('pref.password'), sub: t('pref.passwordSub') },
    { to: '/account/profile', icon: 'user', title: t('pref.details'), sub: t('pref.detailsSub') },
    { to: '/account/addresses', icon: 'pin', title: t('pref.addresses'), sub: t('pref.addressesSub') },
    { to: '/account/privacy', icon: 'lock', title: t('pref.privacy'), sub: t('pref.privacySub') },
  ];

  return (
    <div className="stack pref">
      <div className="acc-hero card pop-in">
        <div><div className="eyebrow">{t('menu.settings')}</div><h1>{t('pref.title')}</h1><p className="muted">{t('pref.lead')}</p></div>
        <Icon name="gear" size={60} className="float acc-hero-ico" />
      </div>

      {!customer && (
        <div className="alert alert-info"><Icon name="info" size={18} /><span>{t('pref.guest')} <Link href={href('/login')} style={{ fontWeight: 800 }}>{t('auth.signIn')}</Link></span></div>
      )}

      <section className="card pref-sec rise">
        <header><span className="fiche-icon"><Icon name="globe" size={20} /></span><div><h2>{t('pref.language')}</h2><p className="muted xs">{t('pref.languageHint')}</p></div></header>
        <div className="pref-opts three" role="radiogroup" aria-label={t('pref.language')}>
          {languages.map((l) => (
            <button key={l.code} type="button" role="radio" aria-checked={l.code === locale} className={`pref-opt pref-lang ${l.code === locale ? 'on' : ''}`} onClick={() => void pickLocale(l.code)}>
              <span className="pref-flag">{FLAG[l.code] || l.code.toUpperCase()}</span><b>{l.name}</b>
              {l.code === locale && <Icon name="check" size={16} className="pref-check" />}
            </button>
          ))}
        </div>
      </section>

      <section className="card pref-sec rise" style={{ animationDelay: '50ms' }}>
        <header><span className="fiche-icon"><Icon name="sun" size={20} /></span><div><h2>{t('pref.theme')}</h2><p className="muted xs">{t('pref.themeHint')}</p></div></header>
        <div className="pref-opts three" role="radiogroup" aria-label={t('pref.theme')}>
          {MODES.map((m) => (
            <button key={m.mode} type="button" role="radio" aria-checked={mode === m.mode} className={`pref-opt pref-theme ${m.mode} ${mode === m.mode ? 'on' : ''}`} onClick={() => pickTheme(m.mode)}>
              <span className="pref-swatch" aria-hidden><i /><i /><i /></span><b><Icon name={m.icon} size={15} /> {t(`account.theme.${m.mode}`)}</b>
              {mode === m.mode && <Icon name="check" size={16} className="pref-check" />}
            </button>
          ))}
        </div>
      </section>

      {customer && (
        <section className="card pref-sec rise" style={{ animationDelay: '100ms' }}>
          <header><span className="fiche-icon"><Icon name="layers" size={20} /></span><div><h2>{t('pref.units')}</h2><p className="muted xs">{t('pref.unitsHint')}</p></div></header>
          <div className="pref-opts" role="radiogroup" aria-label={t('pref.units')}>
            {(['imperial', 'metric'] as const).map((u) => (
              <button key={u} type="button" role="radio" aria-checked={unit === u} className={`pref-opt ${unit === u ? 'on' : ''}`} onClick={() => void save({ unitSystem: u })}>
                <b>{t(`acc.profile.${u}`)}</b>{unit === u && <Icon name="check" size={16} className="pref-check" />}
              </button>
            ))}
          </div>
        </section>
      )}

      {customer && (
        <section className="pref-sec rise" style={{ animationDelay: '150ms' }}>
          <header style={{ padding: '0 4px' }}><span className="fiche-icon"><Icon name="bell" size={20} /></span><div><h2>{t('pref.notif')}</h2><p className="muted xs">{t('pref.notifHint')}</p></div></header>
          <NotificationPrefs />
        </section>
      )}

 {pwa.installable && <section className="card pref-sec rise" style={{ animationDelay: '200ms' }}>
        <header><span className="fiche-icon"><Icon name="download" size={20} /></span><div><h2>{t('pref.app')}</h2><p className="muted xs">{t('pref.appHint')}</p></div></header>
        <div><InstallButton className="btn btn-soft btn-sm" /></div>
      </section>}

      {customer && (
        <div>
          <h2 className="eyebrow" style={{ margin: '4px 4px 8px' }}>{t('pref.shortcuts')}</h2>
          <div className="pref-links">
            {shortcuts.map((x, i) => (
              <Link key={x.to} href={href(x.to)} className="pref-link lift rise" style={{ animationDelay: `${i * 40}ms` }}>
                <span className="fiche-icon"><Icon name={x.icon} size={19} /></span>
                <span className="grow" style={{ minWidth: 0 }}><b className="small">{x.title}</b><span className="muted xs" style={{ display: 'block' }}>{x.sub}</span></span>
                <Icon name="chev" size={17} />
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
