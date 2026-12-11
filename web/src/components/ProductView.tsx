'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { useCart } from '@/lib/cart';
import { useSession } from '@/lib/session';
import { useWishlist } from '@/lib/wishlist';
import { useToast } from '@/lib/toast';
import { put, errorText } from '@/lib/api';
import { Pic, imgUrl } from './Pic';
import { Icon } from './Icon';
import { VideoCover } from './VideoCover';
import { ProductArt } from './ProductArt';
import { Reviews } from './Reviews';
import { Questions } from './Questions';
import { CompareTable } from './CompareTable';
import { SizeGuide, parseGuide } from './SizeGuide';
import { recordViewed } from '@/lib/recent';
import type { ProductDetail, Variant } from '@/lib/types';

function Accordion({ title, children, open: initial = false }: { title: string; children: React.ReactNode; open?: boolean }) {
  const [open, setOpen] = useState(initial);
  return (
    <div className="acc-item">
      <button aria-expanded={open} onClick={() => setOpen(!open)}>{title}<Icon name={open ? 'up' : 'down'} size={18} /></button>
      {open && <div className="body">{children}</div>}
    </div>
  );
}

export function ProductView({ p, features }: { p: ProductDetail; features: Record<string, boolean> }) {
  const { t, href, money } = useI18n();
  const cart = useCart();
  const { user } = useSession();
  const wl = useWishlist();
  const toast = useToast();
  const router = useRouter();

  const groups = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const v of p.variants) for (const [k, val] of Object.entries(v.options || {})) { const list = m.get(k) || []; if (!list.includes(val)) list.push(val); m.set(k, list); }
    return [...m.entries()];
  }, [p.variants]);

  const first = p.variants.find((v) => v.available > 0) || p.variants[0];
  const [sel, setSel] = useState<Record<string, string>>(first?.options || {});
  const [qty, setQty] = useState(1);
  const [img, setImg] = useState(0);
  const [busy, setBusy] = useState(false);
  // la barre d'achat fixe n'apparaît que lorsque les boutons de la fiche sont hors écran (évite le doublon)
  const buyRef = useRef<HTMLDivElement>(null);
  const [stick, setStick] = useState(false);
  useEffect(() => {
    const el = buyRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setStick(!e.isIntersecting), { rootMargin: '0px 0px -120px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [p.id]);
  useEffect(() => { recordViewed(p); }, [p]);

  const variant: Variant | undefined = p.variants.find((v) => groups.every(([k]) => (v.options || {})[k] === sel[k])) || (groups.length === 0 ? p.variants[0] : undefined);
  const stock = variant?.available ?? 0;
  const price = variant?.priceCents ?? p.priceCents;
  const compare = variant?.compareAtCents ?? p.compareAtCents;
  const gallery = p.images.length ? p.images : [];
  const points = [...(p.sections.find((s) => s.kind === 'highlights')?.body ?? '').matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1]);
  const guideSection = p.sections.find((s) => s.kind === 'guide');
  const guide = useMemo(() => (guideSection ? parseGuide(guideSection.body) : null), [guideSection]);
  const guideTitle = guideSection?.title;
  const variantImg = variant?.imageUrl ? imgUrl(variant.imageUrl) : null;
  const shown = variantImg && img === 0 ? { url: variantImg } : gallery[img];

  const pick = (key: string, value: string) => {
    const next = { ...sel, [key]: value };
    if (!p.variants.some((v) => groups.every(([k]) => (v.options || {})[k] === next[k]))) {
      const near = p.variants.find((v) => (v.options || {})[key] === value && v.available > 0) || p.variants.find((v) => (v.options || {})[key] === value);
      if (near) { setSel(near.options || {}); return; }
    }
    setSel(next);
    setImg(0);
  };
  const possible = (key: string, value: string) => p.variants.some((v) => (v.options || {})[key] === value && v.available > 0 && groups.every(([k]) => k === key || (v.options || {})[k] === sel[k]));

  const add = async (go?: boolean) => {
    if (!variant) return;
    setBusy(true);
    const ok = await cart.add(variant.id, qty, { silent: go });
    setBusy(false);
    if (ok) { if (go) router.push(href('/checkout')); else cart.setOpen(true); }
  };

  const notify = async () => {
    if (!variant) return;
    if (!user) { router.push(`${href('/login')}?next=${encodeURIComponent(href(`/products/${p.slug}`))}`); return; }
    try { await put(`/me/stock-alerts/${variant.id}`); toast.ok(t('product.notifyDone')); } catch (e) { toast.error(errorText(e)); }
  };

  const share = async () => {
    const url = p.share?.url || window.location.href;
    if (navigator.share) { try { await navigator.share({ title: p.name, url }); return; } catch { return; } }
    try { await navigator.clipboard.writeText(url); toast.ok(t('product.linkCopied')); } catch { toast.error(url); }
  };

  const fav = wl.has(p.id);
  const out = stock <= 0;
  const flags = [p.shipping.flammable && t('product.flag.flammable'), p.shipping.lithiumBattery && t('product.flag.lithium'), p.shipping.fragile && t('product.flag.fragile')].filter(Boolean) as string[];

  return (
    <>
      <div className="pdp">
        <div className="gallery rise">
          <div className="main">
            <Pic key={shown?.url ?? 'none'} image={shown} alt={gallery[img]?.alt || p.name} sizes="(min-width: 900px) 50vw, 100vw" eager fallback={<div className="art"><ProductArt name={p.name} id={p.id} /></div>} />
            <button className={`fav ${fav ? 'on' : ''}`} aria-pressed={fav} aria-label={t('nav.favorites')} onClick={async () => { const on = await wl.toggle(p.id); toast.push(on ? t('wishlist.added') : t('wishlist.removed')); }}><Icon name="heart" size={20} /></button>
          </div>
          {gallery.length > 1 && (
            <div className="thumbs">
              {gallery.map((g, i) => <button key={i} className={i === img ? 'on' : ''} onClick={() => setImg(i)} aria-label={`${i + 1}`}><Pic image={g} sizes="64px" fallback={<ProductArt name={p.name} id={p.id} />} /></button>)}
            </div>
          )}
          {p.videoUrl && <div className="pdp-video"><VideoCover videoUrl={p.videoUrl} imageUrl={gallery[0]?.url} label={p.name} /></div>}
        </div>

        <div className="pdp-info rise" style={{ ['--i' as string]: 2 }}>
          {p.brand && <span className="pbrand">{p.brand}</span>}
          <h1>{p.name}</h1>
          {p.rating && p.rating.count > 0 && <span className="stars row" style={{ color: 'var(--gold)', fontWeight: 800, gap: 4 }}><Icon name="star" size={16} fill />{p.rating.average.toFixed(1)}<span className="muted small">({p.rating.count})</span></span>}
          <div className="pdp-price">
            <span>{money(price)}</span>
            {compare && compare > price && <><s>{money(compare)}</s><span className="badge badge-danger">-{Math.round((1 - price / compare) * 100)}%</span></>}
          </div>
          {p.shortDescription && <p className="muted">{p.shortDescription}</p>}
          {points.length > 0 && (
            <div className="pdp-points">
              <b>{t('product.about')}</b>
              <ul>{points.map((x, i) => <li key={i}><Icon name="check" size={15} stroke={2.6} /><span dangerouslySetInnerHTML={{ __html: x }} /></li>)}</ul>
            </div>
          )}

          {groups.map(([key, values]) => (
            <div className="opt-group" key={key}>
              <span className="label">{key} : <b style={{ color: 'var(--text)' }}>{sel[key]}</b></span>
              <div className="opt-btns">
                {values.map((v) => <button key={v} className={`opt-btn ${sel[key] === v ? 'on' : ''}`} disabled={!possible(key, v) && sel[key] !== v} onClick={() => pick(key, v)} aria-pressed={sel[key] === v}>{v}</button>)}
              </div>
            </div>
          ))}

          <div className="row" aria-live="polite">
            {out ? <span className="badge badge-danger">{t('product.outOfStock')}</span> : variant?.lowStock ? <span className="badge badge-warn"><Icon name="flame" size={13} />{t('product.lowStock', { count: stock })}</span> : <span className="badge badge-ok"><Icon name="check" size={13} />{t('product.inStock')}</span>}
            {variant?.sku && <span className="muted xs">SKU {variant.sku}</span>}
          </div>

          {p.shipping.vacationMessage && <div className="alert alert-warn"><Icon name="info" size={18} />{p.shipping.vacationMessage}</div>}

          <div className="buybox" ref={buyRef}>
            {!out ? (
              <>
                <div className="buybar">
                  <div className="qty">
                    <button aria-label="−" onClick={() => setQty(Math.max(1, qty - 1))}><Icon name="minus" size={16} /></button>
                    <output>{qty}</output>
                    <button aria-label="+" disabled={qty >= Math.min(stock, 20)} onClick={() => setQty(qty + 1)}><Icon name="plus" size={16} /></button>
                  </div>
                  <button className="btn btn-lg grow" disabled={busy || !variant} onClick={() => add()}>{busy ? <span className="spinner" /> : <><Icon name="bag" size={19} />{t('product.addToCart')}</>}</button>
                </div>
                {features.express_add !== false && <button className="btn btn-soft btn-block" disabled={busy || !variant} onClick={() => add(true)}>{t('product.buyNow')}</button>}
              </>
            ) : features.stock_alerts ? (
              <button className="btn btn-lg btn-soft btn-block" onClick={notify}><Icon name="bell" size={19} />{t('product.notifyMe')}</button>
            ) : null}
          </div>

          <div className="perks">
            <div className="perk"><Icon name="truck" size={20} />{t('product.ships', { days: p.shipping.handlingDays })}</div>
            <div className="perk"><Icon name="return" size={20} />{t('product.returns')}</div>
            <div className="perk"><Icon name="shield" size={20} />{t('product.secure')}</div>
          </div>
          {flags.length > 0 && <div className="alert alert-warn"><Icon name="alert" size={18} />{flags.join(' · ')}</div>}
          {(p.warning || p.prop65) && <div className="alert alert-warn"><Icon name="alert" size={18} /><span><b>{t('product.prop65')}</b>{p.warning ? ` — ${p.warning}` : ''}</span></div>}

          <div>
            {p.description && <Accordion title={t('product.description')} open><div className="rich" dangerouslySetInnerHTML={{ __html: p.description }} /></Accordion>}
            {guide && <Accordion title={guideTitle || t('guide.title')} open><SizeGuide guide={guide} /></Accordion>}
            {p.sections.filter((s) => s.kind !== 'highlights' && s.kind !== 'guide').map((s, i) => <Accordion key={i} title={s.title}><div className="rich" dangerouslySetInnerHTML={{ __html: s.body }} /></Accordion>)}
            {p.attributes.length > 0 && (
              <Accordion title={t('product.specs')}>
                <div className="col" style={{ gap: 6 }}>{p.attributes.map((a) => <div className="kv" key={a.key}><span>{a.label}</span><b style={{ color: 'var(--text)' }}>{a.value}{a.unit ? ` ${a.unit}` : ''}</b></div>)}</div>
              </Accordion>
            )}
          </div>
          <div className="row-wrap">
            <button className="btn btn-ghost btn-sm" onClick={share}><Icon name="share" size={16} />{t('product.share')}</button>
            {p.share?.whatsapp && <a className="btn btn-ghost btn-sm" href={p.share.whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
          </div>
        </div>
      </div>

      <CompareTable slug={p.slug} />
      {features.questions !== false && <Questions productId={p.id} />}
      {p.reviewsEnabled && <Reviews productId={p.id} productName={p.name} />}
      {!out && stick && <div className="sticky-buy"><div className="grow"><div className="price">{money(price)}</div><div className="muted xs truncate">{p.name}</div></div><button className="btn" disabled={busy || !variant} onClick={() => add()}>{busy ? <span className="spinner" /> : t('product.addToCart')}</button></div>}
    </>
  );
}
