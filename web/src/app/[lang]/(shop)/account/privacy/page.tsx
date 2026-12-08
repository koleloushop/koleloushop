'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { get, post, download, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { useToast } from '@/lib/toast';
import { forgetLastLogin } from '@/lib/last-login';
import { Icon } from '@/components/Icon';
import { Modal } from '@/components/Modal';

const TYPES = ['marketing_email', 'marketing_push', 'sms', 'analytics'] as const;

/** Vie privée : consentements, export de ses données, suppression du compte. */
export default function PrivacyPage() {
  const { t, href } = useI18n();
  const toast = useToast();
  const router = useRouter();
  const { user, logout } = useSession();
  const [consents, setConsents] = useState<Record<string, boolean> | null>(null);
  const [delOpen, setDelOpen] = useState(false);
  const [pw, setPw] = useState('');
  const [word, setWord] = useState('');
  const [busy, setBusy] = useState('');

  useEffect(() => { void get<Record<string, boolean>>('/me/consents').then(setConsents).catch(() => setConsents({})); }, []);
  if (!user) return null;

  const set = async (type: string, granted: boolean) => {
    const prev = consents;
    setConsents({ ...consents, [type]: granted });
    try { await post('/me/consents', { type, granted }); } catch (e) { setConsents(prev); toast.error(errorText(e)); }
  };
  const exportData = async () => { setBusy('export'); try { await download('/me/export', 'my-data-kolelou.json'); } catch (e) { toast.error(errorText(e)); } finally { setBusy(''); } };
  const remove = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy('del');
    try { await post('/me/delete', { password: user.hasPassword ? pw : undefined, confirm: 'DELETE' }); await logout(); forgetLastLogin(); toast.ok(t('acc.priv.deleted')); router.replace(href('/')); }
    catch (err) { toast.error(errorText(err)); } finally { setBusy(''); }
  };

  return (
    <div className="stack">
      <h1>{t('acc.nav.privacy')}</h1>
      <div className="card card-pad-0">
        <div style={{ padding: '16px 18px 4px' }}><div className="card-title" style={{ margin: 0 }}><Icon name="mail" size={18} />{t('acc.priv.consents')}</div></div>
        {TYPES.map((c) => (
          <div key={c} className="spread" style={{ padding: '14px 18px', borderTop: '1px solid var(--border)' }}>
            <div><b className="small">{t(`acc.priv.c.${c}`)}</b><div className="muted xs">{t(`acc.priv.c.${c}.text`)}</div></div>
            <label className="switch"><input type="checkbox" disabled={!consents} checked={!!consents?.[c]} onChange={(e) => set(c, e.target.checked)} /><span /></label>
          </div>
        ))}
      </div>
      <div className="card">
        <div className="spread"><div className="row"><span className="fiche-icon"><Icon name="download" size={19} /></span><div><b>{t('acc.priv.export')}</b><div className="muted xs">{t('acc.priv.exportText')}</div></div></div><button className="btn btn-soft btn-sm" onClick={exportData} disabled={busy === 'export'}>{busy === 'export' ? <span className="spinner" /> : t('acc.priv.download')}</button></div>
      </div>
      <div className="card" style={{ borderColor: 'color-mix(in srgb, var(--danger) 35%, var(--border))' }}>
        <div className="spread"><div className="row"><span className="fiche-icon" style={{ background: 'var(--danger-tint)', color: 'var(--danger)' }}><Icon name="trash" size={19} /></span><div><b>{t('acc.priv.delete')}</b><div className="muted xs">{t('acc.priv.deleteText')}</div></div></div><button className="btn btn-danger-soft btn-sm" onClick={() => setDelOpen(true)}>{t('common.delete')}</button></div>
      </div>
      <Modal open={delOpen} onClose={() => setDelOpen(false)} title={t('acc.priv.delete')}>
        <form className="stack" onSubmit={remove}>
          <div className="alert alert-danger"><Icon name="alert" size={18} /><span>{t('acc.priv.deleteWarn')}</span></div>
          {user.hasPassword && <div className="field"><label>{t('auth.password')}</label><input className="input" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" required /></div>}
          <div className="field"><label>{t('acc.priv.typeDelete')}</label><input className="input" value={word} onChange={(e) => setWord(e.target.value)} placeholder="DELETE" autoComplete="off" /></div>
          <button className="btn btn-danger btn-block" disabled={word !== 'DELETE' || busy === 'del'}>{busy === 'del' ? <span className="spinner" /> : t('acc.priv.confirmDelete')}</button>
        </form>
      </Modal>
    </div>
  );
}
