'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { get } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { Icon } from './Icon';
import { ProductCard } from './ProductCard';
import type { ProductCard as P, ProductList } from '@/lib/types';

/** « Nos produits » : la boutique dans l'espace client — deux rangées de produits qui défilent sur mobile, grille sur ordinateur. */
export function ProductShelf() {
  const { t, href } = useI18n();
  const [items, setItems] = useState<P[] | null>(null);

  useEffect(() => { void get<ProductList>('/products', { sort: 'featured', limit: 12 }).then((d) => setItems(d.items)).catch(() => setItems([])); }, []);
  if (items && items.length === 0) return null;

  return (
    <section id="produits" className="shelf rise">
      <div className="shelf-head">
        <h2><Icon name="store" size={26} />{t('acc.shop.title')}</h2>
        <Link href={href('/search?sort=featured')} className="shelf-all">{t('acc.shop.all')}<Icon name="chev" size={18} /></Link>
      </div>
      <div className="shelf-grid">
        {items ? items.map((p, i) => <ProductCard key={p.id} p={p} i={Math.min(i, 8)} />) : Array.from({ length: 6 }, (_, i) => <div key={i} className="skeleton" style={{ aspectRatio: '3/4', borderRadius: 'var(--radius)' }} />)}
      </div>
    </section>
  );
}
