'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { post, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { useToast } from '@/lib/toast';
import { safeNext } from '@/lib/next';
import { AuthCard, CodeInput } from '@/components/AuthCard';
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
      <AuthCard title={t('auth.verifyTitle')} subtitle={t('auth.verifySub', { email: f.email })}>
        <form className="col" onSubmit={verify}>
          <CodeInput value={code} onChange={setCode} />
          {error && <div className="alert alert-danger" role="alert"><Icon name="alert" size={18} />{error}</div>}
          <button className="btn btn-lg btn-block" disabled={busy || code.length < 6}>{busy ? <span className="spinner" /> : t('auth.verify')}</button>
          <button type="button" className="link-btn" onClick={resend}>{t('auth.resend')}</button>
        </form>
      </AuthCard>
    );
  }

  return (
    <AuthCard title={t('auth.createTitle')} subtitle={t('auth.createSub')}>
      <form className="col" onSubmit={submit}>
        <div className="form-grid cols-2">
          <div className="field"><label>{t('address.firstName')}</label><input className="input" required value={f.firstName} onChange={set('firstName')} autoComplete="given-name" /></div>
          <div className="field"><label>{t('address.lastName')}</label><input className="input" required value={f.lastName} onChange={set('lastName')} autoComplete="family-name" /></div>
        </div>
        <div className="field"><label>{t('auth.email')}</label><input className="input" type="email" required value={f.email} onChange={set('email')} autoComplete="email" /></div>
        <div className="field"><label>{t('address.phone')} <span className="muted">({t('common.optional')})</span></label><input className="input" type="tel" value={f.phone} onChange={set('phone')} autoComplete="tel" /></div>
        <div className="field">
          <label>{t('auth.password')}</label>
          <input className="input" type="password" required minLength={8} value={f.password} onChange={set('password')} autoComplete="new-password" />
          <div className="progress" aria-hidden="true" style={{ height: 6 }}><i key={score} style={{ width: `${score * 25}%`, background: score < 2 ? 'var(--danger)' : score < 3 ? 'var(--warn)' : 'var(--ok)' }} /></div>
          <span className="hint">{t('auth.passwordHint')}</span>
        </div>
        <label className="check"><input type="checkbox" checked={f.marketing} onChange={set('marketing')} />{t('auth.marketing')}</label>
        {error && <div className="alert alert-danger" role="alert"><Icon name="alert" size={18} />{error}</div>}
        <button className="btn btn-lg btn-block" disabled={busy}>{busy ? <span className="spinner" /> : t('auth.signUp')}</button>
      </form>
      <p className="center small muted">{t('auth.haveAccount')} <Link href={href('/login')}>{t('auth.signIn')}</Link></p>
    </AuthCard>
  );
}
export default function RegisterPage() { return <Suspense fallback={null}><RegisterForm /></Suspense>; }
