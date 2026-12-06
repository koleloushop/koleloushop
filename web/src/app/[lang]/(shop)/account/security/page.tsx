'use client';
import { useCallback, useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { get, post, put, del, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { useToast } from '@/lib/toast';
import { Icon } from '@/components/Icon';
import { Modal } from '@/components/Modal';
import { CodeInput } from '@/components/AuthCard';

interface Sess { id: string; userAgent: string | null; ip: string | null; lastUsedAt: string; createdAt: string; current: boolean }

/** Navigateur / appareil lisible à partir de l'agent utilisateur. */
function deviceOf(ua: string | null): { icon: string; label: string } {
  const s = ua || '';
  const browser = /edg/i.test(s) ? 'Edge' : /chrome|crios/i.test(s) ? 'Chrome' : /firefox|fxios/i.test(s) ? 'Firefox' : /safari/i.test(s) ? 'Safari' : 'Navigateur';
  const os = /iphone|ipad/i.test(s) ? 'iOS' : /android/i.test(s) ? 'Android' : /windows/i.test(s) ? 'Windows' : /mac os/i.test(s) ? 'macOS' : /linux/i.test(s) ? 'Linux' : '';
  return { icon: /iphone|android|mobile/i.test(s) ? 'phone' : 'globe', label: [browser, os].filter(Boolean).join(' · ') };
}

export default function SecurityPage() {
  const { t, ago } = useI18n();
  const toast = useToast();
  const { user, reload } = useSession();
  const [pwOpen, setPwOpen] = useState(false);
  const [pw, setPw] = useState({ current: '', next: '', again: '' });
  const [busy, setBusy] = useState('');
  const [sessions, setSessions] = useState<Sess[] | null>(null);
  const [tfa, setTfa] = useState<{ secret: string; url: string; qr: string } | null>(null);
  const [tfaCode, setTfaCode] = useState('');
  const [offOpen, setOffOpen] = useState(false);
  const [offPw, setOffPw] = useState('');

  const loadSessions = useCallback(() => get<Sess[]>('/me/sessions').then(setSessions).catch(() => setSessions([])), []);
  useEffect(() => { void loadSessions(); }, [loadSessions]);
  if (!user) return null;

  const run = async (key: string, fn: () => Promise<void>) => { setBusy(key); try { await fn(); } catch (e) { toast.error(errorText(e)); } finally { setBusy(''); } };

  const changePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (pw.next !== pw.again) { toast.error(t('auth.mismatch')); return; }
    void run('pw', async () => {
      await put('/me/password', { currentPassword: user.hasPassword ? pw.current : undefined, newPassword: pw.next });
      setPw({ current: '', next: '', again: '' }); setPwOpen(false); toast.ok(t('acc.sec.pwChanged')); await reload();
    });
  };
  const startTfa = () => run('tfa', async () => {
    const r = await post<{ secret: string; otpauthUrl: string }>('/auth/2fa/setup');
    setTfa({ secret: r.secret, url: r.otpauthUrl, qr: await QRCode.toDataURL(r.otpauthUrl, { margin: 1, width: 220 }) });
  });
  const enableTfa = () => run('tfa2', async () => { await post('/auth/2fa/enable', { code: tfaCode }); setTfa(null); setTfaCode(''); toast.ok(t('acc.sec.tfaOn')); await reload(); });
  const disableTfa = (e: React.FormEvent) => { e.preventDefault(); void run('tfa3', async () => { await post('/auth/2fa/disable', { code: tfaCode, password: offPw }); setOffOpen(false); setTfaCode(''); setOffPw(''); toast.ok(t('acc.sec.tfaOff')); await reload(); }); };
  const revoke = (id: string) => run(`s${id}`, async () => { await del(`/me/sessions/${id}`); await loadSessions(); });
  const revokeOthers = () => run('sall', async () => { await del('/me/sessions'); await loadSessions(); toast.ok(t('common.saved')); });

  return (
    <div className="stack">
      <h1>{t('account.security')}</h1>

      <div className="card fiche">
        <div className="fiche-head"><h3 className="card-title" style={{ margin: 0 }}><span className="fiche-icon"><Icon name="key" size={19} /></span>{t('auth.password')}</h3>{!pwOpen && <button className="btn btn-soft btn-sm" onClick={() => setPwOpen(true)}><Icon name="pencil" size={15} />{t('common.edit')}</button>}</div>
        {!pwOpen ? <div className="fiche-item"><div className="k">{t('auth.password')}</div><div className="v">{user.hasPassword ? '••••••••••' : t('acc.sec.noPassword')}</div></div> : (
          <form className="stack" onSubmit={changePassword}>
            {user.hasPassword && <div className="field"><label>{t('acc.sec.current')}</label><input className="input" type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} required /></div>}
            <div className="field"><label>{t('acc.sec.new')}</label><input className="input" type="password" autoComplete="new-password" minLength={10} value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} required /><span className="hint xs muted">{t('acc.sec.rule')}</span></div>
            <div className="field"><label>{t('acc.sec.again')}</label><input className="input" type="password" autoComplete="new-password" value={pw.again} onChange={(e) => setPw({ ...pw, again: e.target.value })} required /></div>
            <div className="fiche-actions" style={{ margin: 0 }}><button className="btn" disabled={busy === 'pw'}>{busy === 'pw' ? <span className="spinner" /> : t('common.save')}</button><button type="button" className="btn btn-ghost" onClick={() => setPwOpen(false)}>{t('common.cancel')}</button></div>
          </form>
        )}
      </div>

      <div className="card">
        <div className="spread">
          <div className="row"><span className="fiche-icon"><Icon name="shield" size={19} /></span><div><b>{t('acc.sec.tfa')}</b><div className="muted xs">{user.twoFactorEnabled ? t('acc.sec.tfaActive') : t('acc.sec.tfaText')}</div></div></div>
          {user.twoFactorEnabled ? <button className="btn btn-danger-soft btn-sm" onClick={() => setOffOpen(true)}>{t('acc.sec.disable')}</button> : <button className="btn btn-sm" onClick={startTfa} disabled={busy === 'tfa'}>{busy === 'tfa' ? <span className="spinner" /> : t('acc.sec.enable')}</button>}
        </div>
      </div>

      <div className="card">
        <div className="spread" style={{ marginBottom: 8 }}><div className="card-title" style={{ margin: 0 }}><Icon name="phone" size={18} />{t('acc.sec.sessions')}</div>{(sessions?.length || 0) > 1 && <button className="btn btn-ghost btn-sm" onClick={revokeOthers} disabled={busy === 'sall'}>{t('acc.sec.revokeOthers')}</button>}</div>
        {!sessions ? <div className="skeleton" style={{ height: 80 }} /> : sessions.map((s) => { const d = deviceOf(s.userAgent); return (
          <div key={s.id} className="row" style={{ padding: '12px 0', borderTop: '1px solid var(--border)' }}>
            <span className="fiche-icon" style={{ width: 36, height: 36 }}><Icon name={d.icon} size={17} /></span>
            <div className="grow" style={{ minWidth: 0 }}><b className="small">{d.label}</b>{s.current && <span className="badge badge-ok" style={{ marginLeft: 8 }}>{t('acc.sec.thisDevice')}</span>}<div className="muted xs">{s.ip} · {ago(s.lastUsedAt)}</div></div>
            {!s.current && <button className="btn btn-icon btn-sm btn-ghost" onClick={() => revoke(s.id)} disabled={busy === `s${s.id}`} aria-label={t('acc.sec.revoke')}><Icon name="logout" size={16} /></button>}
          </div>
        ); })}
      </div>

      <Modal open={!!tfa} onClose={() => setTfa(null)} title={t('acc.sec.tfaSetup')}>
        {tfa && (
          <div className="stack center">
            <p className="muted small">{t('acc.sec.tfaStep1')}</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={tfa.qr} width={220} height={220} alt="QR" style={{ borderRadius: 16, background: '#fff', padding: 6, margin: '0 auto' }} />
            <div><div className="muted xs">{t('acc.sec.tfaManual')}</div><code style={{ userSelect: 'all', wordBreak: 'break-all', fontWeight: 700 }}>{tfa.secret}</code></div>
            <a className="btn btn-soft btn-sm only-mobile" href={tfa.url}>{t('acc.sec.openApp')}</a>
            <p className="muted small">{t('acc.sec.tfaStep2')}</p>
            <CodeInput value={tfaCode} onChange={setTfaCode} length={6} />
            <button className="btn btn-block" onClick={enableTfa} disabled={tfaCode.length < 6 || busy === 'tfa2'}>{busy === 'tfa2' ? <span className="spinner" /> : t('acc.sec.confirm')}</button>
          </div>
        )}
      </Modal>
      <Modal open={offOpen} onClose={() => setOffOpen(false)} title={t('acc.sec.disable')}>
        <form className="stack" onSubmit={disableTfa}>
          <div className="field"><label>{t('auth.password')}</label><input className="input" type="password" value={offPw} onChange={(e) => setOffPw(e.target.value)} autoComplete="current-password" required /></div>
          <div className="field"><label>{t('acc.sec.code')}</label><CodeInput value={tfaCode} onChange={setTfaCode} length={6} /></div>
          <button className="btn btn-danger btn-block" disabled={tfaCode.length < 6 || busy === 'tfa3'}>{busy === 'tfa3' ? <span className="spinner" /> : t('acc.sec.disable')}</button>
        </form>
      </Modal>
    </div>
  );
}
