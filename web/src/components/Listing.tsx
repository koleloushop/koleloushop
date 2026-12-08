import { Suspense } from 'react';
import { apiGet } from '@/lib/server';
import { FilterSidebar, FilterSheet, SortSelect } from './FilterPanel';
import { ProductGrid } from './ProductCard';
import { Pager } from './Pager';
import { Icon } from './Icon';
import type { ProductList } from '@/lib/types';
import type { TFn } from '@/lib/translate';

const KEYS = ['sort', 'minPrice', 'maxPrice', 'inStock', 'onSale', 'brand', 'attr', 'q'] as const;

/** Liste de produits filtrable (rayon, collection, recherche) — rendue côté serveur pour le référencement. */
export async function Listing({ lang, t, basePath, fixed, searchParams, isSearch, searchLabel, emptyLink }: {
  lang: string; t: TFn; basePath: string; fixed: Record<string, string>; searchParams: Record<string, string | undefined>; isSearch?: boolean;
  /** recherche dans la liste (« Rechercher dans Cuisine ») : absente sur la page de recherche, qui a déjà la sienne */
  searchLabel?: string;
  /** rayon vide : lien de secours (ex. « Voir tout Électroménager ») */
  emptyLink?: { href: string; label: string };
}) {
  const query: Record<string, string> = { ...fixed, limit: '24', page: searchParams.page || '1' };
  for (const k of KEYS) if (searchParams[k]) query[k] = searchParams[k]!;
  const data = await apiGet<ProductList>('/products', { lang, query, revalidate: 15 });
  const params: Record<string, string | undefined> = {};
  for (const k of KEYS) params[k] = searchParams[k];
  const q = searchParams.q || '';
  const filtered = KEYS.some((k) => k !== 'sort' && searchParams[k]);

  return (
    <div className="listing">
      <Suspense fallback={null}><FilterSidebar facets={data.facets} /></Suspense>
      <div>
        {searchLabel && !isSearch && (
          // simple formulaire : fonctionne même avant le chargement du JavaScript ; les filtres choisis sont conservés
          <form className="list-search" action={basePath} role="search">
            <Icon name="search" size={18} />
            <input type="search" name="q" defaultValue={q} placeholder={searchLabel} aria-label={searchLabel} enterKeyHint="search" />
            {KEYS.filter((k) => k !== 'q' && searchParams[k]).map((k) => <input key={k} type="hidden" name={k} value={searchParams[k]} />)}
            {q && <a href={basePath} className="list-search-x" aria-label={t('listing.clearSearch')}><Icon name="x" size={16} /></a>}
          </form>
        )}
        <div className="toolbar">
          <span className="list-count">{t(data.total === 1 ? 'listing.countOne' : 'listing.count', { count: data.total })}</span>
          <div className="row">
            <Suspense fallback={null}><FilterSheet facets={data.facets} /></Suspense>
            <Suspense fallback={null}><SortSelect q={isSearch} /></Suspense>
          </div>
        </div>
        {data.items.length === 0 ? (
          <div className="empty">
            <Icon name="search" size={56} stroke={1.2} />
            <p>{q ? t('search.noResults', { query: q }) : filtered ? t('listing.noMatch') : t('listing.empty')}</p>
            {(q || filtered) && !isSearch ? <a href={basePath} className="btn btn-soft">{t('listing.reset')}</a>
              : emptyLink && <a href={emptyLink.href} className="btn">{emptyLink.label}</a>}
          </div>
        ) : <ProductGrid items={data.items} />}
        <Pager page={data.page} pages={data.pages} basePath={basePath} params={params} label={t} />
      </div>
    </div>
  );
}
