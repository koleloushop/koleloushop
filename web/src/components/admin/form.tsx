'use client';
import { useState, type ReactNode } from 'react';
import { useI18n } from '@/lib/i18n';
import { fromCents, toCents } from '@/lib/admin';
import { Icon } from '../Icon';
import { MediaPicker, mediaThumb } from './MediaPicker';
import { EntityPicker } from './Pickers';
import { Dropdown } from './Dropdown';
import { Lbl } from './InfoTip';
import { fileUrl } from '@/lib/format';
import { autoTranslate, contentLocales, type I18nMap } from '@/lib/content-locale';

export type FieldType = 'text' | 'email' | 'url' | 'number' | 'money' | 'select' | 'switch' | 'textarea' | 'date' | 'datetime' | 'color' | 'tags' | 'i18n' | 'i18n-area' | 'multi' | 'image' | 'products' | 'variants';
export interface FieldSpec {
  key: string; label: string; type?: FieldType; options?: { value: string; label: string }[];
  required?: boolean; hint?: string; /** Sujet d'aide : ajoute l'icône « i » (voir lib/dict-help.ts). */ help?: string; span2?: boolean; /** Se range par deux avec le champ voisin (prénom/nom, ville/code postal…). */ half?: boolean; step?: number; min?: number; placeholder?: string;
  /** Champ visible seulement si la condition est vraie. */
  when?: (v: Values) => boolean;
  /** Bloqué en modification (ex. code unique). */
  lockOnEdit?: boolean;
}
export type Values = Record<string, unknown>;
/** Aide ajoutée d'office à ces champs, partout où ils existent. */
const HELP_BY_KEY: Record<string, string> = { position: 'position', startsAt: 'schedule', endsAt: 'schedule' };
/** Champs courts : rangés par deux, même sur mobile. */
const SHORT = ['number', 'money', 'date', 'datetime', 'select', 'switch', 'color'];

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
      // « Ordre » laissé vide : on ne l'envoie pas (la base met sa valeur par défaut) ; ailleurs, vide = effacer (null).
      case 'number': out[f.key] = x === '' || x === null || x === undefined ? (f.required ? 0 : f.key === 'position' ? undefined : null) : Number(x); break;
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
  const set = (k: string, x: unknown) => onChange({ ...values, [k]: x });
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
          case 'multi': {
            const cur = (values[f.key] as string[]) || [];
            // Peu de choix : pastilles ; sinon liste déroulante (recherche, choix multiple).
            input = (f.options?.length ?? 0) <= 4
              ? <div className="chips" style={{ flexWrap: 'wrap', overflow: 'visible', padding: 0 }}>{f.options?.map((o) => { const on = cur.includes(o.value); return <button type="button" key={o.value} className={`chip ${on ? 'active' : ''}`} onClick={() => set(f.key, on ? cur.filter((x) => x !== o.value) : [...cur, o.value])}>{o.label}</button>; })}</div>
              : <Dropdown multiple options={f.options || []} value={cur} onChange={(x) => set(f.key, x)} placeholder={f.placeholder || f.label} title={f.label} />;
            break;
          }
          case 'i18n': case 'i18n-area': input = <I18nInput value={(values[f.key] || {}) as I18nMap} onChange={(x) => set(f.key, x)} area={f.type === 'i18n-area'} required={f.required} placeholder={f.placeholder} />; break;
          default: input = <input className="input" type={f.type || 'text'} value={String(values[f.key] ?? '')} onChange={(e) => set(f.key, e.target.value)} {...common} />;
        }
        return (
          <div key={f.key} className={`field ${f.span2 || ['textarea', 'i18n', 'i18n-area', 'multi', 'tags', 'products', 'variants', 'image'].includes(f.type || '') || (f.type === 'select' && (f.options ?? []).some((o) => o.label.length > 16)) ? 'span-2' : f.half || SHORT.includes(f.type || '') ? 'short' : ''}`}>
            <Lbl help={f.help ?? HELP_BY_KEY[f.key]} required={f.required}>{f.label}</Lbl>
            {input}
            {f.hint && <span className="hint">{f.hint}</span>}
          </div>
        );
      })}
    </div>
  );
}

/**
 * Champ multilingue : on écrit seulement dans la langue par défaut (le français au départ).
 * Les autres langues sont traduites automatiquement à l'enregistrement ; le bouton « Traductions »
 * permet de les voir et de les corriger à la main.
 */
