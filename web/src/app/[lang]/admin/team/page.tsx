'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { del, get, patch, post, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/lib/toast';
import { useSession } from '@/lib/session';
import { initials } from '@/lib/format';
import { Icon } from '@/components/Icon';
import { ConfirmModal, Modal } from '@/components/Modal';
import { FormModal } from '@/components/admin/FormModal';
import { AuditLog } from '@/components/admin/AuditLog';
import { DataTable, PageHead, Tabs } from '@/components/admin/ui';
import type { FieldSpec, Values } from '@/components/admin/form';

interface Member { id: string; email: string; firstName?: string; lastName?: string; status: string; lastLoginAt: string | null; twoFactor: boolean; roles: string[] }
interface Role { id: string; key: string; name: string; description: string; isSystem: boolean; permissions: string[]; _count?: { users: number } }
interface Perm { key: string; group: string; description: string }
type Tab = 'members' | 'roles' | 'audit';

export default function TeamPage() {
  const { t } = useI18n();
  const { can } = useSession();
  const [tab, setTab] = useState<Tab>('members');
  const items: { key: Tab; label: string }[] = [{ key: 'members', label: t('adm.team.members') }, { key: 'roles', label: t('adm.team.roles') }];
  if (can('audit.read')) items.push({ key: 'audit', label: t('adm.team.audit') });
  return (
    <div className="stack">
      <PageHead title={t('adm.team.title')} sub={t('adm.team.sub')} />
      <Tabs value={tab} onChange={setTab} items={items} />
      {tab === 'members' && <Members />}
      {tab === 'roles' && <Roles />}
      {tab === 'audit' && <AuditLog />}
    </div>
  );
}

function Members() {
  const { t, dateTime } = useI18n();
  const { can, user } = useSession();
  const toast = useToast();
  const canWrite = can('team.manage');
  const [rows, setRows] = useState<Member[] | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);
  const [edit, setEdit] = useState<Member | null>(null);
  const [invite, setInvite] = useState(false);
  const load = useCallback(() => { get<Member[]>('/admin/team/members').then(setRows).catch((e) => toast.error(errorText(e))); }, [toast]);
  useEffect(() => { load(); get<{ roles: Role[] }>('/admin/team/roles').then((r) => setRoles(r.roles)).catch(() => undefined); }, [load]);
  const roleOpts = roles.map((r) => ({ value: r.key, label: r.name }));
  const inviteFields: FieldSpec[] = [
    { key: 'firstName', label: t('auth.firstName'), required: true, half: true }, { key: 'lastName', label: t('auth.lastName'), required: true, half: true },
    { key: 'email', label: t('adm.email'), type: 'email', required: true, span2: true, hint: t('adm.team.inviteHint') },
    { key: 'roles', help: 'roles', label: t('adm.team.roles'), type: 'multi', options: roleOpts },
  ];
  const editFields: FieldSpec[] = [
    { key: 'status', label: t('adm.status'), type: 'select', options: ['ACTIVE', 'BLOCKED'].map((s) => ({ value: s, label: t(`adm.customers.st.${s}`) })) },
    { key: 'roles', help: 'roles', label: t('adm.team.roles'), type: 'multi', options: roleOpts },
  ];
  return (
    <div className="stack">
      {canWrite && <div className="spread"><span className="muted small">{t('adm.team.membersSub')}</span><button className="btn btn-sm" onClick={() => setInvite(true)}><Icon name="plus" size={16} />{t('adm.team.invite')}</button></div>}
      <DataTable<Member> rows={rows} onRow={canWrite ? setEdit : undefined} cols={[
        { key: 'name', label: t('adm.name'), render: (r) => <span className="row"><span className="avatar" style={{ width: 36, height: 36, fontSize: '.8rem' }}>{initials(r.firstName, r.lastName)}</span><span><b>{r.firstName} {r.lastName}</b>{r.id === user?.id && <span className="badge badge-primary" style={{ marginLeft: 6 }}>{t('adm.team.you')}</span>}<span className="muted xs" style={{ display: 'block' }}>{r.email}</span></span></span> },
        { key: 'roles', label: t('adm.team.roles'), render: (r) => <span className="row-wrap">{r.roles.map((k) => <span key={k} className="badge badge-primary">{roles.find((x) => x.key === k)?.name || k}</span>)}</span> },
        { key: 'tfa', label: '2FA', hideMobile: true, render: (r) => (r.twoFactor ? <span className="badge badge-ok"><Icon name="shield" size={11} /> {t('common.yes')}</span> : <span className="badge badge-warn">{t('common.no')}</span>) },
        { key: 'last', label: t('adm.team.lastLogin'), hideMobile: true, render: (r) => (r.lastLoginAt ? dateTime(r.lastLoginAt) : '—') },
        { key: 'status', label: t('adm.status'), render: (r) => (r.status === 'ACTIVE' ? <span className="badge badge-ok">{t('adm.active')}</span> : <span className="badge badge-danger">{t('adm.customers.blocked')}</span>) },
      ]} />
      <FormModal open={invite} onClose={() => setInvite(false)} title={t('adm.team.invite')} fields={inviteFields} defaults={{ roles: ['support'] }} submitLabel={t('adm.team.sendInvite')}
        onSubmit={async (b) => { await post('/admin/team/members', b); load(); }} />
      <FormModal open={!!edit} onClose={() => setEdit(null)} title={edit ? `${edit.firstName || ''} ${edit.lastName || ''}` : ''} fields={editFields} row={edit as unknown as Values | null}
        onSubmit={async (b) => { await patch(`/admin/team/members/${edit!.id}`, { roles: b.roles, status: b.status }); load(); }} />
    </div>
  );
}

