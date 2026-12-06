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
export async function Listing({ lang, t, basePath, fixed, searchParams, isSearch }: {
  lang: string; t: TFn; basePath: string; fixed: Record<string, string>; searchParams: Record<string, string | undefined>; isSearch?: boolean;
}) {
  const query: Record<string, string> = { ...fixed, limit: '24', page: searchParams.page || '1' };
  for (const k of KEYS) if (searchParams[k]) query[k] = searchParams[k]!;
  const data = await apiGet<ProductList>('/products', { lang, query, revalidate: 15 });
  const params: Record<string, string | undefined> = {};
  for (const k of KEYS) params[k] = searchParams[k];

  return (
    <div className="listing">
      <Suspense fallback={null}><FilterSidebar facets={data.facets} /></Suspense>
      <div>
        <div className="toolbar">
          <span className="muted small bold">{t('listing.count', { count: data.total })}</span>
          <div className="row">
            <Suspense fallback={null}><FilterSheet facets={data.facets} /></Suspense>
            <Suspense fallback={null}><SortSelect q={isSearch} /></Suspense>
          </div>
        </div>
        {data.items.length === 0 ? (
          <div className="empty"><Icon name="search" size={56} stroke={1.2} /><p>{isSearch && searchParams.q ? t('search.noResults', { query: searchParams.q }) : t('listing.empty')}</p></div>
        ) : <ProductGrid items={data.items} />}
        <Pager page={data.page} pages={data.pages} basePath={basePath} params={params} label={t} />
      </div>
    </div>
  );
}
