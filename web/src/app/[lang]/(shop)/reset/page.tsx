'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { post, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/lib/toast';
import { AuthCard, AuthInput, CodeInput } from '@/components/AuthCard';
import { Icon } from '@/components/Icon';

function Reset() {
  const { t, href } = useI18n();
  const toast = useToast();
  const router = useRouter();
  const sp = useSearchParams();
  const [email, setEmail] = useState(sp.get('email') || '');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError('');
    try { await post('/auth/reset-password', { email: email.trim(), code, password }, { auth: false }); toast.ok(t('auth.passwordChanged')); router.replace(href('/login')); } catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  };
  return (
    <AuthCard title={t('auth.resetTitle')} subtitle={t('auth.resetSub')} icon="lock">
      <form className="auth-form" onSubmit={submit}>
        <AuthInput icon="mail" label={t('auth.email')} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" />
        <CodeInput value={code} onChange={setCode} />
        <AuthInput icon="lock" label={t('auth.newPassword')} type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
        {error && <div className="alert alert-danger"><Icon name="alert" size={18} />{error}</div>}
        <button className="btn btn-lg btn-block auth-submit" disabled={busy || code.length < 6}>{busy ? <span className="spinner" /> : t('common.save')}</button>
      </form>
    </AuthCard>
  );
}
export default function ResetPage() { return <Suspense fallback={null}><Reset /></Suspense>; }
