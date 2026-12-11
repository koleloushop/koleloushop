'use client';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { get } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { Icon } from './Icon';
import { ProductCard } from './ProductCard';
import { deptPhoto } from './Visuals';
import type { Category, ProductCard as P, ProductList } from '@/lib/types';

const LIMIT = 12;
const SORTS = [['featured', 'sort.featured'], ['newest', 'sort.newest'], ['best', 'sort.best'], ['price_asc', 'sort.priceAsc'], ['price_desc', 'sort.priceDesc']] as const;

/**
 * Boutique intégrée à l'accueil : rayons en pastilles, tri, filtre « en promo », grille de produits et « Voir plus »
 * sans quitter la page. La première page vient du serveur (référencement, affichage immédiat).
 */
export function HomeShop({ initial, categories }: { initial: ProductList; categories: Category[] }) {
  const { t, href } = useI18n();
  const [cat, setCat] = useState('');
  const [sale, setSale] = useState(false);
  const [sort, setSort] = useState('featured');
  const [items, setItems] = useState<P[]>(initial.items);
  const [total, setTotal] = useState(initial.total);
  const [page, setPage] = useState(initial.page || 1);
  const [pages, setPages] = useState(initial.pages || 1);
  const [busy, setBusy] = useState(false);
  const [more, setMore] = useState(false);
  const [error, setError] = useState(false);
  const seq = useRef(0);
  const first = useRef(true);
  const top = useRef<HTMLDivElement>(null);

  const load = useCallback(async (nextPage: number, append: boolean) => {
    const id = ++seq.current;
    setError(false);
    if (append) setMore(true); else setBusy(true);
    try {
      const d = await get<ProductList>('/products', { category: cat || undefined, onSale: sale ? 1 : undefined, sort, page: nextPage, limit: LIMIT });
      if (id !== seq.current) return;
      setItems((prev) => (append ? [...prev, ...d.items.filter((x) => !prev.some((y) => y.id === x.id))] : d.items));
      setTotal(d.total); setPage(d.page); setPages(d.pages);
    } catch {
      if (id === seq.current) setError(true);
    } finally {
      if (id === seq.current) { setBusy(false); setMore(false); }
    }
  }, [cat, sale, sort]);

  // Le premier rendu garde les données du serveur ; tout changement de filtre recharge la première page.
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    void load(1, false);
  }, [load]);

  const full = cat ? `/c/${cat}` : `/search?sort=${sort}`;
  const start = (page - 1) * LIMIT;

  return (
    <section className="section hs" id="boutique" ref={top}>
      <div className="container">
        <div className="section-head">
          <div><div className="eyebrow">{t('home.shop.eyebrow')}</div><h2>{t('home.shop.title')}</h2></div>
          <Link href={href(full)} className="link-btn small">{t('common.seeAll')}</Link>
        </div>

        <div className="hs-bar">
          <div className="hs-chips" role="tablist" aria-label={t('nav.departments')}>
            <button type="button" role="tab" aria-selected={!cat} className={`hs-chip ${!cat ? 'on' : ''}`} onClick={() => setCat('')}><Icon name="grid" size={16} />{t('home.shop.all')}</button>
            {categories.map((c) => (
              <button key={c.id} type="button" role="tab" aria-selected={cat === c.slug} className={`hs-chip ${cat === c.slug ? 'on' : ''}`} onClick={() => setCat(cat === c.slug ? '' : c.slug)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={deptPhoto(c.icon, c.imageUrl)} alt="" loading="lazy" />{c.name}
              </button>
            ))}
          </div>
        </div>

        <div className="hs-tools">
          <span className="list-count">{t('home.shop.shown', { shown: Math.min(items.length, total), total })}</span>
          <div className="row" style={{ gap: 8 }}>
            <button type="button" aria-pressed={sale} className={`hs-chip hs-sale ${sale ? 'on' : ''}`} onClick={() => setSale((v) => !v)}><Icon name="percent" size={15} />{t('home.shop.sale')}</button>
            <select className="select hs-sort" aria-label={t('sort.label')} value={sort} onChange={(e) => setSort(e.target.value)}>
              {SORTS.map(([v, k]) => <option key={v} value={v}>{t(k)}</option>)}
            </select>
          </div>
        </div>

        {error ? (
          <div className="empty card"><Icon name="alert" size={44} /><p>{t('home.shop.error')}</p><button className="btn btn-soft" onClick={() => void load(1, false)}>{t('home.shop.retry')}</button></div>
        ) : busy && items.length === 0 ? (
          <div className="pgrid">{Array.from({ length: 8 }, (_, i) => <div key={i} className="skeleton" style={{ aspectRatio: '3/4', borderRadius: 'var(--radius)' }} />)}</div>
        ) : items.length === 0 ? (
          <div className="empty card"><Icon name="search" size={52} stroke={1.2} /><p>{t('home.shop.empty')}</p></div>
        ) : (
          <div className={`pgrid hs-grid ${busy ? 'is-busy' : ''}`} aria-busy={busy}>
            {items.map((p, i) => <ProductCard key={p.id} p={p} i={i >= start ? i - start : i} />)}
          </div>
        )}

        {!error && items.length > 0 && (
          <div className="hs-foot">
            {page < pages && <button type="button" className="btn btn-soft hs-more" disabled={more} onClick={() => void load(page + 1, true)}>{more ? <span className="spinner" /> : <Icon name="down" size={17} />}{t('home.shop.more')}</button>}
            <Link href={href(full)} className="link-btn small">{t('home.shop.full')} <Icon name="chev" size={14} /></Link>
          </div>
        )}
      </div>
    </section>
  );
}
