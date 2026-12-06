'use client';
import Link from 'next/link';
import { useEffect } from 'react';
import { useCart } from '@/lib/cart';
import { useI18n } from '@/lib/i18n';
import { Icon } from './Icon';
import { CartLines, FreeShippingBar } from './CartParts';

export function CartDrawer() {
  const { open, setOpen, cart, loading } = useCart();
  const { t, href, money } = useI18n();

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', esc);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', esc); };
  }, [open, setOpen]);

  if (!open) return null;
  const empty = !cart || cart.items.length === 0;
  return (
    <>
      <div className="scrim" onClick={() => setOpen(false)} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-label={t('cart.title')}>
        <div className="drawer-head">
          <h3 className="row"><Icon name="bag" size={22} />{t('cart.title')} {cart && cart.count > 0 && <span className="badge badge-primary">{cart.count}</span>}</h3>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setOpen(false)} aria-label={t('common.close')}><Icon name="x" size={18} /></button>
        </div>
        <div className="drawer-body">
          {loading ? <div className="skeleton" style={{ height: 90 }} /> : empty ? (
            <div className="empty">
              <Icon name="bag" size={64} stroke={1.2} />
              <p>{t('cart.empty')}</p>
              <Link href={href('/departments')} className="btn" onClick={() => setOpen(false)}>{t('cart.keepShopping')}</Link>
            </div>
          ) : (
            <div className="col" style={{ gap: 12 }}>
              <FreeShippingBar cart={cart} />
              <CartLines cart={cart} compact onNavigate={() => setOpen(false)} />
            </div>
          )}
        </div>
        {!empty && cart && (
          <div className="drawer-foot col" style={{ gap: 10 }}>
            <div className="kv total" style={{ border: 0, margin: 0, padding: 0 }}><span>{t('cart.subtotal')}</span><span>{money(cart.goodsCents)}</span></div>
            <p className="hint">{t('cart.shippingAtCheckout')}</p>
            <Link href={href('/checkout')} className="btn btn-lg btn-block" onClick={() => setOpen(false)}>{t('cart.checkout')}</Link>
            <Link href={href('/cart')} className="btn btn-ghost btn-block" onClick={() => setOpen(false)}>{t('cart.viewCart')}</Link>
          </div>
        )}
      </aside>
    </>
  );
}
