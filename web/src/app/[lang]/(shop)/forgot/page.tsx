'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { post, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/lib/toast';
import { AuthCard } from '@/components/AuthCard';
import { Icon } from '@/components/Icon';

export default function ForgotPage() {
  const { t, href } = useI18n();
  const toast = useToast();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError('');
    try { await post('/auth/forgot-password', { email: email.trim() }, { auth: false }); toast.ok(t('auth.codeSent')); router.push(`${href('/reset')}?email=${encodeURIComponent(email.trim())}`); } catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  };
  return (
    <AuthCard title={t('auth.forgotTitle')} subtitle={t('auth.forgotSub')}>
      <form className="col" onSubmit={submit}>
        <div className="field"><label>{t('auth.email')}</label><input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></div>
        {error && <div className="alert alert-danger"><Icon name="alert" size={18} />{error}</div>}
        <button className="btn btn-lg btn-block" disabled={busy}>{busy ? <span className="spinner" /> : t('auth.sendCode')}</button>
      </form>
      <p className="center small"><Link href={href('/login')}>{t('common.back')}</Link></p>
    </AuthCard>
  );
}
