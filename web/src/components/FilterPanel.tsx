'use client';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { Icon } from './Icon';
import type { ProductList } from '@/lib/types';

type Facets = NonNullable<ProductList['facets']>;

function useQueryUpdater() {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  return (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch)) { if (v === null || v === '') next.delete(k); else next.set(k, v); }
    next.delete('page');
    const qs = next.toString();
    router.push(`${pathname}${qs ? `?${qs}` : ''}`, { scroll: false });
  };
}

const parseAttr = (raw: string | null): Record<string, string[]> => {
  const out: Record<string, string[]> = {};
  for (const part of (raw || '').split(';')) { const [k, v] = part.split(':'); if (k && v) out[k] = v.split('|'); }
  return out;
};
const buildAttr = (m: Record<string, string[]>) => Object.entries(m).filter(([, v]) => v.length).map(([k, v]) => `${k}:${v.join('|')}`).join(';');

function Fields({ facets }: { facets?: Facets }) {
  const { t, money } = useI18n();
  const sp = useSearchParams();
  const update = useQueryUpdater();
  const [min, setMin] = useState(sp.get('minPrice') ? String(Number(sp.get('minPrice')) / 100) : '');
  const [max, setMax] = useState(sp.get('maxPrice') ? String(Number(sp.get('maxPrice')) / 100) : '');
  const attrs = parseAttr(sp.get('attr'));
  const cents = (v: string) => (v === '' || Number.isNaN(Number(v)) ? null : String(Math.round(Number(v) * 100)));

  return (
    <div className="filter-box">
      <div>
        <h4>{t('filters.price')}</h4>
        <form className="price-row" onSubmit={(e) => { e.preventDefault(); update({ minPrice: cents(min), maxPrice: cents(max) }); }}>
          <input className="input" inputMode="decimal" placeholder={t('filters.min')} value={min} onChange={(e) => setMin(e.target.value)} aria-label={t('filters.min')} />
          <span aria-hidden="true">–</span>
          <input className="input" inputMode="decimal" placeholder={t('filters.max')} value={max} onChange={(e) => setMax(e.target.value)} aria-label={t('filters.max')} />
          <button className="btn btn-soft btn-sm"><Icon name="check" size={16} />{t('cart.apply')}</button>
        </form>
        {facets?.price && <p className="price-hint">{t('filters.range', { min: money(facets.price.min), max: money(facets.price.max) })}</p>}
      </div>
      <div className="col" style={{ gap: 10 }}>
        <label className="check"><input type="checkbox" checked={sp.get('inStock') === 'true'} onChange={(e) => update({ inStock: e.target.checked ? 'true' : null })} />{t('filters.inStock')}</label>
        <label className="check"><input type="checkbox" checked={sp.get('onSale') === 'true'} onChange={(e) => update({ onSale: e.target.checked ? 'true' : null })} />{t('filters.onSale')}</label>
      </div>
      {facets && facets.brands.length > 0 && (
        <div>
          <h4>{t('filters.brand')}</h4>
          <div className="opts">
            {facets.brands.map((b) => {
              const val = b.slug || b.name;
              return <label key={val} className="check"><input type="radio" name="brand" checked={sp.get('brand') === val} onChange={() => update({ brand: sp.get('brand') === val ? null : val })} onClick={() => sp.get('brand') === val && update({ brand: null })} />{b.name}{b.count ? <span className="muted"> ({b.count})</span> : null}</label>;
            })}
          </div>
        </div>
      )}
      {facets?.attributes.filter((a) => a.values.length > 1).map((a) => (
        <div key={a.key}>
          <h4>{a.label}{a.unit ? ` (${a.unit})` : ''}</h4>
          <div className="opts">
            {a.values.map((v) => {
              const on = (attrs[a.key] || []).includes(v);
              return (
                <label key={v} className="check"><input type="checkbox" checked={on} onChange={() => {
                  const cur = new Set(attrs[a.key] || []);
                  if (on) cur.delete(v); else cur.add(v);
                  update({ attr: buildAttr({ ...attrs, [a.key]: [...cur] }) });
                }} />{v}</label>
              );
            })}
          </div>
        </div>
      ))}
      <button className="btn btn-ghost btn-sm" onClick={() => update({ minPrice: null, maxPrice: null, inStock: null, onSale: null, brand: null, attr: null })}>{t('filters.reset')}</button>
    </div>
  );
}

export function FilterSidebar({ facets }: { facets?: Facets }) {
  return <aside className="filters"><Fields facets={facets} /></aside>;
}

export function SortSelect({ q }: { q?: boolean }) {
  const { t } = useI18n();
  const sp = useSearchParams();
  const update = useQueryUpdater();
  return (
    <select className="select" style={{ minHeight: 42, width: 'auto' }} aria-label={t('sort.label')} value={sp.get('sort') || (q ? 'relevance' : 'featured')} onChange={(e) => update({ sort: e.target.value })}>
      {q && <option value="relevance">{t('sort.relevance')}</option>}
      <option value="featured">{t('sort.featured')}</option>
      <option value="newest">{t('sort.newest')}</option>
      <option value="best">{t('sort.best')}</option>
      <option value="price_asc">{t('sort.priceAsc')}</option>
      <option value="price_desc">{t('sort.priceDesc')}</option>
    </select>
  );
}

export function FilterSheet({ facets }: { facets?: Facets }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="btn btn-ghost btn-sm only-mobile" onClick={() => setOpen(true)}><Icon name="filter" size={16} />{t('filters.title')}</button>
      {open && (
        <div className="overlay sheet" onClick={() => setOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="modal-head"><h3>{t('filters.title')}</h3><button className="btn btn-ghost btn-icon btn-sm" onClick={() => setOpen(false)} aria-label={t('common.close')}><Icon name="x" size={18} /></button></div>
            <div className="modal-body"><Fields facets={facets} /></div>
            <div className="modal-foot"><button className="btn btn-block" onClick={() => setOpen(false)}>{t('filters.show')}</button></div>
          </div>
        </div>
      )}
    </>
  );
}
