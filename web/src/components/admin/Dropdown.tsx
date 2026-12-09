'use client';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '@/lib/i18n';
import { Icon } from '../Icon';

export interface DDOption { value: string; label: string; sub?: string; /** Niveau d'indentation (sous-rayon = 1). */ depth?: number }

interface Base { options: DDOption[]; placeholder?: string; searchable?: boolean; disabled?: boolean; title?: string; id?: string }
type Props = Base & ({ multiple: true; value: string[]; onChange: (v: string[]) => void } | { multiple?: false; value: string; onChange: (v: string) => void; clearable?: boolean });

/**
 * Liste déroulante moderne : remplace les murs de pastilles.
 * Mobile : feuille qui monte du bas, avec recherche. Ordinateur : menu sous le champ.
 * Choix multiple : les éléments choisis s'affichent en pastilles dans le champ.
 */
export function Dropdown(props: Props) {
  const { options, placeholder, disabled, title, id } = props;
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [mobile, setMobile] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const multiple = props.multiple === true;
  const selected = useMemo(() => (props.multiple ? props.value : props.value ? [props.value] : []), [props.multiple, props.value]);
  const searchable = props.searchable ?? options.length > 7;

  useEffect(() => { const m = window.matchMedia('(max-width: 639px)'); const f = () => setMobile(m.matches); f(); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []);

  useLayoutEffect(() => {
    if (!open) return;
    const upd = () => setRect(btn.current?.getBoundingClientRect() ?? null);
    upd();
    window.addEventListener('resize', upd); window.addEventListener('scroll', upd, true);
    return () => { window.removeEventListener('resize', upd); window.removeEventListener('scroll', upd, true); };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); } };
    const onDown = (e: MouseEvent) => { const n = e.target as Node; if (!pop.current?.contains(n) && !btn.current?.contains(n)) setOpen(false); };
    document.addEventListener('keydown', onKey, true); document.addEventListener('mousedown', onDown);
    return () => { document.removeEventListener('keydown', onKey, true); document.removeEventListener('mousedown', onDown); };
  }, [open]);
  useEffect(() => { if (!open) setQ(''); }, [open]);

  const labelOf = (v: string) => options.find((o) => o.value === v)?.label ?? v;
  const toggle = (v: string) => {
    if (props.multiple) props.onChange(selected.includes(v) ? selected.filter((x) => x !== v) : [...selected, v]);
    else { props.onChange(v); setOpen(false); }
  };
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? options.filter((o) => `${o.label} ${o.sub ?? ''}`.toLowerCase().includes(s)) : options;
  }, [options, q]);

  // Menu sous le champ, ou au-dessus s'il manque de la place (ordinateur seulement).
  const style: React.CSSProperties | undefined = !mobile && rect
    ? (() => { const below = window.innerHeight - rect.bottom; const up = below < 280 && rect.top > below; return { left: rect.left, width: Math.max(rect.width, 240), ...(up ? { bottom: window.innerHeight - rect.top + 6, maxHeight: Math.min(340, rect.top - 16) } : { top: rect.bottom + 6, maxHeight: Math.min(340, below - 16) }) }; })()
    : undefined;

  const trigger = (
    <button ref={btn} id={id} type="button" className={`dd-trigger ${open ? 'open' : ''} ${selected.length ? 'has' : ''}`} onClick={() => setOpen((o) => !o)} disabled={disabled} aria-haspopup="listbox" aria-expanded={open}>
      <span className="dd-value">
        {selected.length === 0 && <span className="dd-ph">{placeholder || t('dd.choose')}</span>}
        {!multiple && selected.length > 0 && <span className="dd-one">{labelOf(selected[0])}</span>}
        {multiple && selected.slice(0, 2).map((v) => <span key={v} className="dd-pill">{labelOf(v)}</span>)}
        {multiple && selected.length > 2 && <span className="dd-pill more">+{selected.length - 2}</span>}
      </span>
      {multiple && selected.length > 0 && <span className="dd-count">{selected.length}</span>}
      <Icon name="down" size={16} />
    </button>
  );

  return (
    <div className="dd">
      {trigger}
      {open && typeof document !== 'undefined' && createPortal(
        <>
          <div className="dd-scrim" onClick={() => setOpen(false)} />
          <div ref={pop} className="dd-pop" style={style} role="listbox" aria-multiselectable={multiple}>
            <div className="dd-head">
              <b>{title || placeholder || t('dd.choose')}</b>
              <button type="button" className="btn btn-icon btn-sm btn-ghost" onClick={() => setOpen(false)} aria-label={t('common.close')}><Icon name="x" size={16} /></button>
            </div>
            {searchable && (
              <label className="dd-search"><Icon name="search" size={16} /><input autoFocus={!mobile} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('dd.search')} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (shown[0]) toggle(shown[0].value); } }} /></label>
            )}
            <div className="dd-list">
              {shown.length === 0 && <p className="dd-empty muted small">{t('dd.none')}</p>}
              {shown.map((o) => {
                const on = selected.includes(o.value);
                return (
                  <button key={o.value} type="button" role="option" aria-selected={on} className={`dd-opt ${on ? 'on' : ''}`} style={{ paddingLeft: 12 + (o.depth ?? 0) * 18 }} onClick={() => toggle(o.value)}>
                    <span className={`dd-box ${multiple ? '' : 'round'}`}>{on && <Icon name="check" size={13} stroke={3} />}</span>
                    <span className="dd-label">{(o.depth ?? 0) > 0 && <span className="dd-sub-ico">↳</span>}{o.label}{o.sub && <small className="muted"> · {o.sub}</small>}</span>
                  </button>
                );
              })}
            </div>
            {(props.multiple === true || (!props.multiple && props.clearable && selected.length > 0)) && (
              <div className="dd-foot">
                <button type="button" className="link-btn small" onClick={() => (props.multiple ? props.onChange([]) : props.onChange(''))} disabled={!selected.length}>{t('dd.clear')}</button>
                <span className="muted small">{t('dd.selected', { n: selected.length })}</span>
                <button type="button" className="btn btn-sm" onClick={() => setOpen(false)}><Icon name="check" size={15} />{t('dd.done')}</button>
              </div>
            )}
          </div>
        </>,
        document.body,
      )}
    </div>
  );
}
