'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, post, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { useToast } from '@/lib/toast';
import { safeNext } from '@/lib/next';
import { forgetLastLogin, readLastLogin, type LastLogin } from '@/lib/last-login';
import { autofillSupported, cancelPasskeyRequest, deviceUnlockAvailable, isCancel, passkeyLogin, passkeyRegister, passkeysSupported } from '@/lib/passkeys';
import type { User } from '@/lib/types';
import { AuthCard, AuthInput } from '@/components/AuthCard';
import { SocialButtons, type SocialNames, type SocialProvider } from '@/components/SocialSignIn';
import { Icon } from '@/components/Icon';
import { Modal } from '@/components/Modal';

type LoginReply = { accessToken?: string; twoFactorRequired?: boolean; user?: User };
const NUDGE_KEY = 'kls_pk_nudge';
/** La proposition de créer une clé d'accès revient au plus une fois par mois si on répond « Plus tard ». */
const nudgeSnoozed = () => { try { return Date.now() - Number(localStorage.getItem(NUDGE_KEY) || 0) < 30 * 86_400_000; } catch { return true; } };

/** Formulaire de connexion commun : « shop » = clients (et équipe, redirigée vers l'administration), « admin » = équipe uniquement. */
export function LoginForm({ audience = 'shop' }: { audience?: 'shop' | 'admin' }) {
  const admin = audience === 'admin';
  const { t, href, locale } = useI18n();
  const { login, adopt, user: current, ready, logout } = useSession();
  const toast = useToast();
  const router = useRouter();
  const asked = useSearchParams().get('next');
  const next = safeNext(asked, admin ? href('/admin') : href('/account'));
  const [last, setLast] = useState<LastLogin | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [need2fa, setNeed2fa] = useState(false);
  const [social, setSocial] = useState<{ provider: SocialProvider; idToken: string; names?: SocialNames } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [pkOk, setPkOk] = useState(false);
  const [nudge, setNudge] = useState<User | null>(null);
  const autofillTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // dernier compte utilisé sur cet appareil
  useEffect(() => {
    const l = readLastLogin();
    if (l) { setLast(l); setEmail(l.email); }
    setPkOk(passkeysSupported());
  }, []);

  const leave = useCallback((user: User | null) => {
    if (!user) return;
    if (admin && !user.isStaff) {
      // un compte client ne reste jamais connecté depuis la porte de l'administration
      void logout();
      setError(t('adm.login.denied'));
      return;
    }
    // Le personnel n'a pas d'espace client : il arrive dans l'administration (ou sur la page demandée, hors « compte »).
    const toAccount = /\/account(\/|$)/.test(next);
    router.replace(user.isStaff && (!asked || toAccount) ? href('/admin') : next);
  }, [router, asked, href, next, admin, logout, t]);

  // Déjà connecté en équipe sur la porte de l'administration : on entre directement.
  useEffect(() => {
    if (admin && ready && current?.isStaff) router.replace(next);
  }, [admin, ready, current, router, next]);

  /** Après une connexion sans clé d'accès : proposer Face ID / empreinte pour la prochaine fois. */
  const done = useCallback(async (user: User | null) => {
    if (user && !user.passkeys && !nudgeSnoozed() && (await deviceUnlockAvailable().catch(() => false))) { setNudge(user); return; }
    leave(user);
  }, [leave]);

  // ── clé d'accès proposée directement dans les suggestions du champ e-mail ──
  const armAutofill = useCallback(async () => {
    if (autofillTimer.current) clearTimeout(autofillTimer.current);
    if (!(await autofillSupported().catch(() => false))) return;
    // le défi expire au bout de 5 minutes : on le renouvelle avant
    autofillTimer.current = setTimeout(() => void armAutofill(), 4 * 60_000);
    try {
      const r = await passkeyLogin(true);
      if (autofillTimer.current) clearTimeout(autofillTimer.current);
      leave(await adopt(r, 'passkey'));
    } catch (e) {
      // seules les réponses du serveur méritent un message : le reste est une suggestion ignorée
      if (e instanceof ApiError) setError(errorText(e));
    }
  }, [adopt, leave]);

  // seulement quand le champ e-mail est affiché (il porte autocomplete="username webauthn")
  useEffect(() => {
    if (!pkOk || last) return;
    void armAutofill();
    return () => { if (autofillTimer.current) clearTimeout(autofillTimer.current); cancelPasskeyRequest(); };
  }, [pkOk, last, armAutofill]);

  const withPasskey = async () => {
    setBusy(true); setError('');
    try { leave(await adopt(await passkeyLogin(false), 'passkey')); }
    catch (e) { if (!isCancel(e)) setError(errorText(e)); if (!last) void armAutofill(); }
    finally { setBusy(false); }
  };

  const withSocial = useCallback(async (provider: SocialProvider, idToken: string, names?: SocialNames, twoFactorCode?: string) => {
    setBusy(true); setError('');
    try {
      const r = await post<LoginReply>(`/auth/oauth/${provider}`, { idToken, ...names, locale, ...(twoFactorCode ? { twoFactorCode } : {}) }, { auth: false });
      if (r.twoFactorRequired) { setSocial({ provider, idToken, names }); setNeed2fa(true); return; }
      if (r.accessToken) await done(await adopt({ accessToken: r.accessToken, user: r.user }, provider));
    } catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  }, [adopt, done, locale]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (social) { await withSocial(social.provider, social.idToken, social.names, code); return; }
    setBusy(true); setError('');
    try {
      const r = await login(email.trim(), password, need2fa ? code : undefined);
      if (r.twoFactorRequired) { setNeed2fa(true); return; }
      if (r.ok) await done(r.user ?? null);
    } catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  };

  const magic = async () => {
    if (!email) { setError(t('auth.enterEmail')); return; }
    setBusy(true);
    try { await post('/auth/magic-link', { email: email.trim() }, { auth: false }); toast.ok(t('auth.magicSent')); } catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  };

  const notMe = () => { forgetLastLogin(); setLast(null); setEmail(''); setPassword(''); };
  const back = () => { setSocial(null); setNeed2fa(false); setCode(''); setError(''); };

  const createPasskey = async () => {
    setBusy(true);
    try { await passkeyRegister(); toast.ok(t('auth.pkCreated')); } catch (e) { if (!isCancel(e)) toast.error(errorText(e)); }
    finally { setBusy(false); const u = nudge; setNudge(null); leave(u); }
  };
  const later = () => { try { localStorage.setItem(NUDGE_KEY, String(Date.now())); } catch { /* rien */ } const u = nudge; setNudge(null); leave(u); };

  const customerHere = admin && ready && !!current && !current.isStaff;
  const signup = `${href('/register')}${next !== href('/account') ? `?next=${encodeURIComponent(next)}` : ''}`;
  const tag = (m: string) => last?.method === m ? <span className="auth-last">{t('auth.lastUsed')}</span> : null;
  const name = last?.name || last?.email.split('@')[0] || '';

  return (
    <AuthCard solo={admin} title={admin ? t('adm.login.title') : last ? t('auth.welcomeBackName', { name }) : t('auth.welcomeBack')} subtitle={social ? t('auth.social2fa') : admin ? t('adm.login.sub') : t('auth.signInSub')} icon={social || admin ? 'shield' : 'user'}>
      {customerHere && <div className="alert alert-warn"><Icon name="alert" size={18} /><span className="grow">{t('adm.login.customer')}</span><button type="button" className="btn btn-sm btn-ghost" onClick={() => void logout()}>{t('adm.login.switch')}</button></div>}
      <form className="auth-form" onSubmit={submit}>
        {!social && (last ? (
          <div className="auth-me fade-in">
            <span className="auth-me-av" aria-hidden="true">{name.charAt(0).toUpperCase()}</span>
            <div className="auth-me-txt"><b>{name}</b><span>{last.email}</span></div>
            <button type="button" className="auth-me-x" onClick={notMe}>{t('auth.notYou')}</button>
            <input type="email" name="email" autoComplete="username" value={email} readOnly hidden />
          </div>
        ) : (
          <AuthInput icon="mail" label={t('auth.email')} type="email" name="email" autoComplete="username webauthn" inputMode="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        ))}
        {!social && <AuthInput icon="lock" label={t('auth.password')} type="password" name="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />}
        {need2fa && <div className="fade-in"><AuthInput icon="shield" label={t('auth.twoFactor')} inputMode="numeric" autoComplete="one-time-code" autoFocus required value={code} onChange={(e) => setCode(e.target.value)} /></div>}
        {!social && <div className="auth-forgot"><Link href={href('/forgot')}>{t('auth.forgot')}</Link></div>}
        {error && <div className="alert alert-danger" role="alert"><Icon name="alert" size={18} />{error}</div>}
        <button className="btn btn-lg btn-block auth-submit" disabled={busy}>{busy ? <span className="spinner" /> : <>{t('auth.signIn')}<Icon name="chev" size={18} /></>}</button>
        {social && <button type="button" className="btn btn-ghost btn-block" onClick={back}>{t('common.cancel')}</button>}
      </form>

      {!social && (
        <>
          <div className="auth-or"><span>{t('auth.or')}</span></div>
          <SocialButtons oneTap={!last || last.method === 'google'} lastUsed={last?.method} lastLabel={t('auth.lastUsed')}
            onToken={(p, token, names) => void withSocial(p, token, names)} onError={() => setError(t('auth.socialFailed'))} />
          <div className={`auth-alts ${pkOk ? '' : 'single'}`}>
            {pkOk && <button type="button" className="btn btn-soft auth-alt" onClick={withPasskey} disabled={busy}><Icon name="fingerprint" size={18} />{t('auth.passkey')}{tag('passkey')}</button>}
            <button type="button" className="btn btn-soft auth-alt" onClick={magic} disabled={busy}><Icon name="sparkles" size={17} />{pkOk ? t('auth.magicShort') : t('auth.magic')}{tag('magic')}</button>
          </div>
          {admin
            ? <p className="auth-foot"><Link href={href('/')}>{t('adm.login.shop')}</Link></p>
            : <p className="auth-foot">{t('auth.noAccount')} <Link href={signup}>{t('auth.signUp')}</Link></p>}
        </>
      )}

      <Modal open={!!nudge} onClose={later}>
        <div className="pk-nudge">
          <span className="pk-nudge-ico" aria-hidden="true"><Icon name="fingerprint" size={30} /></span>
          <h2>{t('auth.pkNudgeTitle')}</h2>
          <p className="muted">{t('auth.pkNudgeText')}</p>
          <button className="btn btn-lg btn-block" onClick={createPasskey} disabled={busy}>{busy ? <span className="spinner" /> : <><Icon name="fingerprint" size={18} />{t('auth.pkNudgeYes')}</>}</button>
          <button className="btn btn-ghost btn-block" onClick={later} disabled={busy}>{t('auth.pkNudgeLater')}</button>
        </div>
      </Modal>
    </AuthCard>
  );
}

