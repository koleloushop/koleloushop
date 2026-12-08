'use client';
import { useState, type ReactNode } from 'react';
import { del, patch, post, put, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { useToast } from '@/lib/toast';
import { useAdminList } from '@/lib/admin';
import { Icon } from '../Icon';
import { Modal, ConfirmModal } from '../Modal';
import { DataTable, PageHead, StatePager, Toolbar, useSearch, type Column } from './ui';
import { FormFields, toBody, toForm, type FieldSpec, type Values, translateForm } from './form';

export type Row = { id: string } & Record<string, unknown>;
export interface CrudConfig {
  title: string; sub?: string; path: string;
  cols: Column<Row>[]; fields: FieldSpec[];
  /** Droit nécessaire pour créer / modifier / supprimer. */
  perm: string;
  update?: 'PUT' | 'PATCH';
  paged?: boolean; search?: boolean; query?: Record<string, string>;
  noCreate?: boolean; noDelete?: (r: Row) => boolean; noEdit?: boolean;
  /** Valeurs par défaut du formulaire de création. */
  defaults?: Values;
  /** Adaptation du corps avant envoi / des données avant affichage. */
  beforeSave?: (body: Values, raw: Values, row: Row | null) => Values;
  prepare?: (row: Row) => Row;
  extraActions?: (row: Row, reload: () => void) => ReactNode;
  header?: ReactNode;
  addLabel?: string;
  wide?: boolean;
  /** Sans titre de page : pour l'intégrer dans un onglet. */
  embedded?: boolean;
}

/** Écran d'administration générique : liste + création + modification + suppression, piloté par une configuration. */
export function Crud({ cfg }: { cfg: CrudConfig }) {
  const { t, languages } = useI18n();
  const { can } = useSession();
  const toast = useToast();
  const [q, dq, setQ] = useSearch();
  const { data, reload, page, setPage } = useAdminList<Row>(cfg.path, { ...(cfg.query || {}), q: cfg.search ? dq : undefined }, { paged: cfg.paged === true });
  const [edit, setEdit] = useState<{ row: Row | null; values: Values; initial: Values } | null>(null);
  const [drop, setDrop] = useState<Row | null>(null);
  const [busy, setBusy] = useState(false);
  const locales = languages.filter((l) => l.isActive).map((l) => l.code);
  const canWrite = can(cfg.perm);

  const open = (row: Row | null) => { const values = { ...toForm(cfg.fields, row ? (cfg.prepare ? cfg.prepare(row) : row) : null, locales), ...(row ? {} : cfg.defaults || {}) }; setEdit({ row, values, initial: values }); };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!edit) return;
    setBusy(true);
    try {
      // Le français suffit : les autres langues sont traduites ici, avant l'envoi.
      const values = await translateForm(cfg.fields, edit.values, edit.initial, languages);
      let body = toBody(cfg.fields, values);
      if (cfg.beforeSave) body = cfg.beforeSave(body, values, edit.row);
      if (edit.row) await (cfg.update === 'PATCH' ? patch : put)(`${cfg.path}/${edit.row.id}`, body); else await post(cfg.path, body);
      setEdit(null); toast.ok(t('common.saved')); void reload();
    } catch (err) { toast.error(errorText(err)); } finally { setBusy(false); }
  };
  const remove = async () => {
    if (!drop) return;
    setBusy(true);
    try { await del(`${cfg.path}/${drop.id}`); setDrop(null); void reload(); } catch (err) { toast.error(errorText(err)); } finally { setBusy(false); }
  };

  return (
    <div className="stack">
      {cfg.embedded
        ? (canWrite && !cfg.noCreate && <div className="spread"><span className="muted small">{cfg.sub}</span><button className="btn btn-sm" onClick={() => open(null)}><Icon name="plus" size={16} />{cfg.addLabel || t('adm.add')}</button></div>)
        : <PageHead title={cfg.title} sub={cfg.sub} actions={canWrite && !cfg.noCreate && <button className="btn btn-sm" onClick={() => open(null)}><Icon name="plus" size={16} />{cfg.addLabel || t('adm.add')}</button>} />}
      {cfg.header}
      {cfg.search && <Toolbar q={q} onQ={setQ} />}
      <DataTable<Row> cols={cfg.cols} rows={data?.items || null} onRow={canWrite && !cfg.noEdit ? open : undefined}
        actions={canWrite ? (r) => <>
          {cfg.extraActions?.(r, reload)}
          {!cfg.noEdit && <button className="btn btn-icon btn-sm btn-soft" onClick={() => open(r)} aria-label={t('common.edit')}><Icon name="pencil" size={15} /></button>}
          {!(cfg.noDelete?.(r)) && <button className="btn btn-icon btn-sm btn-danger-soft" onClick={() => setDrop(r)} aria-label={t('common.delete')}><Icon name="trash" size={15} /></button>}
        </> : undefined} />
      {data && <StatePager page={page} pages={data.pages} onChange={setPage} />}
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.row ? t('common.edit') : cfg.addLabel || t('adm.add')} wide={cfg.wide}>
        {edit && (
          <form className="stack" onSubmit={save}>
            <FormFields fields={cfg.fields} values={edit.values} onChange={(values) => setEdit({ ...edit, values })} editing={!!edit.row} />
            <button className="btn btn-block" disabled={busy}>{busy ? <span className="spinner" /> : t('common.save')}</button>
          </form>
        )}
      </Modal>
      <ConfirmModal open={!!drop} onClose={() => setDrop(null)} onConfirm={remove} busy={busy} danger title={t('adm.deleteTitle')} text={t('adm.deleteText')} confirmLabel={t('common.delete')} />
    </div>
  );
}
