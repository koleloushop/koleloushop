'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { post, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { useToast } from '@/lib/toast';
import { safeNext } from '@/lib/next';
import { AuthCard } from '@/components/AuthCard';
import { Icon } from '@/components/Icon';

function LoginForm() {
  const { t, href } = useI18n();
  const { login } = useSession();
  const toast = useToast();
  const router = useRouter();
  const asked = useSearchParams().get('next');
  const next = safeNext(asked, href('/account'));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [need2fa, setNeed2fa] = useState(false);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const r = await login(email.trim(), password, need2fa ? code : undefined);
      if (r.twoFactorRequired) { setNeed2fa(true); return; }
      // Le personnel arrive directement dans l'administration (sauf s'il venait d'une page précise).
      if (r.ok) router.replace(r.user?.isStaff && !asked ? href('/admin') : next);
    } catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  };

  const magic = async () => {
    if (!email) { setError(t('auth.enterEmail')); return; }
    setBusy(true);
    try { await post('/auth/magic-link', { email: email.trim() }, { auth: false }); toast.ok(t('auth.magicSent')); } catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  };

  return (
    <AuthCard title={t('auth.welcomeBack')} subtitle={t('auth.signInSub')}>
      <form className="col" onSubmit={submit}>
        <div className="field"><label htmlFor="email">{t('auth.email')}</label><input id="email" className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div className="field">
          <label htmlFor="pw">{t('auth.password')}</label>
          <div style={{ position: 'relative' }}>
            <input id="pw" className="input" type={show ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} style={{ paddingRight: 48 }} />
            <button type="button" className="btn btn-ghost btn-icon btn-sm" aria-label={t('auth.showPassword')} onClick={() => setShow(!show)} style={{ position: 'absolute', right: 6, top: 7, border: 0 }}><Icon name="eye" size={18} /></button>
          </div>
        </div>
        {need2fa && <div className="field fade-in"><label htmlFor="code">{t('auth.twoFactor')}</label><input id="code" className="input" inputMode="numeric" autoComplete="one-time-code" autoFocus value={code} onChange={(e) => setCode(e.target.value)} /></div>}
        {error && <div className="alert alert-danger" role="alert"><Icon name="alert" size={18} />{error}</div>}
        <button className="btn btn-lg btn-block" disabled={busy}>{busy ? <span className="spinner" /> : t('auth.signIn')}</button>
        <div className="spread small"><Link href={href('/forgot')}>{t('auth.forgot')}</Link><button type="button" className="link-btn" onClick={magic}>{t('auth.magic')}</button></div>
      </form>
      <div className="divider-text">{t('auth.or')}</div>
      <Link href={`${href('/register')}${next !== href('/account') ? `?next=${encodeURIComponent(next)}` : ''}`} className="btn btn-ghost btn-block">{t('auth.signUp')}</Link>
    </AuthCard>
  );
}

export default function LoginPage() { return <Suspense fallback={null}><LoginForm /></Suspense>; }
