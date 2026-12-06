'use client';
import { useCallback, useEffect, useState } from 'react';
import { get, post, put, del, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/lib/toast';
import { Icon } from '@/components/Icon';
import { Modal, ConfirmModal } from '@/components/Modal';
import { AddressForm, AddressView, EMPTY_ADDRESS } from '@/components/AddressForm';
import type { Address } from '@/lib/types';

const KEYS = ['label', 'firstName', 'lastName', 'company', 'line1', 'line2', 'city', 'state', 'zip', 'country', 'phone', 'instructions', 'isDefaultShipping', 'isDefaultBilling'] as const;
/** Ne garde que les champs acceptés par le backend (les valeurs vides deviennent absentes). */
const clean = (a: Address, extra: Partial<Address> = {}): Record<string, unknown> => {
  const out: Record<string, unknown> = {};
  const src = { ...a, ...extra } as Record<string, unknown>;
  for (const k of KEYS) { const v = src[k]; if (v !== undefined && v !== null && v !== '') out[k] = v; }
  return out;
};

export default function AddressesPage() {
  const { t } = useI18n();
  const toast = useToast();
  const [rows, setRows] = useState<Address[] | null>(null);
  const [edit, setEdit] = useState<Address | null>(null);
  const [drop, setDrop] = useState<Address | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => get<Address[]>('/me/addresses').then(setRows).catch(() => setRows([])), []);
  useEffect(() => { void load(); }, [load]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!edit) return;
    setBusy(true);
    try {
      if (edit.id) await put(`/me/addresses/${edit.id}`, clean(edit)); else await post('/me/addresses', clean(edit, { isDefaultShipping: !rows?.length }));
      setEdit(null); await load(); toast.ok(t('common.saved'));
    } catch (err) { toast.error(errorText(err)); } finally { setBusy(false); }
  };
  const makeDefault = async (a: Address, kind: 'isDefaultShipping' | 'isDefaultBilling') => {
    try { await put(`/me/addresses/${a.id}`, clean(a, { [kind]: true })); await load(); toast.ok(t('common.saved')); } catch (err) { toast.error(errorText(err)); }
  };
  const remove = async () => {
    if (!drop?.id) return;
    setBusy(true);
    try { await del(`/me/addresses/${drop.id}`); setDrop(null); await load(); } catch (err) { toast.error(errorText(err)); } finally { setBusy(false); }
  };

  return (
    <div className="stack">
      <div className="spread"><h1>{t('account.addresses')}</h1><button className="btn btn-sm" onClick={() => setEdit({ ...EMPTY_ADDRESS })}><Icon name="plus" size={16} />{t('acc.addr.add')}</button></div>
      {!rows ? <div className="skeleton" style={{ height: 140 }} /> : rows.length === 0 ? (
        <div className="empty card"><Icon name="pin" size={60} /><h3>{t('acc.addr.empty')}</h3><p>{t('acc.addr.emptyText')}</p><button className="btn" onClick={() => setEdit({ ...EMPTY_ADDRESS })}>{t('acc.addr.add')}</button></div>
      ) : (
        <div className="grid grid-2">
          {rows.map((a, i) => (
            <div key={a.id} className="card rise col" style={{ animationDelay: `${i * 40}ms`, gap: 12 }}>
              <div className="spread">
                <b className="row"><Icon name="pin" size={18} />{a.label || t('acc.addr.address')}</b>
                <div className="row-wrap" style={{ gap: 6 }}>{a.isDefaultShipping && <span className="badge badge-primary">{t('acc.addr.defShip')}</span>}{a.isDefaultBilling && <span className="badge badge-info">{t('acc.addr.defBill')}</span>}</div>
              </div>
              <AddressView a={a} />
              <div className="row-wrap" style={{ marginTop: 'auto' }}>
                <button className="btn btn-soft btn-sm" onClick={() => setEdit({ ...a })}><Icon name="pencil" size={15} />{t('common.edit')}</button>
                {!a.isDefaultShipping && <button className="btn btn-ghost btn-sm" onClick={() => makeDefault(a, 'isDefaultShipping')}>{t('acc.addr.makeShip')}</button>}
                {!a.isDefaultBilling && <button className="btn btn-ghost btn-sm" onClick={() => makeDefault(a, 'isDefaultBilling')}>{t('acc.addr.makeBill')}</button>}
                <button className="btn btn-icon btn-sm btn-danger-soft" onClick={() => setDrop(a)} aria-label={t('common.delete')}><Icon name="trash" size={15} /></button>
              </div>
            </div>
          ))}
        </div>
      )}
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? t('acc.addr.edit') : t('acc.addr.add')} wide>
        {edit && (
          <form className="stack" onSubmit={save}>
            <AddressForm value={edit} onChange={setEdit} withLabel />
            <button className="btn btn-block" disabled={busy}>{busy ? <span className="spinner" /> : t('common.save')}</button>
          </form>
        )}
      </Modal>
      <ConfirmModal open={!!drop} onClose={() => setDrop(null)} onConfirm={remove} busy={busy} danger title={t('acc.addr.delete')} text={drop ? `${drop.line1}, ${drop.city}` : ''} confirmLabel={t('common.delete')} />
    </div>
  );
}
