'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { get } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useWishlist } from '@/lib/wishlist';
import { ProductGrid } from '@/components/ProductCard';
import { Icon } from '@/components/Icon';
import type { ProductCard } from '@/lib/types';

export default function WishlistPage() {
  const { t, href } = useI18n();
  const wl = useWishlist();
  const [items, setItems] = useState<ProductCard[] | null>(null);
  const ids = [...wl.ids].join(',');

  useEffect(() => {
    if (!ids) { setItems([]); return; }
    let alive = true;
    void get<ProductCard[]>('/products/by-ids', { ids }, { auth: false }).then((r) => { if (alive) setItems(r); }).catch(() => alive && setItems([]));
    return () => { alive = false; };
  }, [ids]);

  return (
    <div className="container" style={{ paddingTop: 20 }}>
      <h1 style={{ marginBottom: 14 }}>{t('nav.favorites')}</h1>
      {items === null ? <div className="skeleton" style={{ height: 220 }} /> : items.length === 0 ? (
        <div className="empty"><Icon name="heart" size={64} stroke={1.2} /><p>{t('wishlist.empty')}</p><Link className="btn" href={href('/departments')}>{t('cart.keepShopping')}</Link></div>
      ) : <ProductGrid items={items.filter((p) => wl.has(p.id))} />}
    </div>
  );
}
