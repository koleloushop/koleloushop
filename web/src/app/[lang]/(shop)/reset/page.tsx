'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { post, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/lib/toast';
import { AuthCard, CodeInput } from '@/components/AuthCard';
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
    <AuthCard title={t('auth.resetTitle')} subtitle={t('auth.resetSub')}>
      <form className="col" onSubmit={submit}>
        <div className="field"><label>{t('auth.email')}</label><input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <CodeInput value={code} onChange={setCode} />
        <div className="field"><label>{t('auth.newPassword')}</label><input className="input" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" /></div>
        {error && <div className="alert alert-danger"><Icon name="alert" size={18} />{error}</div>}
        <button className="btn btn-lg btn-block" disabled={busy || code.length < 6}>{busy ? <span className="spinner" /> : t('common.save')}</button>
      </form>
    </AuthCard>
  );
}
export default function ResetPage() { return <Suspense fallback={null}><Reset /></Suspense>; }
