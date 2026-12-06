'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { get, post, put, del, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { useToast } from '@/lib/toast';
import { useBootstrapClient } from '@/components/BootstrapContext';
import { Icon } from '@/components/Icon';
import { StatePager } from '@/components/StatePager';
import { pushSupported, pushState, subscribePush, unsubscribePush } from '@/lib/push';

interface Notif { id: string; event: string; title: string; body: string; url: string | null; readAt: string | null; createdAt: string }
interface Pref { event: string; essential: boolean; marketing: boolean; email: boolean; push: boolean }
const ICON: Record<string, string> = { order: 'bag', return: 'return', message: 'chat', security: 'shield', account: 'user', giftcard: 'gift', price: 'tag', stock: 'box', campaign: 'spark', cart: 'bag' };
const iconOf = (e: string) => ICON[e.split('.')[0]] || 'bell';

export default function NotificationsPage() {
  const { t, href, ago } = useI18n();
  const toast = useToast();
  const boot = useBootstrapClient();
  const { user, reload } = useSession();
  const [tab, setTab] = useState<'inbox' | 'prefs'>('inbox');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ items: Notif[]; pages: number } | null>(null);
  const [prefs, setPrefs] = useState<Pref[] | null>(null);
  const [push, setPush] = useState<'unsupported' | 'denied' | 'off' | 'on'>('off');

  const load = useCallback(() => get<{ items: Notif[]; pages: number }>('/me/notifications', { page, limit: 15 }).then(setData).catch(() => setData({ items: [], pages: 1 })), [page]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { if (tab === 'prefs' && !prefs) void get<Pref[]>('/me/notification-preferences').then(setPrefs).catch(() => setPrefs([])); }, [tab, prefs]);
  useEffect(() => { void pushState().then(setPush); }, []);

  const read = async (n: Notif) => { if (!n.readAt) { await post(`/me/notifications/${n.id}/read`).catch(() => undefined); void load(); void reload(); } };
  const readAll = async () => { await post('/me/notifications/read-all').catch(() => undefined); void load(); void reload(); };
  const toggle = async (p: Pref, key: 'email' | 'push') => {
    if (!prefs || p.essential && key === 'email') return;
    const next = prefs.map((x) => (x.event === p.event ? { ...x, [key]: !x[key] } : x));
    setPrefs(next);
    try { await put('/me/notification-preferences', { items: next.map((x) => ({ event: x.event, email: x.email, push: x.push })) }); } catch (e) { toast.error(errorText(e)); setPrefs(prefs); }
  };
  const enablePush = async () => {
    try { await subscribePush(boot.pushPublicKey); setPush('on'); toast.ok(t('acc.notif.pushOn')); } catch (e) { toast.error(errorText(e)); void pushState().then(setPush); }
  };
  const disablePush = async () => { try { await unsubscribePush(); setPush('off'); } catch (e) { toast.error(errorText(e)); } };
  const unread = user?.unreadNotifications || 0;

  return (
    <div className="stack">
      <div className="spread"><h1>{t('account.notifications')}</h1>{tab === 'inbox' && unread > 0 && <button className="btn btn-soft btn-sm" onClick={readAll}><Icon name="check" size={15} />{t('acc.notif.readAll')}</button>}</div>
      <div className="tabs" role="tablist"><button role="tab" className={`tab ${tab === 'inbox' ? 'active' : ''}`} onClick={() => setTab('inbox')}>{t('acc.notif.inbox')}</button><button role="tab" className={`tab ${tab === 'prefs' ? 'active' : ''}`} onClick={() => setTab('prefs')}>{t('acc.notif.prefs')}</button></div>

      {tab === 'inbox' && (!data ? <div className="skeleton" style={{ height: 160 }} /> : data.items.length === 0 ? (
        <div className="empty card"><Icon name="bell" size={60} /><h3>{t('acc.notif.empty')}</h3></div>
      ) : (
        <div className="stack" style={{ gap: 10 }}>
          {data.items.map((n, i) => {
            const body = (
              <>
                <span className={`fiche-icon ${n.readAt ? '' : 'acc-unread'}`}><Icon name={iconOf(n.event)} size={19} /></span>
                <div className="grow" style={{ minWidth: 0 }}><div className="spread"><b className="truncate">{n.title}</b><span className="muted xs nowrap">{ago(n.createdAt)}</span></div><div className="muted small">{n.body}</div></div>
                {!n.readAt && <span className="acc-dot" aria-label={t('acc.notif.unread')} />}
              </>
            );
            const internal = n.url && n.url.startsWith('/') && !n.url.startsWith('/admin');
            return internal ? (
              <Link key={n.id} href={href(n.url!)} onClick={() => void read(n)} className="card lift rise row" style={{ animationDelay: `${i * 30}ms` }}>{body}</Link>
            ) : (
              <button key={n.id} onClick={() => void read(n)} className="card lift rise row" style={{ animationDelay: `${i * 30}ms`, textAlign: 'left' }}>{body}</button>
            );
          })}
          <StatePager page={page} pages={data.pages} onChange={setPage} />
        </div>
      ))}

      {tab === 'prefs' && (
        <div className="stack">
          <div className="card">
            <div className="spread"><div className="row"><span className="fiche-icon"><Icon name="bell" size={19} /></span><div><b>{t('acc.notif.pushTitle')}</b><div className="muted xs">{push === 'unsupported' ? t('acc.notif.pushUnsupported') : push === 'denied' ? t('acc.notif.pushDenied') : t('acc.notif.pushText')}</div></div></div>
              {pushSupported() && push !== 'denied' && push !== 'unsupported' && (push === 'on' ? <button className="btn btn-ghost btn-sm" onClick={disablePush}>{t('acc.notif.pushOff')}</button> : <button className="btn btn-sm" onClick={enablePush}>{t('acc.notif.pushEnable')}</button>)}
            </div>
          </div>
          {!prefs ? <div className="skeleton" style={{ height: 200 }} /> : (
            <div className="card card-pad-0">
              {prefs.map((p) => (
                <div key={p.event} className="spread" style={{ padding: '14px 18px', borderTop: '1px solid var(--border)' }}>
                  <div style={{ minWidth: 0 }}><b className="small">{t(`notif.${p.event}`)}</b>{p.essential && <div className="muted xs">{t('acc.notif.essential')}</div>}{p.marketing && <div className="muted xs">{t('acc.notif.marketing')}</div>}</div>
                  <div className="row" style={{ gap: 14 }}>
                    <label className="row xs" style={{ gap: 6 }}><Icon name="mail" size={15} /><span className="switch"><input type="checkbox" checked={p.email} disabled={p.essential} onChange={() => toggle(p, 'email')} /><span /></span></label>
                    <label className="row xs" style={{ gap: 6 }}><Icon name="bell" size={15} /><span className="switch"><input type="checkbox" checked={p.push} onChange={() => toggle(p, 'push')} /><span /></span></label>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
