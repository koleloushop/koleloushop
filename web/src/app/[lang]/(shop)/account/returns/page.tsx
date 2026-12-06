'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { get } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { Icon } from '@/components/Icon';

interface ReturnReq {
  id: string; status: string; reason: string; comment: string | null; createdAt: string; refundCents?: number | null; decisionNote?: string | null; label?: string | null;
  order: { number: string }; items: { id: string; quantity: number; orderItem?: { name: string } }[];
}
const TONE: Record<string, string> = { APPROVED: 'badge-info', RECEIVED: 'badge-info', REFUNDED: 'badge-ok', REJECTED: 'badge-danger', REQUESTED: 'badge-warn' };

export default function ReturnsPage() {
  const { t, href, date } = useI18n();
  const [rows, setRows] = useState<ReturnReq[] | null>(null);
  useEffect(() => { void get<ReturnReq[]>('/me/returns').then(setRows).catch(() => setRows([])); }, []);
  return (
    <div className="stack">
      <h1>{t('account.returns')}</h1>
      <div className="alert"><Icon name="info" size={18} /><span>{t('acc.returns.how')}</span></div>
      {!rows ? <div className="skeleton" style={{ height: 120 }} /> : rows.length === 0 ? (
        <div className="empty card"><Icon name="return" size={60} /><h3>{t('acc.returns.empty')}</h3><p>{t('acc.returns.emptyText')}</p><Link className="btn" href={href('/account/orders')}>{t('account.orders')}</Link></div>
      ) : rows.map((r, i) => (
        <div key={r.id} className="card rise" style={{ animationDelay: `${i * 40}ms` }}>
          <div className="spread"><div><b>{t('checkout.orderNumber', { number: r.order.number })}</b><div className="muted xs">{date(r.createdAt)}</div></div><span className={`badge ${TONE[r.status] || 'badge-primary'}`}>{t(`ret.status.${r.status}`)}</span></div>
          <div className="small" style={{ marginTop: 10 }}><b>{t(`ret.reason.${r.reason}`)}</b>{r.comment ? ` — ${r.comment}` : ''}</div>
          <ul className="small muted" style={{ margin: '8px 0 0', paddingLeft: 18 }}>{r.items.map((it) => <li key={it.id}>{it.quantity} × {it.orderItem?.name || ''}</li>)}</ul>
          {r.decisionNote && <div className="alert" style={{ marginTop: 10 }}><Icon name="chat" size={16} /><span>{r.decisionNote}</span></div>}
          <Link className="btn btn-soft btn-sm" style={{ marginTop: 12 }} href={href(`/account/messages?order=${r.order.number}`)}><Icon name="chat" size={15} />{t('acc.order.help')}</Link>
        </div>
      ))}
    </div>
  );
}
