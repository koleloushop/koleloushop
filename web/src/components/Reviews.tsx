'use client';
import { useCallback, useEffect, useState } from 'react';
import { get, post, errorText, ApiError } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { useToast } from '@/lib/toast';
import { Icon } from './Icon';
import { PhotoPicker } from './PhotoPicker';

interface Review { id: string; rating: number; title?: string | null; body: string; photoIds: string[]; author?: string; createdAt: string; reply?: string | null; verified?: boolean; helpfulCount: number; voted?: boolean }
interface Result { items: Review[]; average: number; count: number; withPhotos: number; gallery: { reviewId: string; mediaId: string }[]; distribution: Record<string, number>; page: number; pages: number; total: number }

export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return <span className="row" style={{ gap: 2, color: 'var(--gold)' }} aria-label={`${value}/5`}>{[1, 2, 3, 4, 5].map((n) => <Icon key={n} name="star" size={size} fill={n <= Math.round(value)} style={{ opacity: n <= Math.round(value) ? 1 : .35 }} />)}</span>;
}

const photoSrc = (reviewId: string, mediaId: string) => `/v1/reviews/${reviewId}/photos/${mediaId}`;

/** Visionneuse plein écran : flèches, Échap, balayage tactile. */
function Lightbox({ list, start, onClose }: { list: { reviewId: string; mediaId: string }[]; start: number; onClose: () => void }) {
  const { t } = useI18n();
  const [i, setI] = useState(start);
  const go = useCallback((d: number) => setI((x) => (x + d + list.length) % list.length), [list.length]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); };
    document.addEventListener('keydown', key);
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = prev; };
  }, [go, onClose]);
  const [x0, setX0] = useState<number | null>(null);
  const cur = list[i];
  return (
    <div className="lightbox" role="dialog" aria-modal="true" onClick={onClose} onTouchStart={(e) => setX0(e.touches[0].clientX)} onTouchEnd={(e) => { if (x0 !== null) { const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); } setX0(null); }}>
      <button className="lb-close btn btn-icon" aria-label={t('rv.close')} onClick={onClose}><Icon name="x" size={20} /></button>
      {list.length > 1 && <button className="lb-nav prev btn btn-icon" aria-label="‹" onClick={(e) => { e.stopPropagation(); go(-1); }}><Icon name="chev" size={20} style={{ transform: 'rotate(180deg)' }} /></button>}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img key={cur.mediaId} src={photoSrc(cur.reviewId, cur.mediaId)} alt="" onClick={(e) => e.stopPropagation()} />
      {list.length > 1 && <button className="lb-nav next btn btn-icon" aria-label="›" onClick={(e) => { e.stopPropagation(); go(1); }}><Icon name="chev" size={20} /></button>}
      {list.length > 1 && <span className="lb-count">{t('rv.of', { i: i + 1, n: list.length })}</span>}
    </div>
  );
}

