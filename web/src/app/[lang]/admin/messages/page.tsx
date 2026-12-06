'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n';
import { useAdminList } from '@/lib/admin';
import { Icon } from '@/components/Icon';
import { DataTable, PageHead, StatePager, StatusBadge, Toolbar, useSearch } from '@/components/admin/ui';

interface Row { id: string; name: string; email: string; subject: string; orderNumber: string | null; status: string; unreadByStaff: boolean; lastMessageAt: string }
const STATUSES = ['open', 'pending', 'closed'];

export default function MessagesPage() {
  const { t, ago, href } = useI18n();
  const router = useRouter();
  const [q, dq, setQ] = useSearch();
  const [status, setStatus] = useState('');
  const { data, page, setPage } = useAdminList<Row>('/admin/messages', { q: dq, status: status || undefined });
  const unread = (data as unknown as { unread?: number } | null)?.unread ?? 0;
  return (
    <div className="stack">
      <PageHead title={t('adm.messages.title')} sub={unread ? t('adm.messages.unread', { n: unread }) : t('adm.messages.sub')} actions={<Link href={href('/admin/messages/canned')} className="btn btn-sm btn-soft"><Icon name="chat" size={16} />{t('adm.canned.title')}</Link>} />
      <Toolbar q={q} onQ={setQ} />
      <div className="chips">
        <button className={`chip ${!status ? 'active' : ''}`} onClick={() => setStatus('')}>{t('adm.all')}</button>
        {STATUSES.map((s) => <button key={s} className={`chip ${status === s ? 'active' : ''}`} onClick={() => setStatus(s)}>{t(`adm.messages.st.${s}`)}</button>)}
      </div>
      <DataTable<Row> rows={data?.items || null} onRow={(r) => router.push(href(`/admin/messages/${r.id}`))} cols={[
        { key: 'subject', label: t('adm.messages.subject'), render: (r) => <span>{r.unreadByStaff && <i style={{ display: 'inline-block', width: 9, height: 9, borderRadius: '50%', background: 'var(--primary)', marginRight: 8 }} aria-label={t('adm.messages.new')} />}<b>{r.subject}</b>{r.orderNumber && <span className="badge" style={{ marginLeft: 8 }}>{r.orderNumber}</span>}</span> },
        { key: 'from', label: t('adm.messages.from'), render: (r) => <span>{r.name}<span className="muted xs" style={{ display: 'block' }}>{r.email}</span></span> },
        { key: 'when', label: t('adm.date'), hideMobile: true, render: (r) => ago(r.lastMessageAt) },
        { key: 'status', label: t('adm.status'), render: (r) => <StatusBadge status={r.status} /> },
      ]} />
      {data && <StatePager page={page} pages={data.pages} onChange={setPage} />}
    </div>
  );
}
