'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { get, post } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { Icon } from '@/components/Icon';
import { StatePager } from '@/components/StatePager';
import { NotificationPrefs } from '@/components/NotificationPrefs';

interface Notif { id: string; event: string; title: string; body: string; url: string | null; readAt: string | null; createdAt: string }
const ICON: Record<string, string> = { order: 'bag', return: 'return', message: 'chat', security: 'shield', account: 'user', giftcard: 'gift', price: 'tag', stock: 'box', campaign: 'spark', cart: 'bag' };
const iconOf = (e: string) => ICON[e.split('.')[0]] || 'bell';

export default function NotificationsPage() {
  const { t, href, ago } = useI18n();
  const { user, reload } = useSession();
  const [tab, setTab] = useState<'inbox' | 'prefs'>('inbox');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ items: Notif[]; pages: number } | null>(null);

  const load = useCallback(() => get<{ items: Notif[]; pages: number }>('/me/notifications', { page, limit: 15 }).then(setData).catch(() => setData({ items: [], pages: 1 })), [page]);
  useEffect(() => { void load(); }, [load]);

  const read = async (n: Notif) => { if (!n.readAt) { await post(`/me/notifications/${n.id}/read`).catch(() => undefined); void load(); void reload(); } };
  const readAll = async () => { await post('/me/notifications/read-all').catch(() => undefined); void load(); void reload(); };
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

      {tab === 'prefs' && <NotificationPrefs />}
    </div>
  );
}
