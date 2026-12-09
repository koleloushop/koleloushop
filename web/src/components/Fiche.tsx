'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/lib/toast';
import { errorText } from '@/lib/api';
import { Icon } from './Icon';
import { ImageField } from './admin/form';
import { InfoTip } from './admin/InfoTip';
import { fileUrl } from '@/lib/format';

export interface FicheField {
  key: string;
  label: string;
  type?: 'text' | 'email' | 'tel' | 'number' | 'select' | 'textarea' | 'switch' | 'url' | 'color' | 'password' | 'image' | 'money';
  options?: { value: string; label: string }[];
  placeholder?: string;
  /** Jamais modifiable (ex. e-mail de connexion). */
  readOnly?: boolean;
  span2?: boolean;
  /** Affichage personnalisé en lecture. */
  render?: (v: unknown) => ReactNode;
  hint?: string;
  required?: boolean;
  /** Sujet d'aide : ajoute l'icône « i » (lib/dict-help.ts). */
  help?: string; half?: boolean;
}

type Values = Record<string, unknown>;

/**
 * Fiche de données enregistrées : tous les champs sont FERMÉS (lecture seule) tant que
 * l'utilisateur n'a pas appuyé sur « Modifier ». Boutons Enregistrer / Annuler ensuite.
 */
export function Fiche({ title, icon = 'user', fields, values, onSave, canEdit = true, extra, startOpen }: {
  title: string; icon?: string; fields: FicheField[]; values: Values; onSave: (v: Values) => Promise<void>; canEdit?: boolean; extra?: ReactNode; startOpen?: boolean;
}) {
  const { t } = useI18n();
  const toast = useToast();
  const [editing, setEditing] = useState(!!startOpen);
  const [draft, setDraft] = useState<Values>(values);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (!editing) setDraft(values); }, [values, editing]);

  const show = (f: FicheField): ReactNode => {
    const v = values[f.key];
    if (f.render) return f.render(v);
    if (f.type === 'switch') return v ? t('common.yes') : t('common.no');
    if (f.type === 'select') return f.options?.find((o) => o.value === String(v ?? ''))?.label || (v ? String(v) : '—');
    if (f.type === 'password') return '••••••••';
    if (f.type === 'image') return v ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={fileUrl(String(v)) || ''} alt="" style={{ height: 56, maxWidth: '100%', borderRadius: 10, background: 'var(--surface)', objectFit: 'contain' }} /> : '—';
    if (f.type === 'color') return v ? <span className="row"><i style={{ width: 18, height: 18, borderRadius: 6, background: String(v), border: '1px solid var(--border)' }} />{String(v)}</span> : '—';
    return v === null || v === undefined || v === '' ? '—' : String(v);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const out: Values = {};
      for (const f of fields) if (!f.readOnly && f.key in draft) out[f.key] = draft[f.key];
      await onSave(out);
      setEditing(false);
      toast.ok(t('common.saved'));
    } catch (err) { toast.error(errorText(err)); } finally { setBusy(false); }
  };

  return (
    <form className={`card fiche ${editing ? 'editing' : ''}`} onSubmit={submit}>
      <div className="fiche-head">
        <h3 className="card-title" style={{ margin: 0 }}><span className="fiche-icon"><Icon name={icon} size={19} /></span>{title}</h3>
        {canEdit && !editing && <button type="button" className="btn btn-soft btn-sm" onClick={() => setEditing(true)}><Icon name="pencil" size={15} />{t('common.edit')}</button>}
      </div>
      <div className="fiche-body form-grid cols-2">
        {fields.map((f) => (
          <div key={f.key} className={`fiche-item ${f.span2 ? 'span-2' : ''} ${['number', 'select', 'switch', 'color', 'money'].includes(f.type || '') && !f.span2 || f.half ? 'short' : ''}`}>
            <div className="k">{f.label}{f.help && <InfoTip topic={f.help} />}</div>
            {!editing || f.readOnly ? <div className="v">{show(f)}</div> : f.type === 'select' ? (
              <select className="select" value={String(draft[f.key] ?? '')} onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}>
                {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            ) : f.type === 'textarea' ? (
              <textarea className="textarea" rows={3} value={String(draft[f.key] ?? '')} placeholder={f.placeholder} onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })} />
            ) : f.type === 'image' ? (
              <ImageField value={String(draft[f.key] ?? '')} onChange={(x) => setDraft({ ...draft, [f.key]: x })} />
            ) : f.type === 'color' ? (
              <div className="row"><input type="color" className="adm-color" value={String(draft[f.key] || '#531B24')} onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value.toUpperCase() })} /><input className="input" value={String(draft[f.key] ?? '')} maxLength={9} onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })} /></div>
            ) : f.type === 'switch' ? (
              <label className="switch" style={{ marginTop: 4 }}><input type="checkbox" checked={!!draft[f.key]} onChange={(e) => setDraft({ ...draft, [f.key]: e.target.checked })} /><span /></label>
            ) : (
              <input className="input" type={f.type || 'text'} value={String(draft[f.key] ?? '')} placeholder={f.placeholder} required={f.required}
                onChange={(e) => setDraft({ ...draft, [f.key]: f.type === 'number' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value })} />
            )}
            {editing && f.hint && !f.readOnly && <div className="hint xs muted" style={{ marginTop: 4 }}>{f.hint}</div>}
          </div>
        ))}
      </div>
      {extra}
      {editing && (
        <div className="fiche-actions">
          <button className="btn" disabled={busy}>{busy ? <span className="spinner" /> : <><Icon name="check" size={17} />{t('common.save')}</>}</button>
          <button type="button" className="btn btn-ghost" onClick={() => { setDraft(values); setEditing(false); }}>{t('common.cancel')}</button>
        </div>
      )}
    </form>
  );
}
