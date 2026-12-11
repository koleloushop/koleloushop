'use client';
import { useEffect, useState } from 'react';
import { get } from '@/lib/api';
import { useCart } from '@/lib/cart';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { fileUrl } from '@/lib/format';
import { clearViewed, getViewed } from '@/lib/recent';
import { Icon } from './Icon';
import { ProductRow } from './ProductCard';
import type { CustomerOrder, OrderItem, ProductCard } from '@/lib/types';

/** « Racheter » (articles déjà commandés, ajout en un geste) et « Vu récemment » : rien ne s'affiche tant qu'il n'y a rien à montrer. */
export function HomeRecent() {
  const { t } = useI18n();
  const { user } = useSession();
  const cart = useCart();
  const [viewed, setViewed] = useState<ProductCard[]>([]);
  const [rebuy, setRebuy] = useState<OrderItem[]>([]);
  const [added, setAdded] = useState<Record<string, 'busy' | 'done'>>({});
  const customer = !!user && !user.isStaff;

  useEffect(() => { setViewed(getViewed()); }, []);
  useEffect(() => {
    if (!customer) { setRebuy([]); return; }
    void get<{ items: CustomerOrder[] }>('/me/orders', { limit: 10 }).then((d) => {
      const seen = new Set<string>();
      const out: OrderItem[] = [];
      for (const o of d.items) {
        if (['CANCELLED', 'REFUNDED', 'PENDING_PAYMENT'].includes(o.status)) continue;
        for (const it of o.items) if (!it.isGift && !seen.has(it.variantId)) { seen.add(it.variantId); out.push(it); }
      }
      setRebuy(out.slice(0, 8));
    }).catch(() => undefined);
  }, [customer]);

  const add = async (it: OrderItem) => {
    setAdded((a) => ({ ...a, [it.variantId]: 'busy' }));
    const ok = await cart.add(it.variantId, 1);
    const clear = () => setAdded((a) => { const n = { ...a }; delete n[it.variantId]; return n; });
    if (ok) { setAdded((a) => ({ ...a, [it.variantId]: 'done' })); setTimeout(clear, 2200); } else clear();
  };

  if (viewed.length === 0 && rebuy.length === 0) return null;
  return (
    <>
      {rebuy.length > 0 && (
        <section className="section" style={{ paddingTop: 8 }}>
          <div className="container">
            <div className="section-head"><h2>{t('home.rebuy')}</h2></div>
            <div className="rebuy">
              {rebuy.map((it, i) => (
                <div key={it.variantId} className="rebuy-card rise" style={{ ['--i' as string]: Math.min(i, 8) }}>
                  <span className="rebuy-img">{it.imageUrl ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={fileUrl(it.imageUrl) || ''} alt="" loading="lazy" /> : <Icon name="box" size={26} />}</span>
                  <div className="grow" style={{ minWidth: 0 }}>
                    <b className="small rebuy-name">{it.name}</b>
                    {Object.values(it.options || {}).length > 0 && <span className="muted xs truncate" style={{ display: 'block' }}>{Object.values(it.options).join(' · ')}</span>}
                  </div>
                  <button type="button" className={`btn btn-sm ${added[it.variantId] === 'done' ? 'btn-soft' : ''}`} disabled={!!added[it.variantId]} onClick={() => void add(it)}>
                    {added[it.variantId] === 'busy' ? <span className="spinner" /> : <Icon name={added[it.variantId] === 'done' ? 'check' : 'plus'} size={16} />}
                    {added[it.variantId] === 'done' ? t('home.rebuyDone') : t('home.rebuyAdd')}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
      {viewed.length > 0 && (
        <section className="section" style={{ paddingTop: 8 }}>
          <div className="container">
            <div className="section-head"><h2>{t('home.recent')}</h2><button type="button" className="link-btn small" onClick={() => { clearViewed(); setViewed([]); }}>{t('home.recentClear')}</button></div>
            <ProductRow items={viewed} />
          </div>
        </section>
      )}
    </>
  );
}