function Roles() {
  const { t } = useI18n();
  const { can } = useSession();
  const toast = useToast();
  const canWrite = can('team.manage');
  const [data, setData] = useState<{ roles: Role[]; permissions: Perm[] } | null>(null);
  const [edit, setEdit] = useState<Partial<Role> | null>(null);
  const [drop, setDrop] = useState<Role | null>(null);
  const load = useCallback(() => { get<{ roles: Role[]; permissions: Perm[] }>('/admin/team/roles').then(setData).catch((e) => toast.error(errorText(e))); }, [toast]);
  useEffect(() => { load(); }, [load]);
  const remove = async () => { if (!drop) return; try { await del(`/admin/team/roles/${drop.id}`); setDrop(null); load(); } catch (e) { toast.error(errorText(e)); setDrop(null); } };
  return (
    <div className="stack">
      {canWrite && <div className="spread"><span className="muted small">{t('adm.team.rolesSub')}</span><button className="btn btn-sm" onClick={() => setEdit({ name: '', description: '', permissions: ['dashboard.read'] })}><Icon name="plus" size={16} />{t('adm.team.addRole')}</button></div>}
      {!data ? <div className="skeleton" style={{ height: 200, borderRadius: 18 }} /> : (
        <div className="adm-gallery" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}>
          {data.roles.map((r) => (
            <div key={r.id} className="card" style={{ padding: 16, display: 'grid', gap: 8 }}>
              <div className="spread"><b>{r.name}</b>{r.isSystem && <span className="badge"><Icon name="lock" size={11} /> {t('adm.team.system')}</span>}</div>
              <p className="muted small" style={{ margin: 0 }}>{r.description}</p>
              <div className="muted xs">{r.permissions.includes('*') ? t('adm.team.allAccess') : t('adm.team.permCount', { n: r.permissions.length })} · {t('adm.team.users', { n: r._count?.users ?? 0 })}</div>
              {canWrite && !r.isSystem && <div className="row"><button className="btn btn-sm btn-soft" onClick={() => setEdit(r)}><Icon name="pencil" size={14} />{t('common.edit')}</button><button className="btn btn-icon btn-sm btn-danger-soft" onClick={() => setDrop(r)} aria-label={t('common.delete')}><Icon name="trash" size={14} /></button></div>}
            </div>
          ))}
        </div>
      )}
      {edit && data && <RoleForm role={edit} perms={data.permissions} onClose={() => setEdit(null)} onDone={() => { setEdit(null); load(); }} />}
      <ConfirmModal open={!!drop} onClose={() => setDrop(null)} onConfirm={remove} danger title={t('adm.deleteTitle')} text={t('adm.deleteText')} confirmLabel={t('common.delete')} />
    </div>
  );
}

function RoleForm({ role, perms, onClose, onDone }: { role: Partial<Role>; perms: Perm[]; onClose: () => void; onDone: () => void }) {
  const { t } = useI18n();
  const toast = useToast();
  const [name, setName] = useState(role.name || '');
  const [desc, setDesc] = useState(role.description || '');
  const [sel, setSel] = useState<string[]>(role.permissions || []);
  const [busy, setBusy] = useState(false);
  const groups = useMemo(() => { const g: Record<string, Perm[]> = {}; for (const p of perms.filter((x) => x.key !== '*')) (g[p.group] ||= []).push(p); return g; }, [perms]);
  const toggle = (k: string) => setSel((s) => (s.includes(k) ? s.filter((x) => x !== k) : [...s, k]));
  const save = async () => {
    if (!name.trim()) return; setBusy(true);
    try { const body = { name: name.trim(), description: desc, permissions: sel }; if (role.id) await patch(`/admin/team/roles/${role.id}`, body); else await post('/admin/team/roles', body); toast.ok(t('common.saved')); onDone(); } catch (e) { toast.error(errorText(e)); }
    setBusy(false);
  };
  return (
    <Modal open onClose={onClose} wide title={role.id ? t('common.edit') : t('adm.team.addRole')} footer={<><button className="btn btn-ghost" onClick={onClose}>{t('common.cancel')}</button><button className="btn" onClick={save} disabled={busy || !name.trim()}>{busy ? <span className="spinner" /> : t('common.save')}</button></>}>
      <div className="stack">
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder={t('adm.name')} maxLength={40} />
        <input className="input" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder={t('adm.description')} maxLength={120} />
        {Object.entries(groups).map(([g, list]) => (
          <div key={g} className="card-flat stack" style={{ gap: 6 }}>
            <b className="small">{t(`adm.team.group.${g}`)}</b>
            {list.map((p) => <label key={p.key} className="row small" style={{ padding: '4px 0' }}><input type="checkbox" checked={sel.includes(p.key)} onChange={() => toggle(p.key)} style={{ width: 18, height: 18, accentColor: 'var(--primary)' }} />{p.description}</label>)}
          </div>
        ))}
      </div>
    </Modal>
  );
}