export function Reviews({ productId }: { productId: string; productName?: string }) {
  const { t, date } = useI18n();
  const { user } = useSession();
  const toast = useToast();
  const [data, setData] = useState<Result | null>(null);
  const [items, setItems] = useState<Review[]>([]);
  const [page, setPage] = useState(1);
  const [photosOnly, setPhotosOnly] = useState(false);
  const [sort, setSort] = useState<'recent' | 'helpful'>('recent');
  const [stars, setStars] = useState(0);
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [photoIds, setPhotoIds] = useState<string[]>([]);
  const [formKey, setFormKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [box, setBox] = useState<{ list: { reviewId: string; mediaId: string }[]; start: number } | null>(null);

  const load = useCallback(async (pg: number, replace: boolean) => {
    try {
      const r = await get<Result>(`/reviews/product/${productId}`, { page: pg, limit: 6, sort, photos: photosOnly ? 1 : undefined, rating: stars || undefined });
      setData(r); setPage(pg);
      setItems((prev) => (replace ? r.items : [...prev, ...r.items]));
    } catch { setData((d) => d ?? { items: [], average: 0, count: 0, withPhotos: 0, gallery: [], distribution: {}, page: 1, pages: 1, total: 0 }); }
  }, [productId, sort, photosOnly, stars]);
  useEffect(() => { void load(1, true); }, [load, user?.id]);

  const count = data?.count ?? 0;
  const avg = data?.average ?? 0;
  const dist = data?.distribution ?? {};

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await post('/me/reviews', { productId, rating, title: title || undefined, body, photoIds: photoIds.length ? photoIds : undefined });
      toast.ok(t('reviews.thanks')); setOpen(false); setBody(''); setTitle(''); setPhotoIds([]); setFormKey((k) => k + 1);
    } catch (err) { toast.error(err instanceof ApiError && err.code === 'NOT_BUYER' ? t('rv.buyersOnly') : errorText(err)); } finally { setBusy(false); }
  };

  const vote = async (r: Review) => {
    if (!user) return toast.error(t('rv.signin'));
    try {
      const res = await post<{ voted: boolean; helpfulCount: number }>(`/me/reviews/${r.id}/helpful`);
      setItems((list) => list.map((x) => (x.id === r.id ? { ...x, voted: res.voted, helpfulCount: res.helpfulCount } : x)));
    } catch (err) { toast.error(errorText(err)); }
  };

  return (
    <section className="section reviews" id="reviews">
      <div className="section-head"><h2>{t('reviews.title')}</h2><button className="btn btn-soft btn-sm" onClick={() => (user ? setOpen(!open) : toast.error(t('rv.signin')))}><Icon name="pencil" size={15} />{t('reviews.write')}</button></div>

      {count > 0 && (
        <div className="rv-summary">
          <div className="rv-score"><b>{avg.toFixed(1)}</b><Stars value={avg} size={20} /><span className="muted small">{count}</span></div>
          <div className="rv-bars" role="group">
            {[5, 4, 3, 2, 1].map((n) => {
              const c = dist[String(n)] ?? 0;
              return (
                <button key={n} type="button" className={`rv-bar ${stars === n ? 'on' : ''}`} aria-pressed={stars === n} aria-label={t('rv.stars', { n })} onClick={() => setStars(stars === n ? 0 : n)} disabled={!c && stars !== n}>
                  <span>{n}</span><Icon name="star" size={13} fill /><span className="track"><span style={{ width: `${(c / count) * 100}%` }} /></span><span className="muted xs">{c}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {data && data.gallery.length > 0 && (
        <div className="rv-gallery" aria-label={t('rv.custPhotos')}>
          <b className="small">{t('rv.custPhotos')}</b>
          <div className="rv-strip">
            {data.gallery.map((g, i) => (
              <button key={`${g.reviewId}-${g.mediaId}`} type="button" onClick={() => setBox({ list: data.gallery, start: i })} aria-label={`${t('rv.custPhotos')} ${i + 1}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photoSrc(g.reviewId, g.mediaId)} alt="" loading="lazy" />
              </button>
            ))}
          </div>
        </div>
      )}

      {open && (
        <form className="card col rv-form" onSubmit={submit}>
          <div className="row" role="radiogroup" aria-label={t('reviews.rating')}>{[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} aria-checked={rating === n} role="radio" onClick={() => setRating(n)} style={{ color: 'var(--gold)' }}><Icon name="star" size={32} fill={n <= rating} /></button>)}</div>
          <input className="input" placeholder={t('reviews.titleField')} maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} />
          <textarea className="textarea" required minLength={5} maxLength={2000} placeholder={t('reviews.body')} value={body} onChange={(e) => setBody(e.target.value)} />
          <div className="col" style={{ gap: 6 }}>
            <b className="small">{t('rv.photos')}</b>
            <PhotoPicker key={formKey} kind="review" max={4} onChange={setPhotoIds} />
            <span className="muted xs">{t('rv.photosHint')}</span>
          </div>
          <button className="btn" disabled={busy}>{busy ? <span className="spinner" /> : t('reviews.send')}</button>
        </form>
      )}

      {(count > 0 || stars > 0 || photosOnly) && (
        <div className="rv-filters">
          <div className="chips">
            <button className={`chip ${!photosOnly ? 'active' : ''}`} onClick={() => setPhotosOnly(false)}>{t('rv.all')}</button>
            {(data?.withPhotos ?? 0) > 0 && <button className={`chip ${photosOnly ? 'active' : ''}`} onClick={() => setPhotosOnly(true)}><Icon name="camera" size={14} />{t('rv.withPhotos', { count: data?.withPhotos ?? 0 })}</button>}
          </div>
          <div className="chips">
            <button className={`chip ${sort === 'recent' ? 'active' : ''}`} onClick={() => setSort('recent')}>{t('rv.sort.recent')}</button>
            <button className={`chip ${sort === 'helpful' ? 'active' : ''}`} onClick={() => setSort('helpful')}>{t('rv.sort.helpful')}</button>
          </div>
        </div>
      )}

      {count === 0 && !(data === null) ? <p className="muted">{t('reviews.empty')}</p> : items.length === 0 && data ? <p className="muted">{t('rv.noMatch')}</p> : (
        <div className="rv-list">
          {items.map((r) => (
            <article key={r.id} className="card rv-card">
              <div className="spread"><Stars value={r.rating} /><span className="muted xs">{date(r.createdAt)}</span></div>
              {r.title && <b>{r.title}</b>}
              <p>{r.body}</p>
              {r.photoIds.length > 0 && (
                <div className="rv-photos">
                  {r.photoIds.map((m, i) => (
                    <button key={m} type="button" onClick={() => setBox({ list: r.photoIds.map((x) => ({ reviewId: r.id, mediaId: x })), start: i })} aria-label={`${t('rv.custPhotos')} ${i + 1}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={photoSrc(r.id, m)} alt="" loading="lazy" />
                    </button>
                  ))}
                </div>
              )}
              <div className="spread rv-foot">
                <span className="muted xs">{r.author}{r.verified ? ` · ${t('reviews.verified')}` : ''}</span>
                <button type="button" className={`rv-help ${r.voted ? 'on' : ''}`} aria-pressed={!!r.voted} onClick={() => void vote(r)}>
                  <Icon name="check" size={14} stroke={2.4} />{t('rv.helpful')}{r.helpfulCount > 0 && <b>{r.helpfulCount}</b>}
                </button>
              </div>
              {r.reply && <div className="card-flat small"><b>{t('reviews.reply')}</b><p>{r.reply}</p></div>}
            </article>
          ))}
        </div>
      )}
      {data && page < data.pages && <div style={{ textAlign: 'center', marginTop: 14 }}><button className="btn btn-soft" onClick={() => void load(page + 1, false)}>{t('rv.more')}</button></div>}
      {box && <Lightbox list={box.list} start={box.start} onClose={() => setBox(null)} />}
    </section>
  );
}
