'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { useCart } from '@/lib/cart';
import { useWishlist } from '@/lib/wishlist';
import { useToast } from '@/lib/toast';
import { Pic } from './Pic';
import { Icon } from './Icon';
import { ProductArt } from './ProductArt';
import type { ProductCard as P } from '@/lib/types';

export function ProductCard({ p, i = 0, wishlist = true }: { p: P; i?: number; wishlist?: boolean }) {
  const { t, href, money } = useI18n();
  const cart = useCart();
  const wl = useWishlist();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const fav = wl.has(p.id);
  const link = href(`/products/${p.slug}`);
  const single = p.variantCount <= 1;

  const add = async () => {
    setBusy(true);
    await cart.add(p.defaultVariantId, 1);
    setBusy(false);
  };

  return (
    <article className="pcard" style={{ ['--i' as string]: Math.min(i, 12) }}>
      <div className="badges">
        {!p.inStock ? <span className="tag out">{t('product.outOfStock')}</span> : p.percentOff > 0 ? <span className="tag">-{p.percentOff}%</span> : p.isNew ? <span className="tag new">{t('product.new')}</span> : null}
      </div>
      {wishlist && (
        <button className={`fav ${fav ? 'on' : ''}`} aria-pressed={fav} aria-label={t('nav.favorites')} onClick={async () => { const on = await wl.toggle(p.id); toast.push(on ? t('wishlist.added') : t('wishlist.removed')); }}>
          <Icon name="heart" size={19} />
        </button>
      )}
      <Link href={link} className="pimg" aria-label={p.name} tabIndex={-1}>
        {p.image ? <Pic image={p.image} alt={p.name} /> : <div className="art"><ProductArt name={p.name} id={p.id} /></div>}
      </Link>
      <div className="pbody">
        {p.brand && <span className="pbrand">{p.brand}</span>}
        <Link href={link} className="pname">{p.name}</Link>
        {p.rating && p.rating.count > 0 && <span className="stars"><Icon name="star" size={13} fill />{p.rating.average.toFixed(1)} <span className="muted">({p.rating.count})</span></span>}
        <div className="pfoot">
          <div className="price">
            {single ? '' : <span className="muted xs" style={{ fontWeight: 600 }}>{t('product.from')} </span>}{money(p.priceCents)}
            {p.compareAtCents && p.compareAtCents > p.priceCents && <s>{money(p.compareAtCents)}</s>}
          </div>
          {p.inStock && (single
            ? <button className="addbtn" disabled={busy} aria-label={t('product.addToCart')} onClick={add}>{busy ? <span className="spinner" /> : <Icon name="plus" size={20} stroke={2.4} />}</button>
            : <Link href={link} className="addbtn" aria-label={t('product.choose')}><Icon name="chev" size={20} stroke={2.4} /></Link>)}
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ items, className }: { items: P[]; className?: string }) {
  return <div className={`pgrid ${className || ''}`}>{items.map((p, i) => <ProductCard key={p.id} p={p} i={i} />)}</div>;
}

export function ProductRow({ items }: { items: P[] }) {
  return <div className="prow">{items.map((p, i) => <ProductCard key={p.id} p={p} i={i} />)}</div>;
}
