'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { post, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { useToast } from '@/lib/toast';
import { safeNext } from '@/lib/next';
import { AuthCard, AuthInput, CodeInput } from '@/components/AuthCard';
import { SocialButtons, useSocialConfig, type SocialNames, type SocialProvider } from '@/components/SocialSignIn';
import type { User } from '@/lib/types';
import { Icon } from '@/components/Icon';

function strength(p: string): number {
  let s = 0;
  if (p.length >= 8) s++;
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++;
  if (/\d/.test(p)) s++;
  if (/[^A-Za-z0-9]/.test(p) || p.length >= 14) s++;
  return s;
}

function RegisterForm() {
  const { t, href, locale } = useI18n();
  const { adopt } = useSession();
  const toast = useToast();
  const router = useRouter();
  const sp = useSearchParams();
  const next = safeNext(sp.get('next'), href('/account'));
  const [step, setStep] = useState<'form' | 'code'>('form');
  const [f, setF] = useState({ firstName: '', lastName: '', email: '', phone: '', password: '', marketing: false });
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const score = strength(f.password);
  const socialCfg = useSocialConfig();

  /** Inscription en un geste avec Google ou Apple (le backend crée le compte, e-mail déjà vérifié). */
  const withSocial = async (provider: SocialProvider, idToken: string, names?: SocialNames) => {
    setBusy(true); setError('');
    try {
      const r = await post<{ accessToken?: string; twoFactorRequired?: boolean; user?: User }>(`/auth/oauth/${provider}`, { idToken, ...names, locale }, { auth: false });
      if (r.twoFactorRequired) { toast.ok(t('auth.social2faLogin')); router.replace(`${href('/login')}?next=${encodeURIComponent(next)}`); return; }
      if (r.accessToken) { await adopt({ accessToken: r.accessToken, user: r.user }, provider); router.replace(next); }
    } catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await post('/auth/register', { email: f.email.trim(), password: f.password, firstName: f.firstName, lastName: f.lastName, phone: f.phone || undefined, locale, marketingEmail: f.marketing, referralCode: sp.get('ref') || undefined }, { auth: false });
      setStep('code');
    } catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  };
  const verify = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setBusy(true); setError('');
    try {
      const r = await post<{ accessToken: string }>('/auth/verify-email', { email: f.email.trim(), code }, { auth: false });
      await adopt(r);
      router.replace(next);
    } catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  };
  const resend = async () => { try { await post('/auth/resend-code', { email: f.email.trim() }, { auth: false }); toast.ok(t('auth.codeSent')); } catch (err) { toast.error(errorText(err)); } };

  if (step === 'code') {
    return (
      <AuthCard title={t('auth.verifyTitle')} subtitle={t('auth.verifySub', { email: f.email })} icon="mail">
        <form className="auth-form" onSubmit={verify}>
          <CodeInput value={code} onChange={setCode} />
          {error && <div className="alert alert-danger" role="alert"><Icon name="alert" size={18} />{error}</div>}
          <button className="btn btn-lg btn-block auth-submit" disabled={busy || code.length < 6}>{busy ? <span className="spinner" /> : t('auth.verify')}</button>
          <button type="button" className="link-btn" onClick={resend}>{t('auth.resend')}</button>
        </form>
      </AuthCard>
    );
  }

  return (
    <AuthCard title={t('auth.createTitle')} subtitle={t('auth.createSub')} icon="sparkles">
      {(socialCfg.google || socialCfg.apple) && (
        <>
          <SocialButtons onToken={(p, token, names) => void withSocial(p, token, names)} onError={() => setError(t('auth.socialFailed'))} />
          <div className="auth-or"><span>{t('auth.or')}</span></div>
        </>
      )}
      <form className="auth-form" onSubmit={submit}>
        <div className="auth-pair">
          <AuthInput icon="user" label={t('address.firstName')} required value={f.firstName} onChange={set('firstName')} autoComplete="given-name" />
          <AuthInput icon="user" label={t('address.lastName')} required value={f.lastName} onChange={set('lastName')} autoComplete="family-name" />
        </div>
        <AuthInput icon="mail" label={t('auth.email')} type="email" inputMode="email" required value={f.email} onChange={set('email')} autoComplete="email" />
        <AuthInput icon="phone" label={`${t('address.phone')} (${t('common.optional')})`} type="tel" value={f.phone} onChange={set('phone')} autoComplete="tel" />
        <div>
          <AuthInput icon="lock" label={t('auth.password')} type="password" required minLength={8} value={f.password} onChange={set('password')} autoComplete="new-password" />
          <div className="auth-strength" aria-hidden="true"><i key={score} style={{ width: `${Math.max(score, f.password ? 1 : 0) * 25}%`, background: score < 2 ? 'var(--danger)' : score < 3 ? 'var(--warn)' : 'var(--ok)' }} /></div>
          <span className="hint">{t('auth.passwordHint')}</span>
        </div>
        <label className="check small"><input type="checkbox" checked={f.marketing} onChange={set('marketing')} />{t('auth.marketing')}</label>
        {error && <div className="alert alert-danger" role="alert"><Icon name="alert" size={18} />{error}</div>}
        <button className="btn btn-lg btn-block auth-submit" disabled={busy}>{busy ? <span className="spinner" /> : <>{t('auth.signUp')}<Icon name="chev" size={18} /></>}</button>
      </form>
      <p className="auth-foot">{t('auth.haveAccount')} <Link href={href('/login')}>{t('auth.signIn')}</Link></p>
    </AuthCard>
  );
}
export default function RegisterPage() { return <Suspense fallback={null}><RegisterForm /></Suspense>; }
