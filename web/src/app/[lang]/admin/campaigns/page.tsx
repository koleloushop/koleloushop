'use client';
import { useEffect, useMemo, useState } from 'react';
import { get, post, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/lib/toast';
import { useAdminList } from '@/lib/admin';
import { Icon } from '@/components/Icon';
import { Modal } from '@/components/Modal';
import { Crud, type CrudConfig, type Row } from '@/components/admin/Crud';
import { DataTable, PageHead, StatePager, StatusBadge, Tabs } from '@/components/admin/ui';

interface Group { id: string; name: string }
type Tab = 'campaigns' | 'subscribers';

export default function CampaignsPage() {
  const { t } = useI18n();
  const [tab, setTab] = useState<Tab>('campaigns');
  return (
    <div className="stack">
      <PageHead title={t('adm.campaigns.title')} sub={t('adm.campaigns.sub')} />
      <Tabs value={tab} onChange={setTab} items={[{ key: 'campaigns', label: t('adm.campaigns.title') }, { key: 'subscribers', label: t('adm.campaigns.subscribers') }]} />
      {tab === 'campaigns' ? <Campaigns /> : <Subscribers />}
    </div>
  );
}

function Campaigns() {
  const { t, date, dateTime } = useI18n();
  const toast = useToast();
  const [groups, setGroups] = useState<Group[]>([]);
  const [send, setSend] = useState<Row | null>(null);
  const [audience, setAudience] = useState<{ email: number; push: number } | null>(null);
  const [when, setWhen] = useState('');
  const [busy, setBusy] = useState(false);
  const [bump, setBump] = useState(0);
  useEffect(() => { get<Group[]>('/admin/customers/groups').then(setGroups).catch(() => undefined); }, []);
  useEffect(() => { if (!send) { setAudience(null); return; } get<{ email: number; push: number }>(`/admin/marketing/campaigns/${send.id}/audience`).then(setAudience).catch(() => setAudience(null)); }, [send]);
  const doSend = async () => {
    if (!send) return; setBusy(true);
    try { await post(`/admin/marketing/campaigns/${send.id}/send`, when ? { scheduledAt: new Date(when).toISOString() } : {}); toast.ok(when ? t('adm.campaigns.scheduled') : t('adm.campaigns.sentOk')); setSend(null); setWhen(''); setBump((n) => n + 1); } catch (e) { toast.error(errorText(e)); }
    setBusy(false);
  };
  const cfg: CrudConfig = useMemo(() => ({
    title: '', sub: t('adm.campaigns.hint'), embedded: true, path: '/admin/marketing/campaigns', perm: 'marketing.manage', update: 'PUT', paged: false, wide: true, addLabel: t('adm.campaigns.add'),
    cols: [
      { key: 'name', label: t('adm.name'), render: (r) => <b>{String(r.name)}</b> },
      { key: 'ch', label: t('adm.campaigns.channels'), hideMobile: true, render: (r) => ((r.channels as string[]) || []).map((c) => <span key={c} className="badge" style={{ marginRight: 4 }}>{t(`adm.campaigns.ch.${c}`)}</span>) },
      { key: 'status', label: t('adm.status'), render: (r) => <StatusBadge status={String(r.status)} map={{ draft: '', scheduled: 'info', sending: 'info', sent: 'ok' }} /> },
      { key: 'rec', label: t('adm.campaigns.recipients'), hideMobile: true, render: (r) => String(r.recipients ?? 0) },
      { key: 'when', label: t('adm.date'), hideMobile: true, render: (r) => (r.sentAt ? date(String(r.sentAt)) : r.scheduledAt ? dateTime(String(r.scheduledAt)) : '—') },
    ],
    fields: [
      { key: 'name', label: t('adm.name'), required: true },
      { key: 'channels', help: 'campChannels', label: t('adm.campaigns.channels'), type: 'multi', options: [{ value: 'email', label: t('adm.campaigns.ch.email') }, { value: 'push', label: t('adm.campaigns.ch.push') }] },
      { key: 'groupId', help: 'campAudience', label: t('adm.campaigns.audience'), type: 'select', options: [{ value: '', label: t('adm.campaigns.everyone') }, ...groups.map((g) => ({ value: g.id, label: g.name }))] },
      { key: 'title', label: t('adm.campaigns.titleField'), type: 'i18n', required: true },
      { key: 'message', label: t('adm.campaigns.message'), type: 'i18n-area', required: true },
      { key: 'button', label: t('adm.campaigns.button'), type: 'i18n' },
      { key: 'url', label: t('adm.campaigns.link'), type: 'url', placeholder: 'https://…', hint: t('adm.campaigns.linkHint') },
    ],
    defaults: { channels: ['email'] },
    prepare: (r) => {
      const c = (r.content || {}) as Record<string, Record<string, string>>;
      const f = (k: string) => Object.fromEntries(Object.entries(c).map(([l, v]) => [l, v?.[k] || '']));
      return { ...r, title: f('title'), message: f('message'), button: f('button'), groupId: r.groupId || '' };
    },
    beforeSave: (b) => {
      const ti = (b.title || {}) as Record<string, string>; const m = (b.message || {}) as Record<string, string>; const bt = (b.button || {}) as Record<string, string>;
      const content: Record<string, Record<string, string>> = {};
      for (const l of new Set([...Object.keys(ti), ...Object.keys(m)])) content[l] = { title: ti[l] || '', message: m[l] || '', button: bt[l] || '' };
      const o: Record<string, unknown> = { ...b, content, groupId: b.groupId || null };
      delete o.title; delete o.message; delete o.button;
      if (!o.url) delete o.url;
      return o;
    },
    noDelete: (r) => r.status === 'sending',
    extraActions: (r) => (r.status === 'draft' ? <button className="btn btn-sm" onClick={() => setSend(r)}><Icon name="mail" size={15} />{t('adm.campaigns.send')}</button> : null),
  }), [t, date, dateTime, groups, bump]);
  return (
    <>
      <Crud key={bump} cfg={cfg} />
      <Modal open={!!send} onClose={() => setSend(null)} title={send ? `${t('adm.campaigns.send')} — ${send.name}` : ''} footer={<><button className="btn btn-ghost" onClick={() => setSend(null)}>{t('common.cancel')}</button><button className="btn" disabled={busy} onClick={doSend}>{busy ? <span className="spinner" /> : when ? t('adm.campaigns.schedule') : t('adm.campaigns.sendNow')}</button></>}>
        <div className="stack">
          <div className="adm-stats">{audience ? <><div className="card-flat"><b style={{ fontSize: '1.6rem' }}>{audience.email}</b><div className="muted small">{t('adm.campaigns.ch.email')}</div></div><div className="card-flat"><b style={{ fontSize: '1.6rem' }}>{audience.push}</b><div className="muted small">{t('adm.campaigns.ch.push')}</div></div></> : <div className="skeleton" style={{ height: 70 }} />}</div>
          <p className="muted small">{t('adm.campaigns.consentNote')}</p>
          <label className="field"><span>{t('adm.campaigns.scheduleAt')}</span><input className="input" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} /></label>
        </div>
      </Modal>
    </>
  );
}

function Subscribers() {
  const { t, date } = useI18n();
  const { data, page, setPage } = useAdminList<{ id: string; email: string; locale: string; subscribedAt: string; unsubscribedAt: string | null }>('/admin/marketing/subscribers', {});
  return (
    <div className="stack">
      <DataTable rows={data?.items || null} cols={[
        { key: 'email', label: t('adm.email'), render: (r) => <b>{r.email}</b> },
        { key: 'locale', label: t('adm.language'), hideMobile: true, render: (r) => r.locale.toUpperCase() },
        { key: 'since', label: t('adm.customers.since'), render: (r) => date(r.subscribedAt) },
        { key: 'st', label: t('adm.status'), render: (r) => (r.unsubscribedAt ? <span className="badge">{t('adm.campaigns.unsubscribed')}</span> : <span className="badge badge-ok">{t('adm.campaigns.subscribed')}</span>) },
      ]} />
      {data && <StatePager page={page} pages={data.pages} onChange={setPage} />}
    </div>
  );
}
