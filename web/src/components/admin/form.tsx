'use client';
import { useState, type ReactNode } from 'react';
import { useI18n } from '@/lib/i18n';
import { fromCents, toCents } from '@/lib/admin';
import { Icon } from '../Icon';
import { MediaPicker, mediaThumb } from './MediaPicker';
import { EntityPicker } from './Pickers';
import { fileUrl } from '@/lib/format';

export type FieldType = 'text' | 'email' | 'url' | 'number' | 'money' | 'select' | 'switch' | 'textarea' | 'date' | 'datetime' | 'color' | 'tags' | 'i18n' | 'i18n-area' | 'multi' | 'image' | 'products' | 'variants';
export interface FieldSpec {
  key: string; label: string; type?: FieldType; options?: { value: string; label: string }[];
  required?: boolean; hint?: string; span2?: boolean; step?: number; min?: number; placeholder?: string;
  /** Champ visible seulement si la condition est vraie. */
  when?: (v: Values) => boolean;
  /** Bloqué en modification (ex. code unique). */
  lockOnEdit?: boolean;
}
export type Values = Record<string, unknown>;

const isoLocal = (v: unknown) => { if (!v) return ''; const d = new Date(String(v)); if (isNaN(+d)) return ''; return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };

/** Valeurs de la base → valeurs du formulaire. */
export function toForm(fields: FieldSpec[], row: Values | null, locales: string[]): Values {
  const out: Values = {};
  for (const f of fields) {
    const v = row?.[f.key];
    switch (f.type) {
      case 'money': out[f.key] = row ? fromCents(v as number) : ''; break;
      case 'date': out[f.key] = v ? String(v).slice(0, 10) : ''; break;
      case 'datetime': out[f.key] = isoLocal(v); break;
      case 'tags': case 'multi': case 'products': case 'variants': out[f.key] = Array.isArray(v) ? v : []; break;
      case 'i18n': case 'i18n-area': { const o = (v && typeof v === 'object' ? v : {}) as Record<string, string>; out[f.key] = Object.fromEntries(locales.map((l) => [l, o[l] ?? ''])); break; }
      case 'switch': out[f.key] = row ? !!v : f.key === 'isActive'; break;
      case 'select': out[f.key] = v === undefined || v === null ? (f.options?.[0]?.value ?? '') : String(v); break;
      default: out[f.key] = v === undefined || v === null ? '' : v;
    }
  }
  return out;
}

/** Valeurs du formulaire → corps de requête. Les champs vides deviennent null (ou sont omis s'ils sont facultatifs). */
export function toBody(fields: FieldSpec[], v: Values): Values {
  const out: Values = {};
  for (const f of fields) {
    if (f.when && !f.when(v)) continue;
    const x = v[f.key];
    switch (f.type) {
      case 'money': out[f.key] = toCents(x as string); break;
      case 'number': out[f.key] = x === '' || x === null || x === undefined ? (f.required ? 0 : null) : Number(x); break;
      case 'date': out[f.key] = x ? new Date(`${x}T00:00:00`).toISOString() : null; break;
      case 'datetime': out[f.key] = x ? new Date(String(x)).toISOString() : null; break;
      case 'i18n': case 'i18n-area': out[f.key] = Object.fromEntries(Object.entries((x || {}) as Record<string, string>).filter(([, s]) => s && s.trim())); break;
      case 'text': case 'email': case 'url': case 'textarea': case 'color': out[f.key] = x === '' || x === undefined ? (f.required ? '' : undefined) : x; break;
      case 'image': out[f.key] = x ? x : null; break;
      default: out[f.key] = x;
    }
  }
  return out;
}

