'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { post, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { AuthCard, CodeInput } from '@/components/AuthCard';
import { Icon } from '@/components/Icon';

/** Invitation d'un membre de l'équipe : le lien reçu par e-mail contient l'adresse et le code ; il ne reste qu'à choisir un mot de passe. */
function Invite() {
  const { t, href } = useI18n();
  const { adopt } = useSession();
  const router = useRouter();
  const sp = useSearchParams();
  const [email, setEmail] = useState(sp.get('email') || '');
  const [code, setCode] = useState(sp.get('code') || '');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const res = await post<{ accessToken: string }>('/auth/accept-invite', { email: email.trim(), code, password }, { auth: false });
      await adopt(res); router.replace(href('/admin'));
    } catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  };
  return (
    <AuthCard solo title={t('adm.invite.title')} subtitle={t('adm.invite.sub')}>
      <form className="col" onSubmit={submit}>
        <div className="field"><label>{t('auth.email')}</label><input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <CodeInput value={code} onChange={setCode} />
        <div className="field"><label>{t('auth.newPassword')}</label>
          <div className="row"><input className="input" type={show ? 'text' : 'password'} required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" /><button type="button" className="btn btn-icon btn-ghost" onClick={() => setShow(!show)} aria-label={t('auth.showPassword')}><Icon name="eye" size={18} /></button></div>
          <span className="hint xs muted">{t('adm.invite.hint')}</span>
        </div>
        {error && <div className="alert alert-danger"><Icon name="alert" size={18} />{error}</div>}
        <button className="btn btn-lg btn-block" disabled={busy || code.length < 6 || password.length < 8}>{busy ? <span className="spinner" /> : t('adm.invite.go')}</button>
      </form>
    </AuthCard>
  );
}
export default function InvitePage() { return <Suspense fallback={null}><Invite /></Suspense>; }
