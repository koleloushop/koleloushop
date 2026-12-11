'use client';
import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { Logo } from './Logo';
import { Icon } from './Icon';
import { useBootstrapClient } from './BootstrapContext';
import { useI18n } from '@/lib/i18n';

/**
 * Cadre des pages de compte (connexion, inscription, mot de passe…).
 * Mobile : pas de carte ni de logo en double (l'en-tête l'affiche déjà), une pastille animée,
 * tout tient dans l'écran sans défiler. Ordinateur : carte flottante avec le logo.
 */
export function AuthCard({ title, subtitle, icon = 'user', solo = false, children }: { title: string; subtitle?: string; icon?: string; /** page sans en-tête de boutique (administration) : le logo reste affiché sur mobile */ solo?: boolean; children: ReactNode }) {
  const boot = useBootstrapClient();
  const s = boot.settings.store;
  return (
    <div className="container">
      <div className={`auth-wrap ${solo ? 'auth-solo' : ''}`}>
        <div className="auth-glow" aria-hidden="true" />
        <div className="auth-card">
          <div className="auth-logo"><Logo light={s.logoUrl} dark={s.logoDarkUrl} name={s.name} height={38} /></div>
          <div className="auth-head">
            <span className="auth-badge" aria-hidden="true"><Icon name={icon} size={24} /></span>
            <h1 className="auth-title">{title}</h1>
            {subtitle && <p className="auth-sub">{subtitle}</p>}
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

/**
 * Champ moderne : icône à gauche, étiquette qui flotte au-dessus de la saisie,
 * bouton œil pour les mots de passe. Compact (54 px) et lisible au pouce.
 */
export function AuthInput({ icon, label, type = 'text', ...rest }: { icon: string; label: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  const { t } = useI18n();
  const [show, setShow] = useState(false);
  const secret = type === 'password';
  return (
    <div className={`fl ${secret ? 'fl-secret' : ''}`}>
      <span className="fl-ico" aria-hidden="true"><Icon name={icon} size={18} /></span>
      <input id={id} className="fl-input" type={secret && show ? 'text' : type} placeholder=" " {...rest} />
      <label htmlFor={id} className="fl-label">{label}</label>
      {secret && (
        <button type="button" className={`fl-eye ${show ? 'on' : ''}`} onClick={() => setShow(!show)} aria-label={t('auth.showPassword')} aria-pressed={show}>
          <Icon name="eye" size={18} />
        </button>
      )}
    </div>
  );
}

export function CodeInput({ value, onChange, length = 6 }: { value: string; onChange: (v: string) => void; length?: number }) {
  const chars = value.padEnd(length, ' ').split('').slice(0, length);
  const refs: (HTMLInputElement | null)[] = [];
  const setAt = (i: number, ch: string) => {
    const next = value.padEnd(length, ' ').split('');
    next[i] = ch || ' ';
    onChange(next.join('').trimEnd());
  };
  return (
    <div className="otp" onPaste={(e) => { const t = e.clipboardData.getData('text').replace(/\s/g, '').slice(0, length); if (t) { e.preventDefault(); onChange(t); refs[Math.min(t.length, length - 1)]?.focus(); } }}>
      {chars.map((c, i) => (
        <input key={i} ref={(el) => { refs[i] = el; }} inputMode="numeric" autoComplete={i === 0 ? 'one-time-code' : 'off'} maxLength={1} value={c.trim()} aria-label={`${i + 1}`}
          onChange={(e) => { const v = e.target.value.slice(-1); setAt(i, v); if (v && i < length - 1) refs[i + 1]?.focus(); }}
          onKeyDown={(e) => { if (e.key === 'Backspace' && !chars[i].trim() && i > 0) refs[i - 1]?.focus(); }} />
      ))}
    </div>
  );
}
