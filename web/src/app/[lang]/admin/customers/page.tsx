'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { download, errorText, get } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/lib/toast';
import { useAdminList } from '@/lib/admin';
import { Icon } from '@/components/Icon';
import { DataTable, PageHead, StatePager, Toolbar, useSearch } from '@/components/admin/ui';
import { initials } from '@/lib/format';

interface Row { id: string; email: string; firstName?: string; lastName?: string; status: string; verified: boolean; orders: number; spentCents: number; lastOrderAt: string | null; createdAt: string; phone?: string | null }
interface Group { id: string; name: string }

export default function CustomersPage() {
  const { t, money, date, href } = useI18n();
  const router = useRouter();
  const toast = useToast();
  const [q, dq, setQ] = useSearch();
  const [groupId, setGroupId] = useState('');
  const [groups, setGroups] = useState<Group[]>([]);
  useEffect(() => { get<Group[]>('/admin/customers/groups').then(setGroups).catch(() => undefined); }, []);
  const { data, page, setPage } = useAdminList<Row>('/admin/customers', { q: dq, groupId: groupId || undefined });
  const exportCsv = async () => { try { await download('/admin/customers/export', 'clients.csv'); } catch (e) { toast.error(errorText(e)); } };
  return (
    <div className="stack">
      <PageHead title={t('adm.customers.title')} sub={t('adm.customers.sub')} actions={<>
        <button className="btn btn-sm btn-soft" onClick={() => router.push(href('/admin/customer-groups'))}><Icon name="users" size={16} />{t('adm.groups.title')}</button>
        <button className="btn btn-sm btn-soft" onClick={exportCsv}><Icon name="download" size={16} />{t('adm.export')}</button>
      </>} />
      <Toolbar q={q} onQ={setQ}>
        {groups.length > 0 && <select className="select" style={{ width: 'auto', minWidth: 160 }} value={groupId} onChange={(e) => setGroupId(e.target.value)} aria-label={t('adm.groups.title')}><option value="">{t('adm.all')}</option>{groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>}
      </Toolbar>
      <DataTable<Row> rows={data?.items || null} onRow={(r) => router.push(href(`/admin/customers/${r.id}`))} cols={[
        { key: 'name', label: t('adm.name'), render: (r) => <span className="row"><span className="avatar" style={{ width: 36, height: 36, fontSize: '.8rem' }}>{initials(r.firstName, r.lastName)}</span><span><b>{r.firstName} {r.lastName}</b><span className="muted xs" style={{ display: 'block' }}>{r.email}</span></span></span> },
        { key: 'orders', label: t('adm.n.orders'), render: (r) => r.orders },
        { key: 'spent', label: t('adm.customers.spent'), align: 'right', render: (r) => <b>{money(r.spentCents)}</b> },
        { key: 'last', label: t('adm.customers.last'), hideMobile: true, render: (r) => (r.lastOrderAt ? date(r.lastOrderAt) : '—') },
        { key: 'since', label: t('adm.customers.since'), hideMobile: true, render: (r) => date(r.createdAt) },
        { key: 'status', label: t('adm.status'), render: (r) => (r.status === 'BLOCKED' ? <span className="badge badge-danger">{t('adm.customers.blocked')}</span> : r.verified ? <span className="badge badge-ok">{t('adm.customers.verified')}</span> : <span className="badge badge-warn">{t('adm.customers.unverified')}</span>) },
      ]} />
      {data && <StatePager page={page} pages={data.pages} onChange={setPage} />}
    </div>
  );
}
