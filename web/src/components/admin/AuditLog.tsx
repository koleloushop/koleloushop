'use client';
import { useI18n } from '@/lib/i18n';
import { useAdminList } from '@/lib/admin';
import { DataTable, StatePager, Toolbar, useSearch } from './ui';

interface Audit { id: string; userEmail: string | null; action: string; entity: string | null; entityId: string | null; ip: string | null; createdAt: string }

/** Journal des actions de l'équipe (qui a fait quoi, quand). */
export function AuditLog() {
  const { t, dateTime } = useI18n();
  const [q, dq, setQ] = useSearch();
  const { data, page, setPage } = useAdminList<Audit>('/admin/team/audit', { q: dq });
  return (
    <div className="stack">
      <Toolbar q={q} onQ={setQ} />
      <DataTable<Audit> rows={data?.items || null} cols={[
        { key: 'when', label: t('adm.date'), render: (r) => dateTime(r.createdAt) },
        { key: 'who', label: t('adm.team.who'), render: (r) => r.userEmail || '—' },
        { key: 'action', label: t('adm.team.action'), render: (r) => <code className="small">{r.action}</code> },
        { key: 'ip', label: 'IP', hideMobile: true, render: (r) => r.ip || '—' },
      ]} />
      {data && <StatePager page={page} pages={data.pages} onChange={setPage} />}
    </div>
  );
}
