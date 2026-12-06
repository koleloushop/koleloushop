'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useCart } from '@/lib/cart';
import { useI18n } from '@/lib/i18n';
import { Icon } from '@/components/Icon';
import { CartLines, FreeShippingBar } from '@/components/CartParts';

export default function CartPage() {
  const { cart, loading, coupon, giftCard } = useCart();
  const { t, href, money } = useI18n();
  const [code, setCode] = useState('');
  const [gift, setGift] = useState('');
  const empty = !cart || cart.items.length === 0;

  return (
    <div className="container" style={{ paddingTop: 18 }}>
      <h1 style={{ marginBottom: 16 }}>{t('cart.title')}</h1>
      {loading ? <div className="skeleton" style={{ height: 220 }} /> : empty ? (
        <div className="empty"><Icon name="bag" size={72} stroke={1.1} /><h2>{t('cart.empty')}</h2><Link href={href('/departments')} className="btn btn-lg">{t('cart.keepShopping')}</Link></div>
      ) : (
        <div className="cart-page">
          <div className="col">
            <FreeShippingBar cart={cart} />
            <CartLines cart={cart} />
          </div>
          <aside className="summary card col">
            <h3>{t('cart.summary')}</h3>
            <form className="promo-row" onSubmit={async (e) => { e.preventDefault(); if (code.trim()) { await coupon(code.trim()); setCode(''); } }}>
              <input className="input" placeholder={t('cart.coupon')} value={code} onChange={(e) => setCode(e.target.value)} aria-label={t('cart.coupon')} />
              <button className="btn btn-soft">{t('cart.apply')}</button>
            </form>
            {cart.coupon && <div className="badge badge-ok" style={{ alignSelf: 'flex-start' }}><Icon name="ticket" size={13} />{cart.coupon.code}<button aria-label={t('common.delete')} onClick={() => coupon(null)}><Icon name="x" size={13} /></button></div>}
            {cart.giftCard !== undefined && (
              <>
                <form className="promo-row" onSubmit={async (e) => { e.preventDefault(); if (gift.trim()) { await giftCard(gift.trim()); setGift(''); } }}>
                  <input className="input" placeholder={t('cart.giftCard')} value={gift} onChange={(e) => setGift(e.target.value)} aria-label={t('cart.giftCard')} />
                  <button className="btn btn-soft">{t('cart.apply')}</button>
                </form>
                {cart.giftCard && <div className="badge badge-gold" style={{ alignSelf: 'flex-start' }}><Icon name="gift" size={13} />{cart.giftCard.code} · {money(cart.giftCard.balanceCents)}<button aria-label={t('common.delete')} onClick={() => giftCard(null)}><Icon name="x" size={13} /></button></div>}
              </>
            )}
            <div>
              <div className="kv"><span>{t('cart.subtotal')}</span><span>{money(cart.subtotalCents)}</span></div>
              {cart.bundleCents > 0 && <div className="kv"><span>{t('cart.bundle')}</span><span>-{money(cart.bundleCents)}</span></div>}
              {cart.discountCents > 0 && <div className="kv" style={{ color: 'var(--ok)' }}><span>{t('cart.discount')}</span><span>-{money(cart.discountCents)}</span></div>}
              <div className="kv muted small"><span>{t('cart.shipping')}</span><span>{cart.freeShipping ? t('cart.free') : t('cart.atCheckout')}</span></div>
              <div className="kv total"><span>{t('cart.total')}</span><span>{money(cart.goodsCents)}</span></div>
            </div>
            <Link href={href('/checkout')} className="btn btn-lg btn-block">{t('cart.checkout')}</Link>
            <Link href={href('/departments')} className="btn btn-ghost btn-block">{t('cart.keepShopping')}</Link>
          </aside>
        </div>
      )}
    </div>
  );
}
