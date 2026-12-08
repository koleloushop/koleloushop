'use client';
import { useCallback, useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { get, post, put, patch, del, errorText } from '@/lib/api';
import { isCancel, passkeyRegister, passkeysSupported, type Passkey } from '@/lib/passkeys';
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
  const { t, ago, date } = useI18n();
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
  const [keys, setKeys] = useState<Passkey[] | null>(null);
  const [pkOk, setPkOk] = useState(true);
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const [removing, setRemoving] = useState<Passkey | null>(null);

  const loadSessions = useCallback(() => get<Sess[]>('/me/sessions').then(setSessions).catch(() => setSessions([])), []);
  const loadKeys = useCallback(() => get<Passkey[]>('/auth/passkeys').then(setKeys).catch(() => setKeys([])), []);
  useEffect(() => { void loadSessions(); void loadKeys(); setPkOk(passkeysSupported()); }, [loadSessions, loadKeys]);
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
  const disableTfa = (e: React.FormEvent) => { e.preventDefault(); void run('tfa3', async () => { await post('/auth/2fa/disable', { code: tfaCode, password: user.hasPassword ? offPw : undefined }); setOffOpen(false); setTfaCode(''); setOffPw(''); toast.ok(t('acc.sec.tfaOff')); await reload(); }); };
  const addKey = async () => {
    setBusy('pk');
    try { await passkeyRegister(); toast.ok(t('auth.pkCreated')); await loadKeys(); await reload(); }
    catch (e) { if (!isCancel(e)) toast.error(errorText(e)); }
    finally { setBusy(''); }
  };
  const renameKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (!renaming) return;
    void run('pkr', async () => { await patch(`/auth/passkeys/${renaming.id}`, { name: renaming.name }); setRenaming(null); await loadKeys(); toast.ok(t('common.saved')); });
  };
  const removeKey = () => removing && run('pkd', async () => { await del(`/auth/passkeys/${removing.id}`); setRemoving(null); await loadKeys(); await reload(); toast.ok(t('acc.sec.pkRemoved')); });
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
        <div className="spread">
          <div className="row" style={{ minWidth: 0 }}><span className="fiche-icon"><Icon name="fingerprint" size={19} /></span><div style={{ minWidth: 0 }}><b>{t('acc.sec.pk')}</b><div className="muted xs">{pkOk ? t('acc.sec.pkText') : t('acc.sec.pkUnsupported')}</div></div></div>
          <button className="btn btn-sm" onClick={addKey} disabled={!pkOk || busy === 'pk'}>{busy === 'pk' ? <span className="spinner" /> : <><Icon name="plus" size={15} />{t('acc.sec.pkAdd')}</>}</button>
        </div>
        {!keys ? <div className="skeleton" style={{ height: 56, marginTop: 12 }} /> : keys.length === 0 ? <p className="muted small" style={{ margin: '12px 0 0' }}>{t('acc.sec.pkNone')}</p> : (
          <div style={{ marginTop: 8 }}>
            {keys.map((k) => (
              <div key={k.id} className="pk-row fade-in">
                <span className="fiche-icon" style={{ width: 36, height: 36 }}><Icon name="key" size={17} /></span>
                {renaming?.id === k.id ? (
                  <form className="pk-rename" onSubmit={renameKey}>
                    <input className="input" aria-label={t('acc.sec.pkName')} value={renaming.name} maxLength={60} autoFocus required onChange={(e) => setRenaming({ id: k.id, name: e.target.value })} />
                    <button className="btn btn-sm" disabled={busy === 'pkr'}>{busy === 'pkr' ? <span className="spinner" /> : t('common.save')}</button>
                    <button type="button" className="btn btn-icon btn-sm btn-ghost" onClick={() => setRenaming(null)} aria-label={t('common.cancel')}><Icon name="x" size={16} /></button>
                  </form>
                ) : (
                  <>
                    <div className="grow">
                      <b className="small">{k.name}</b>
                      <div className="muted xs">{t('acc.sec.pkAdded', { date: date(k.createdAt) })} · {k.lastUsedAt ? t('acc.sec.pkUsed', { ago: ago(k.lastUsedAt) }) : t('acc.sec.pkNever')}{k.synced && <span className="badge badge-ok" style={{ marginLeft: 6 }}>{t('acc.sec.pkSynced')}</span>}</div>
                    </div>
                    <button className="btn btn-icon btn-sm btn-ghost" onClick={() => setRenaming({ id: k.id, name: k.name })} aria-label={t('acc.sec.pkRename')}><Icon name="pencil" size={16} /></button>
                    <button className="btn btn-icon btn-sm btn-ghost" onClick={() => setRemoving(k)} aria-label={t('common.delete')}><Icon name="trash" size={16} /></button>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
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
      <Modal open={!!removing} onClose={() => setRemoving(null)} title={t('acc.sec.pkRemove')}>
        <div className="stack">
          <p className="muted small" style={{ margin: 0 }}>{t('acc.sec.pkRemoveText', { name: removing?.name ?? '' })}</p>
          <button className="btn btn-danger btn-block" onClick={removeKey} disabled={busy === 'pkd'}>{busy === 'pkd' ? <span className="spinner" /> : t('common.delete')}</button>
          <button className="btn btn-ghost btn-block" onClick={() => setRemoving(null)}>{t('common.cancel')}</button>
        </div>
      </Modal>
      <Modal open={offOpen} onClose={() => setOffOpen(false)} title={t('acc.sec.disable')}>
        <form className="stack" onSubmit={disableTfa}>
          {user.hasPassword && <div className="field"><label>{t('auth.password')}</label><input className="input" type="password" value={offPw} onChange={(e) => setOffPw(e.target.value)} autoComplete="current-password" required /></div>}
          <div className="field"><label>{t('acc.sec.code')}</label><CodeInput value={tfaCode} onChange={setTfaCode} length={6} /></div>
          <button className="btn btn-danger btn-block" disabled={tfaCode.length < 6 || busy === 'tfa3'}>{busy === 'tfa3' ? <span className="spinner" /> : t('acc.sec.disable')}</button>
        </form>
      </Modal>
    </div>
  );
}
