'use client';
import { use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { errorText, get, patch } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/lib/toast';
import { useSession } from '@/lib/session';
import { initials } from '@/lib/format';
import { Icon } from '@/components/Icon';
import { Fiche } from '@/components/Fiche';
import { PageHead, Stat, StatusBadge } from '@/components/admin/ui';

interface Detail {
  id: string; email: string; firstName?: string; lastName?: string; phone?: string | null; status: string; locale: string; verified: boolean; createdAt: string; orders: number; spentCents: number; lastOrderAt: string | null; adminNotes: string | null;
  addresses: { id: string; firstName: string; lastName: string; line1: string; line2?: string | null; city: string; state: string; zip: string; isDefault?: boolean }[];
  groups: { id: string; name: string }[];
  history: { id: string; number: string; status: string; totalCents: number; createdAt: string }[];
  consents: { type: string; granted: boolean }[];
  conversations: { id: string; subject: string; status: string; lastMessageAt: string }[];
}
interface Group { id: string; name: string }

export default function CustomerDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { t, money, date, dateTime, href } = useI18n();
  const toast = useToast();
  const { can } = useSession();
  const [c, setC] = useState<Detail | null>(null);
  const [groups, setGroups] = useState<Group[]>([]);
  const load = useCallback(() => { get<Detail>(`/admin/customers/${id}`).then(setC).catch((e) => toast.error(errorText(e))); }, [id, toast]);
  useEffect(() => { load(); get<Group[]>('/admin/customers/groups').then(setGroups).catch(() => undefined); }, [load]);
  if (!c) return <div className="skeleton" style={{ height: 320, borderRadius: 20 }} />;
  const name = `${c.firstName || ''} ${c.lastName || ''}`.trim() || c.email;

  return (
    <div className="stack">
      <PageHead back={<Link href={href('/admin/customers')} className="btn btn-ghost btn-sm" style={{ alignSelf: 'flex-start' }}><Icon name="back" size={16} />{t('adm.n.customers')}</Link>} title={<span className="row"><span className="avatar" style={{ width: 48, height: 48 }}>{initials(c.firstName, c.lastName)}</span>{name}</span>} sub={<>{c.email}{c.phone ? ` · ${c.phone}` : ''}</>} />
      <div className="adm-stats">
        <Stat icon="bag" label={t('adm.n.orders')} value={c.orders} />
        <Stat icon="dollar" label={t('adm.customers.spent')} value={money(c.spentCents)} />
        <Stat icon="calendar" label={t('adm.customers.last')} value={c.lastOrderAt ? date(c.lastOrderAt) : '—'} />
        <Stat icon="user" label={t('adm.customers.since')} value={date(c.createdAt)} />
      </div>
      <div className="adm-split">
        <div className="stack">
          <Fiche title={t('adm.customers.file')} icon="user" canEdit={can('customers.write')}
            values={{ status: c.status, adminNotes: c.adminNotes || '', groupIds: c.groups.map((g) => g.id).join(',') }}
            fields={[
              { key: 'status', label: t('adm.status'), type: 'select', options: ['ACTIVE', 'BLOCKED'].map((s) => ({ value: s, label: t(`adm.customers.st.${s}`) })) },
              { key: 'adminNotes', label: t('adm.customers.notes'), type: 'textarea', span2: true, hint: t('adm.customers.notesHint') },
              ...(groups.length ? [{ key: 'groupIds', label: t('adm.groups.title'), type: 'select' as const, options: [{ value: '', label: '—' }, ...groups.map((g) => ({ value: g.id, label: g.name }))], render: () => (c.groups.length ? c.groups.map((g) => g.name).join(', ') : '—') }] : []),
            ]}
            onSave={async (v) => { await patch(`/admin/customers/${id}`, { status: v.status, adminNotes: v.adminNotes, groupIds: v.groupIds ? [v.groupIds] : [] }); load(); }} />

          <div className="card" style={{ padding: 16 }}>
            <h3>{t('adm.customers.orders')}</h3>
            {c.history.length === 0 ? <p className="muted small">{t('adm.empty')}</p> : (
              <div className="stack" style={{ gap: 8 }}>
                {c.history.map((o) => <Link key={o.id} href={href(`/admin/orders/${o.id}`)} className="spread" style={{ padding: '10px 14px', borderRadius: 14, background: 'var(--surface)', textDecoration: 'none', color: 'inherit', gap: 8 }}><span><b>{o.number}</b><span className="muted xs" style={{ display: 'block' }}>{date(o.createdAt)}</span></span><span className="row"><StatusBadge status={o.status} /><b>{money(o.totalCents)}</b></span></Link>)}
              </div>
            )}
          </div>
        </div>
        <div className="stack">
          <div className="card" style={{ padding: 16 }}>
            <h3>{t('account.addresses')}</h3>
            {c.addresses.length === 0 ? <p className="muted small">{t('adm.empty')}</p> : c.addresses.map((a) => <p key={a.id} className="small" style={{ margin: '0 0 10px' }}><b>{a.firstName} {a.lastName}</b>{a.isDefault && <span className="badge badge-primary" style={{ marginLeft: 6 }}>{t('adm.default')}</span>}<br />{a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />{a.city}, {a.state} {a.zip}</p>)}
          </div>
          <div className="card" style={{ padding: 16 }}>
            <h3>{t('adm.customers.consents')}</h3>
            {c.consents.length === 0 ? <p className="muted small">—</p> : <div className="row-wrap">{c.consents.map((x) => <span key={x.type} className={`badge ${x.granted ? 'badge-ok' : ''}`}>{t(`adm.consent.${x.type}`)} {x.granted ? '✓' : '✗'}</span>)}</div>}
          </div>
          <div className="card" style={{ padding: 16 }}>
            <h3>{t('adm.n.messages')}</h3>
            {c.conversations.length === 0 ? <p className="muted small">—</p> : c.conversations.map((m) => <Link key={m.id} href={href(`/admin/messages/${m.id}`)} className="spread small" style={{ padding: '8px 0', textDecoration: 'none', color: 'inherit' }}><span><b>{m.subject}</b><span className="muted xs" style={{ display: 'block' }}>{dateTime(m.lastMessageAt)}</span></span><StatusBadge status={m.status} /></Link>)}
          </div>
        </div>
      </div>
    </div>
  );
}
