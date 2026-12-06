'use client';
import Link from 'next/link';
import { useCart } from '@/lib/cart';
import { useI18n } from '@/lib/i18n';
import { Pic } from './Pic';
import { Icon } from './Icon';
import { ProductArt } from './ProductArt';
import type { Cart } from '@/lib/types';

export function FreeShippingBar({ cart }: { cart: Cart }) {
  const { t, money } = useI18n();
  const bar = cart.freeShippingBar;
  if (!bar || bar.thresholdCents <= 0) return null;
  const pct = Math.min(100, Math.round(((bar.thresholdCents - bar.remainingCents) / bar.thresholdCents) * 100));
  return (
    <div className="shipbar" aria-live="polite">
      <div className="row"><Icon name="truck" size={20} />{bar.reached ? t('cart.freeShippingReached') : t('cart.freeShippingRemaining', { amount: money(bar.remainingCents) })}</div>
      <div className="progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

export function CartLines({ cart, compact, onNavigate }: { cart: Cart; compact?: boolean; onNavigate?: () => void }) {
  const { setQty, remove } = useCart();
  const { t, href, money } = useI18n();
  return (
    <div>
      {cart.items.map((i) => {
        const opts = Object.values(i.options || {}).join(' · ');
        const max = Math.max(1, i.available);
        return (
          <div className="line rise" key={i.variantId}>
            <Link href={href(`/products/${i.slug}`)} onClick={onNavigate} className="thumb">
              {i.image ? <Pic image={i.image} sizes="76px" /> : <ProductArt name={i.name} id={i.productId} />}
            </Link>
            <div className="grow" style={{ minWidth: 0 }}>
              <div className="spread" style={{ alignItems: 'flex-start' }}>
                <Link href={href(`/products/${i.slug}`)} onClick={onNavigate} className="name">{i.name}</Link>
                <b className="nowrap">{money(i.lineCents)}</b>
              </div>
              {opts && <div className="opts">{opts}</div>}
              {i.promotion && <span className="badge badge-gold" style={{ marginTop: 4 }}><Icon name="tag" size={12} />{i.promotion}</span>}
              {i.quantity < i.requested && <div className="field-error">{t('cart.limitedStock', { count: i.available })}</div>}
              {i.warning && !compact && <div className="hint">{i.warning}</div>}
              <div className="ctrl">
                <div className="qty">
                  <button aria-label="−" onClick={() => setQty(i.variantId, i.quantity - 1)}><Icon name="minus" size={16} /></button>
                  <output>{i.quantity}</output>
                  <button aria-label="+" disabled={i.quantity >= max} onClick={() => setQty(i.variantId, i.quantity + 1)}><Icon name="plus" size={16} /></button>
                </div>
                <button className="rm" onClick={() => remove(i.variantId)}>{t('common.delete')}</button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
