'use client';
import { useState, type ReactNode } from 'react';
import { useI18n } from '@/lib/i18n';
import { useDebounced } from '@/lib/admin';
import { Icon } from '../Icon';
import { StatePager } from '../StatePager';

/** En-tête de page d'administration. */
export function PageHead({ title, sub, actions, back }: { title: ReactNode; sub?: ReactNode; actions?: ReactNode; back?: ReactNode }) {
  return (
    <div className="adm-head">
      {back}
      <div className="spread" style={{ alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <div style={{ minWidth: 0 }}><h1>{title}</h1>{sub && <p className="muted small">{sub}</p>}</div>
        {actions && <div className="row-wrap">{actions}</div>}
      </div>
    </div>
  );
}

export interface Column<T> { key: string; label: string; render?: (row: T) => ReactNode; className?: string; hideMobile?: boolean; align?: 'right' }

/** Tableau d'administration : ordinateur = vrai tableau, mobile = cartes empilées. */
export function DataTable<T extends { id?: string }>({ cols, rows, onRow, empty, loading, actions }: {
  cols: Column<T>[]; rows: T[] | null; onRow?: (r: T) => void; empty?: ReactNode; loading?: boolean; actions?: (r: T) => ReactNode;
}) {
  const { t } = useI18n();
  if (loading || !rows) return <div className="stack" style={{ gap: 8 }}>{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: 52 }} />)}</div>;
  if (!rows.length) return <div className="empty card"><Icon name="box" size={54} /><p>{empty || t('adm.empty')}</p></div>;
  return (
    <div className="table-wrap stack-mobile">
      <table className="table">
        <thead><tr>{cols.map((c) => <th key={c.key} style={c.align ? { textAlign: c.align } : undefined}>{c.label}</th>)}{actions && <th />}</tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id || i} className={onRow ? 'clickable' : ''} onClick={onRow ? () => onRow(r) : undefined}>
              {cols.map((c) => <td key={c.key} data-label={c.label} className={c.className} style={c.align ? { textAlign: c.align } : undefined}>{c.render ? c.render(r) : String((r as Record<string, unknown>)[c.key] ?? '—')}</td>)}
              {actions && <td data-label="" onClick={(e) => e.stopPropagation()}><div className="row-wrap" style={{ justifyContent: 'flex-end' }}>{actions(r)}</div></td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Barre de recherche + filtres rapides. */
export function Toolbar({ q, onQ, children, placeholder }: { q?: string; onQ?: (v: string) => void; children?: ReactNode; placeholder?: string }) {
  const { t } = useI18n();
  return (
    <div className="adm-toolbar">
      {onQ && <div className="adm-search"><Icon name="search" size={18} /><input value={q || ''} onChange={(e) => onQ(e.target.value)} placeholder={placeholder || t('adm.search')} aria-label={t('adm.search')} /></div>}
      {children}
    </div>
  );
}

/** Recherche avec anti-rebond : renvoie [valeur saisie, valeur à envoyer, setter]. */
export function useSearch(): [string, string, (v: string) => void] {
  const [q, setQ] = useState('');
  return [q, useDebounced(q), setQ];
}

export function Stat({ icon, label, value, sub, tone, onClick }: { icon: string; label: string; value: ReactNode; sub?: ReactNode; tone?: 'ok' | 'warn' | 'danger'; onClick?: () => void }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag className={`adm-stat card lift rise ${tone || ''}`} onClick={onClick} style={{ textAlign: 'left' }}>
      <span className="fiche-icon"><Icon name={icon} size={19} /></span>
      <span className="muted xs">{label}</span>
      <b className="adm-stat-v">{value}</b>
      {sub && <span className="muted xs">{sub}</span>}
    </Tag>
  );
}

export const StatusBadge = ({ status, map }: { status: string; map?: Record<string, string> }) => {
  const { t } = useI18n();
  const m = map?.[status];
  const base: Record<string, string> = { ACTIVE: 'badge-ok', PUBLISHED: 'badge-ok', DELIVERED: 'badge-ok', APPROVED: 'badge-ok', approved: 'badge-ok', REFUNDED: 'badge-warn', DRAFT: '', ARCHIVED: '', CANCELLED: 'badge-danger', REJECTED: 'badge-danger', rejected: 'badge-danger', SUSPENDED: 'badge-danger', PENDING_PAYMENT: 'badge-warn', REQUESTED: 'badge-warn', PENDING: 'badge-warn', pending: 'badge-warn', open: 'badge-warn', closed: '', SHIPPED: 'badge-info', PAID: 'badge-primary', PREPARING: 'badge-info' };
  const tone = m !== undefined ? (m === '' || m.startsWith('badge') ? m : `badge-${m}`) : base[status] ?? 'badge-primary';
  const label = [`order.status.${status}`, `adm.pstatus.${status}`, `adm.st.${status}`, `ret.status.${status}`].map((k) => [k, t(k)] as const).find(([k, v]) => v !== k)?.[1] ?? status;
  return <span className={`badge ${tone}`}>{label}</span>;
};

export { StatePager };

/** Onglets simples. */
export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { key: T; label: string; badge?: number }[] }) {
  return (
    <div className="tabs" role="tablist">
      {items.map((i) => <button key={i.key} role="tab" aria-selected={value === i.key} className={`tab ${value === i.key ? 'active' : ''}`} onClick={() => onChange(i.key)}>{i.label}{!!i.badge && <span className="acc-badge" style={{ marginLeft: 6 }}>{i.badge}</span>}</button>)}
    </div>
  );
}
