'use client';
import { useEffect, useState } from 'react';
import { get, post, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/lib/toast';
import { Icon } from '@/components/Icon';

interface Loyalty { balance: number; entries: { id: string; points: number; reason: string; createdAt: string }[] }
interface Referral { code: string; referred: number }

/** Fidélité (100 points = 1 $) et parrainage : page visible uniquement si la fonctionnalité est activée dans l'administration. */
export default function RewardsPage() {
  const { t, href, money, date } = useI18n();
  const toast = useToast();
  const [l, setL] = useState<Loyalty | null | false>(null);
  const [ref, setRef] = useState<Referral | null>(null);
  const [points, setPoints] = useState(500);
  const [code, setCode] = useState<{ code: string; valueCents: number } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = () => { void get<Loyalty>('/me/loyalty').then(setL).catch(() => setL(false)); void get<Referral>('/me/referral').then(setRef).catch(() => undefined); };
  useEffect(load, []);

  const link = ref && typeof window !== 'undefined' ? `${window.location.origin}${href('/register')}?ref=${ref.code}` : '';
  const copy = async () => { try { await navigator.clipboard.writeText(link); toast.ok(t('common.copied')); } catch { toast.error(link); } };
  const share = async () => { try { if (navigator.share) await navigator.share({ title: t('acc.rewards.shareTitle'), url: link }); else await copy(); } catch { /* annulé */ } };
  const redeem = async () => {
    setBusy(true);
    try { const r = await post<{ code: string; valueCents: number }>('/me/loyalty/redeem', { points }); setCode(r); load(); } catch (e) { toast.error(errorText(e)); } finally { setBusy(false); }
  };

  if (l === false) return <div className="empty card"><Icon name="gift" size={60} /><h3>{t('acc.rewards.off')}</h3></div>;
  if (!l) return <div className="skeleton" style={{ height: 220 }} />;
  const max = Math.floor(l.balance / 100) * 100;
  return (
    <div className="stack">
      <h1>{t('acc.nav.rewards')}</h1>
      <div className="card acc-points pop-in">
        <div className="muted small">{t('acc.rewards.balance')}</div>
        <div className="acc-points-n">{l.balance.toLocaleString()}</div>
        <div className="muted small">{t('acc.rewards.worth', { amount: money(Math.floor(l.balance / 100) * 100) })}</div>
        <div className="progress" style={{ marginTop: 14 }}><i style={{ width: `${Math.min(100, (l.balance % 100))}%` }} /></div>
        <div className="muted xs" style={{ marginTop: 6 }}>{t('acc.rewards.next', { n: 100 - (l.balance % 100) })}</div>
      </div>

      <div className="card">
        <div className="card-title"><Icon name="ticket" size={18} />{t('acc.rewards.redeem')}</div>
        {max < 100 ? <p className="muted small">{t('acc.rewards.notEnough')}</p> : (
          <div className="row-wrap">
            <input className="input" type="range" min={100} max={max} step={100} value={Math.min(points, max)} onChange={(e) => setPoints(Number(e.target.value))} style={{ flex: 1, minWidth: 160, padding: 0 }} />
            <b>{Math.min(points, max)} pts = {money(Math.min(points, max))}</b>
            <button className="btn btn-sm" onClick={redeem} disabled={busy}>{busy ? <span className="spinner" /> : t('acc.rewards.get')}</button>
          </div>
        )}
        {code && <div className="alert alert-ok" style={{ marginTop: 12 }}><Icon name="check" size={18} /><span>{t('acc.rewards.codeReady', { code: code.code, amount: money(code.valueCents) })}</span></div>}
      </div>

      {ref && (
        <div className="card">
          <div className="card-title"><Icon name="users" size={18} />{t('acc.rewards.refer')}</div>
          <p className="muted small">{t('acc.rewards.referText')}</p>
          <div className="row" style={{ background: 'var(--surface)', borderRadius: 14, padding: '10px 14px', justifyContent: 'space-between' }}><b style={{ letterSpacing: '.08em' }}>{ref.code}</b><span className="muted xs">{t('acc.rewards.referred', { n: ref.referred })}</span></div>
          <div className="row-wrap" style={{ marginTop: 12 }}><button className="btn btn-soft btn-sm" onClick={copy}><Icon name="copy" size={15} />{t('acc.rewards.copy')}</button><button className="btn btn-sm" onClick={share}><Icon name="share" size={15} />{t('acc.rewards.share')}</button></div>
        </div>
      )}

      <div className="card">
        <div className="card-title"><Icon name="clock" size={18} />{t('acc.rewards.history')}</div>
        {l.entries.length === 0 ? <p className="muted small">{t('acc.rewards.noHistory')}</p> : l.entries.map((e) => (
          <div key={e.id} className="kv small"><span>{t(`acc.rewards.r.${e.reason}`)} <span className="muted xs">· {date(e.createdAt)}</span></span><b style={{ color: e.points > 0 ? 'var(--ok)' : 'var(--muted)' }}>{e.points > 0 ? '+' : ''}{e.points}</b></div>
        ))}
      </div>
    </div>
  );
}
