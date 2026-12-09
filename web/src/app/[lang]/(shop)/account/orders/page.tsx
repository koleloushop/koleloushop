'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { get } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { fileUrl } from '@/lib/format';
import { Icon } from '@/components/Icon';
import { StatePager } from '@/components/StatePager';
import type { CustomerOrder } from '@/lib/types';

interface Paged { items: CustomerOrder[]; total: number; page: number; pages: number }
const FILTERS = ['all', 'active', 'delivered', 'closed'] as const;
const GROUP: Record<string, string> = { PENDING_PAYMENT: 'active', PAID: 'active', PREPARING: 'active', PARTIALLY_SHIPPED: 'active', SHIPPED: 'active', DELIVERED: 'delivered', CANCELLED: 'closed', REFUNDED: 'closed' };
const TONE: Record<string, string> = { DELIVERED: 'badge-ok', CANCELLED: 'badge-danger', REFUNDED: 'badge-warn', PENDING_PAYMENT: 'badge-warn', SHIPPED: 'badge-info' };

export default function OrdersPage() {
  const { t, href, money, date } = useI18n();
  const [data, setData] = useState<Paged | null>(null);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('all');

  const load = useCallback(() => { setData(null); void get<Paged>('/me/orders', { page, limit: 12 }).then(setData).catch(() => setData({ items: [], total: 0, page: 1, pages: 1 })); }, [page]);
  useEffect(load, [load]);

  const rows = data?.items.filter((o) => filter === 'all' || GROUP[o.status] === filter) ?? [];
  return (
    <div className="stack">
      <div className="spread"><h1>{t('account.orders')}</h1><Link className="btn btn-soft btn-sm" href={href('/track')}><Icon name="search" size={15} />{t('track.title')}</Link></div>
      <div className="chips">{FILTERS.map((f) => <button key={f} className={`chip ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>{t(`acc.orders.f.${f}`)}</button>)}</div>
      {!data ? [0, 1, 2].map((i) => <div key={i} className="skeleton" style={{ height: 110 }} />) : rows.length === 0 ? (
        <div className="empty card"><Icon name="bag" size={60} /><h3>{t('acc.orders.empty')}</h3><p>{t('acc.orders.emptyText')}</p><Link className="btn" href={href('/departments')}>{t('cart.continue')}</Link></div>
      ) : rows.map((o, i) => (
        <Link key={o.id} href={href(`/account/orders/${o.id}`)} className="card lift rise order-card" style={{ animationDelay: `${i * 40}ms` }}>
          <div className="spread">
            <div><b>{t('checkout.orderNumber', { number: o.number })}</b><div className="muted xs">{date(o.createdAt)}</div></div>
            <span className="row" style={{ gap: 6 }}>{o.simulated && <span className="badge badge-sim">{t('pay.sim.badge')}</span>}<span className={`badge ${TONE[o.status] || 'badge-primary'}`}>{t(`order.status.${o.status}`)}</span></span>
          </div>
          {!['CANCELLED', 'REFUNDED', 'PENDING_PAYMENT'].includes(o.status) && o.timeline?.length > 0 && (
            <div className="ord-prog" aria-label={t(`order.status.${o.status}`)}>
              {o.timeline.map((s, k) => <span key={s.step} className={`ord-dot ${s.done ? 'done' : ''} ${s.done && !o.timeline[k + 1]?.done ? 'now' : ''}`} title={t(`track.step.${s.step}`)} />)}
            </div>
          )}
          {o.shipments[0] && <div className="ord-track xs"><Icon name="truck" size={13} />{o.shipments[0].carrier.name} · <b>{o.shipments[0].trackingNumber}</b></div>}
          <div className="spread" style={{ marginTop: 12 }}>
            <div className="order-thumbs">
              {o.items.slice(0, 4).map((it) => (
                <span className="thumb" key={it.id}>{it.imageUrl ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={fileUrl(it.imageUrl) || ''} alt="" loading="lazy" /> : <Icon name="box" size={22} />}</span>
              ))}
              {o.items.length > 4 && <span className="thumb muted small">+{o.items.length - 4}</span>}
            </div>
            <div style={{ textAlign: 'right' }}><div className="price">{money(o.totalCents)}</div><div className="muted xs">{t('acc.orders.items', { n: o.items.reduce((n, i) => n + i.quantity, 0) })}</div></div>
          </div>
        </Link>
      ))}
      {data && data.pages > 1 && <StatePager page={page} pages={data.pages} onChange={setPage} />}
    </div>
  );
}
