'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { get } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { Icon } from './Icon';
import { Pic } from './Pic';
import { ProductArt } from './ProductArt';
import { Stars } from './Reviews';
import type { ProductCard } from '@/lib/types';

interface Item extends ProductCard {
  points: string[]; options: Record<string, string[]>;
  attributes: { key: string; label: string; value: unknown; unit?: string | null }[];
  flags: { flammable: boolean; fragile: boolean; lithiumBattery: boolean };
}
interface Result { items: Item[]; others: ProductCard[] }

/** Comparatif « cet article / articles similaires » : colonnes défilantes sur mobile, première colonne fixe, meilleurs prix et notes mis en valeur. */
export function CompareTable({ slug }: { slug: string }) {
  const { t, href, money } = useI18n();
  const [data, setData] = useState<Result | null>(null);
  const [ids, setIds] = useState<string[] | null>(null);
  const [picker, setPicker] = useState(false);

  const load = useCallback(async (list: string[] | null) => {
    try { setData(await get<Result>(`/products/${slug}/compare`, { with: list?.join(',') || undefined }, { auth: false })); } catch { setData({ items: [], others: [] }); }
  }, [slug]);
  useEffect(() => { void load(ids); }, [load, ids]);

  if (!data || data.items.length < 2) return null;
  const [base] = data.items;
  const current = data.items.map((i) => i.id);
  const set = (next: string[]) => setIds([base.id, ...next.filter((x) => x !== base.id)].slice(0, 4));
  const lowest = Math.min(...data.items.map((i) => i.priceCents));
  const topRating = Math.max(...data.items.map((i) => i.rating?.average ?? 0));
  const labels = Array.from(new Set(data.items.flatMap((i) => i.attributes.map((a) => a.label))));
  const optKeys = Array.from(new Set(data.items.flatMap((i) => Object.keys(i.options))));
  const val = (i: Item, label: string) => { const a = i.attributes.find((x) => x.label === label); return a ? `${String(a.value)}${a.unit ? ` ${a.unit}` : ''}` : '—'; };

  return (
    <section className="section cmp" id="compare">
      <div className="section-head"><h2>{t('cmp.title')}</h2></div>
      <div className="cmp-scroll" role="region" aria-label={t('cmp.title')} tabIndex={0}>
        <table className="cmp-table">
          <thead>
            <tr>
              <th />
              {data.items.map((i, k) => (
                <th key={i.id} className={k === 0 ? 'me' : ''}>
                  <div className="cmp-head">
                    <Link href={href(`/products/${i.slug}`)} className="cmp-pic"><Pic image={i.image} sizes="120px" fallback={<ProductArt name={i.name} id={i.id} />} /></Link>
                    {k === 0 ? <span className="badge badge-ok">{t('cmp.this')}</span> : <button type="button" className="cmp-x" onClick={() => set(current.filter((x) => x !== i.id).slice(1))} aria-label={t('cmp.remove')}><Icon name="x" size={13} stroke={2.4} /></button>}
                    <Link href={href(`/products/${i.slug}`)} className="cmp-name">{i.name}</Link>
                  </div>
                </th>
              ))}
              {data.items.length < 4 && data.others.length > 0 && <th className="cmp-add"><button type="button" className="btn btn-soft btn-sm" onClick={() => setPicker(!picker)} aria-expanded={picker}><Icon name="plus" size={15} />{t('cmp.add')}</button></th>}
            </tr>
          </thead>
          <tbody>
            <tr><th scope="row">{t('cmp.price')}</th>{data.items.map((i) => <td key={i.id}><b>{money(i.priceCents)}</b>{i.compareAtCents && i.compareAtCents > i.priceCents ? <s className="muted xs"> {money(i.compareAtCents)}</s> : null}{i.priceCents === lowest && <span className="badge badge-ok cmp-tag">{t('cmp.lowest')}</span>}</td>)}{data.items.length < 4 && data.others.length > 0 && <td />}</tr>
            <tr><th scope="row">{t('cmp.rating')}</th>{data.items.map((i) => <td key={i.id}>{i.rating ? <span className="row" style={{ gap: 6 }}><Stars value={i.rating.average} size={14} /><span className="muted xs">({i.rating.count})</span>{i.rating.average === topRating && data.items.filter((x) => x.rating).length > 1 && <span className="badge badge-ok cmp-tag">{t('cmp.top')}</span>}</span> : <span className="muted xs">{t('cmp.none')}</span>}</td>)}{data.items.length < 4 && data.others.length > 0 && <td />}</tr>
            {data.items.some((i) => i.brand) && <tr><th scope="row">{t('cmp.brand')}</th>{data.items.map((i) => <td key={i.id}>{i.brand || '—'}</td>)}{data.items.length < 4 && data.others.length > 0 && <td />}</tr>}
            <tr><th scope="row">{t('cmp.stock')}</th>{data.items.map((i) => <td key={i.id}>{i.inStock ? <span className="badge badge-ok">{t('cmp.inStock')}</span> : <span className="badge badge-danger">{t('cmp.out')}</span>}</td>)}{data.items.length < 4 && data.others.length > 0 && <td />}</tr>
            {data.items.some((i) => i.points.length) && <tr><th scope="row">{t('cmp.features')}</th>{data.items.map((i) => <td key={i.id}><ul className="cmp-pts">{i.points.slice(0, 4).map((x, k) => <li key={k}><Icon name="check" size={13} stroke={2.6} /><span>{x}</span></li>)}</ul></td>)}{data.items.length < 4 && data.others.length > 0 && <td />}</tr>}
            {optKeys.map((k) => <tr key={k}><th scope="row">{k}</th>{data.items.map((i) => <td key={i.id}>{i.options[k]?.join(', ') || '—'}</td>)}{data.items.length < 4 && data.others.length > 0 && <td />}</tr>)}
            {labels.map((l) => <tr key={l}><th scope="row">{l}</th>{data.items.map((i) => <td key={i.id}>{val(i, l)}</td>)}{data.items.length < 4 && data.others.length > 0 && <td />}</tr>)}
            {data.items.some((i) => i.flags.fragile || i.flags.flammable) && <tr><th scope="row">{t('cmp.flags')}</th>{data.items.map((i) => <td key={i.id}>{[i.flags.fragile && t('cmp.fragile'), i.flags.flammable && t('cmp.flammable')].filter(Boolean).join(' · ') || '—'}</td>)}{data.items.length < 4 && data.others.length > 0 && <td />}</tr>}
            <tr><th />{data.items.map((i, k) => <td key={i.id}>{k === 0 ? null : <Link className="btn btn-soft btn-sm" href={href(`/products/${i.slug}`)}>{t('cmp.view')}</Link>}</td>)}{data.items.length < 4 && data.others.length > 0 && <td />}</tr>
          </tbody>
        </table>
      </div>
      {picker && (
        <div className="cmp-picker pop-in" aria-label={t('cmp.others')}>
          {data.others.slice(0, 8).map((o) => (
            <button key={o.id} type="button" className="cmp-opt" onClick={() => { set([...current.slice(1), o.id]); setPicker(false); }}>
              <span className="cmp-pic"><Pic image={o.image} sizes="64px" fallback={<ProductArt name={o.name} id={o.id} />} /></span>
              <span className="truncate">{o.name}</span><b>{money(o.priceCents)}</b>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