export function I18nInput({ value, onChange, area, required, placeholder, rows = 3, maxLength }: {
  value: I18nMap; onChange: (v: I18nMap) => void; area?: boolean; required?: boolean; placeholder?: string; rows?: number; maxLength?: number;
}) {
  const { t, languages } = useI18n();
  const { main, others } = contentLocales(languages);
  const [open, setOpen] = useState(false);
  const v = value || {};
  const upd = (l: string, x: string) => onChange({ ...v, [l]: x });
  const done = others.filter((l) => (v[l] || '').trim()).length;
  const box = (l: string, ph?: string) => (area
    ? <textarea className="textarea" rows={rows} value={v[l] ?? ''} onChange={(e) => upd(l, e.target.value)} placeholder={ph} maxLength={maxLength} required={l === main && required} />
    : <input className="input" value={v[l] ?? ''} onChange={(e) => upd(l, e.target.value)} placeholder={ph} maxLength={maxLength} required={l === main && required} />);
  return (
    <div className="i18n-field">
      {box(main, placeholder)}
      {others.length > 0 && (
        <button type="button" className="i18n-toggle" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          <Icon name="globe" size={13} />
          <span>{t('adm.i18n.translations')} · {others.map((l) => l.toUpperCase()).join(', ')}</span>
          <span className={`i18n-state ${done === others.length ? 'ok' : ''}`}>{done === others.length ? t('adm.i18n.ready') : t('adm.i18n.auto')}</span>
          <Icon name={open ? 'up' : 'down'} size={13} />
        </button>
      )}
      {open && (
        <div className="i18n-others">
          {others.map((l) => (
            <div key={l} className="row" style={{ alignItems: area ? 'flex-start' : 'center' }}>
              <span className="badge i18n-badge">{l.toUpperCase()}</span>
              {box(l, t('adm.i18n.autoPh'))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Bouton « Traductions » pour les formulaires rangés par langue (pages, blocs, produits) :
 * replié, on édite le français ; ouvert, on peut choisir une autre langue pour la corriger.
 */
export function TranslationsToggle({ lang, onLang, isFilled }: { lang: string; onLang: (l: string) => void; isFilled: (l: string) => boolean }) {
  const { t, languages } = useI18n();
  const { main, others } = contentLocales(languages);
  const [open, setOpen] = useState(lang !== main);
  if (!others.length) return null;
  const all = others.every(isFilled);
  return (
    <div className="stack" style={{ gap: 8 }}>
      <button type="button" className="i18n-toggle" onClick={() => { setOpen((o) => !o); onLang(main); }} aria-expanded={open}>
        <Icon name="globe" size={13} /><span>{t('adm.i18n.translations')} · {others.map((l) => l.toUpperCase()).join(', ')}</span>
        <span className={`i18n-state ${all ? 'ok' : ''}`}>{all ? t('adm.i18n.ready') : t('adm.i18n.auto')}</span>
        <Icon name={open ? 'up' : 'down'} size={13} />
      </button>
      {open && (
        <div className="chips">
          {[main, ...others].map((l) => <button type="button" key={l} className={`chip ${lang === l ? 'active' : ''}`} onClick={() => onLang(l)}>{languages.find((x) => x.code === l)?.name || l.toUpperCase()}{l !== main && !isFilled(l) ? ' •' : ''}</button>)}
        </div>
      )}
    </div>
  );
}

/** Avant l'enregistrement : traduit les champs multilingues du formulaire dans les autres langues actives. */
export async function translateForm(fields: FieldSpec[], values: Values, initial: Values | null | undefined, languages: Parameters<typeof contentLocales>[0]): Promise<Values> {
  const { main, others } = contentLocales(languages);
  const keys = fields.filter((f) => (f.type === 'i18n' || f.type === 'i18n-area') && (!f.when || f.when(values))).map((f) => f.key);
  if (!keys.length || !others.length) return values;
  const res = await autoTranslate(Object.fromEntries(keys.map((k) => [k, { value: (values[k] || {}) as I18nMap, initial: (initial?.[k] || {}) as I18nMap }])), main, others);
  return { ...values, ...res };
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
/**
 * Choix d'une photo dans la médiathèque. `placeholder` : photo affichée tant que rien n'est choisi
 * (photo d'origine de la boutique) ; `size` : largeur de la version utilisée (1600 pour un bandeau).
 */
export function ImageField({ value, onChange, placeholder, size = 800 }: { value: string; onChange: (v: string) => void; placeholder?: string; size?: number }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const src = value ? fileUrl(value) : null;
  return (
    <div className="row" style={{ gap: 12 }}>
      <button type="button" className="adm-img" style={{ width: 84, flex: 'none' }} onClick={() => setOpen(true)} aria-label={t('adm.media.choose')}>
        {src ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={src} alt="" />
          : placeholder ? <>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={placeholder} alt="" style={{ opacity: .55 }} /><span className="adm-img-def">{t('adm.slot.default')}</span></>
          : <span style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', color: 'var(--muted)' }}><Icon name="image" size={26} /></span>}
      </button>
      <div className="col" style={{ gap: 6 }}>
        <button type="button" className="btn btn-soft btn-sm" onClick={() => setOpen(true)}>{t(value || placeholder ? 'adm.slot.replace' : 'adm.media.choose')}</button>
        {value && <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange('')}>{t(placeholder ? 'adm.slot.reset' : 'common.remove')}</button>}
      </div>
      <MediaPicker open={open} onClose={() => setOpen(false)} onPick={(m) => { const p = m[0]; if (p) onChange(mediaThumb(p, size) || p.url); }} />
    </div>
  );
}