/** Génère les champs d'un formulaire à partir de leur description. */
export function FormFields({ fields, values, onChange, editing }: { fields: FieldSpec[]; values: Values; onChange: (v: Values) => void; editing?: boolean }) {
  const { languages } = useI18n();
  const set = (k: string, x: unknown) => onChange({ ...values, [k]: x });
  const locales = languages.filter((l) => l.isActive).map((l) => l.code);
  return (
    <div className="form-grid cols-2">
      {fields.filter((f) => !f.when || f.when(values)).map((f) => {
        const lock = !!(editing && f.lockOnEdit);
        const common = { disabled: lock, required: f.required, placeholder: f.placeholder };
        let input: ReactNode;
        switch (f.type) {
          case 'select': input = <select className="select" value={String(values[f.key] ?? '')} onChange={(e) => set(f.key, e.target.value)} disabled={lock}>{f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>; break;
          case 'switch': input = <label className="switch"><input type="checkbox" checked={!!values[f.key]} onChange={(e) => set(f.key, e.target.checked)} /><span /></label>; break;
          case 'textarea': input = <textarea className="textarea" rows={4} value={String(values[f.key] ?? '')} onChange={(e) => set(f.key, e.target.value)} {...common} />; break;
          case 'money': input = <div className="adm-money"><span>$</span><input className="input" type="number" inputMode="decimal" step="0.01" min="0" value={String(values[f.key] ?? '')} onChange={(e) => set(f.key, e.target.value)} {...common} /></div>; break;
          case 'number': input = <input className="input" type="number" inputMode="decimal" step={f.step ?? 1} min={f.min} value={String(values[f.key] ?? '')} onChange={(e) => set(f.key, e.target.value)} {...common} />; break;
          case 'date': input = <input className="input" type="date" value={String(values[f.key] ?? '')} onChange={(e) => set(f.key, e.target.value)} {...common} />; break;
          case 'datetime': input = <input className="input" type="datetime-local" value={String(values[f.key] ?? '')} onChange={(e) => set(f.key, e.target.value)} {...common} />; break;
          case 'color': input = <div className="row"><input type="color" className="adm-color" value={String(values[f.key] || '#531B24')} onChange={(e) => set(f.key, e.target.value)} /><input className="input" value={String(values[f.key] ?? '')} onChange={(e) => set(f.key, e.target.value)} maxLength={9} /></div>; break;
          case 'products': case 'variants': input = <EntityPicker mode={f.type} value={(values[f.key] as string[]) || []} onChange={(x) => set(f.key, x)} />; break;
          case 'image': input = <ImageField value={String(values[f.key] ?? '')} onChange={(x) => set(f.key, x)} />; break;
          case 'tags': input = <TagsInput value={(values[f.key] as string[]) || []} onChange={(x) => set(f.key, x)} placeholder={f.placeholder} />; break;
          case 'multi': input = <div className="chips" style={{ flexWrap: 'wrap', overflow: 'visible' }}>{f.options?.map((o) => { const on = ((values[f.key] as string[]) || []).includes(o.value); return <button type="button" key={o.value} className={`chip ${on ? 'active' : ''}`} onClick={() => set(f.key, on ? (values[f.key] as string[]).filter((x) => x !== o.value) : [...((values[f.key] as string[]) || []), o.value])}>{o.label}</button>; })}</div>; break;
          case 'i18n': case 'i18n-area': input = (
            <div className="col" style={{ gap: 8 }}>
              {locales.map((l) => { const cur = ((values[f.key] || {}) as Record<string, string>)[l] ?? ''; const upd = (s: string) => set(f.key, { ...((values[f.key] || {}) as Record<string, string>), [l]: s }); return (
                <div key={l} className="row" style={{ alignItems: f.type === 'i18n-area' ? 'flex-start' : 'center' }}>
                  <span className="badge" style={{ minWidth: 34, justifyContent: 'center' }}>{l.toUpperCase()}</span>
                  {f.type === 'i18n-area' ? <textarea className="textarea" rows={3} value={cur} onChange={(e) => upd(e.target.value)} /> : <input className="input" value={cur} onChange={(e) => upd(e.target.value)} />}
                </div>
              ); })}
            </div>
          ); break;
          default: input = <input className="input" type={f.type || 'text'} value={String(values[f.key] ?? '')} onChange={(e) => set(f.key, e.target.value)} {...common} />;
        }
        return (
          <div key={f.key} className={`field ${f.span2 || ['textarea', 'i18n', 'i18n-area', 'multi', 'tags', 'products', 'variants'].includes(f.type || '') ? 'span-2' : ''}`}>
            <label>{f.label}{f.required && ' *'}</label>
            {input}
            {f.hint && <span className="hint xs muted">{f.hint}</span>}
          </div>
        );
      })}
    </div>
  );
}

export function TagsInput({ value, onChange, placeholder }: { value: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  const [text, setText] = useState('');
  const add = () => { const x = text.trim(); if (x && !value.includes(x)) onChange([...value, x]); setText(''); };
  return (
    <div className="adm-tags">
      {value.map((tag) => <span key={tag} className="badge badge-primary">{tag}<button type="button" onClick={() => onChange(value.filter((x) => x !== tag))} aria-label="×"><Icon name="x" size={11} stroke={2.6} /></button></span>)}
      <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(); } }} onBlur={add} placeholder={placeholder} />
    </div>
  );
}

/** Choix d'une image de la médiathèque (l'adresse est enregistrée). */
export function ImageField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const src = value ? fileUrl(value) : null;
  return (
    <div className="row" style={{ gap: 12 }}>
      <button type="button" className="adm-img" style={{ width: 84, flex: 'none' }} onClick={() => setOpen(true)} aria-label={t('adm.media.choose')}>
        {src ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={src} alt="" /> : <span style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', color: 'var(--muted)' }}><Icon name="image" size={26} /></span>}
      </button>
      <div className="col" style={{ gap: 6 }}>
        <button type="button" className="btn btn-soft btn-sm" onClick={() => setOpen(true)}>{t('adm.media.choose')}</button>
        {value && <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange('')}>{t('common.remove')}</button>}
      </div>
      <MediaPicker open={open} onClose={() => setOpen(false)} onPick={(m) => { const p = m[0]; if (p) onChange(mediaThumb(p, 800) || p.url); }} />
    </div>
  );
}
