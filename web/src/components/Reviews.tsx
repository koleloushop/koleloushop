'use client';
import { useEffect, useState } from 'react';
import { get, post, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { useToast } from '@/lib/toast';
import { Icon } from './Icon';

interface Review { id: string; rating: number; title?: string | null; body: string; authorName?: string; createdAt: string; reply?: string | null; verified?: boolean }
interface Result { items?: Review[]; average?: number; count?: number; summary?: { average: number; count: number } }

export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return <span className="row" style={{ gap: 2, color: 'var(--gold)' }} aria-label={`${value}/5`}>{[1, 2, 3, 4, 5].map((n) => <Icon key={n} name="star" size={size} fill={n <= Math.round(value)} style={{ opacity: n <= Math.round(value) ? 1 : .35 }} />)}</span>;
}

export function Reviews({ productId }: { productId: string; productName?: string }) {
  const { t, date } = useI18n();
  const { user } = useSession();
  const toast = useToast();
  const [data, setData] = useState<Result | null>(null);
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { void get<Result>(`/reviews/product/${productId}`, undefined, { auth: false }).then(setData).catch(() => setData({ items: [] })); }, [productId]);
  const items = data?.items || [];
  const avg = data?.average ?? data?.summary?.average ?? 0;
  const count = data?.count ?? data?.summary?.count ?? items.length;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try { await post('/me/reviews', { productId, rating, title: title || undefined, body }); toast.ok(t('reviews.thanks')); setOpen(false); setBody(''); setTitle(''); } catch (err) { toast.error(errorText(err)); } finally { setBusy(false); }
  };

  return (
    <section className="section" id="reviews">
      <div className="section-head"><h2>{t('reviews.title')}</h2>{user && <button className="btn btn-soft btn-sm" onClick={() => setOpen(!open)}><Icon name="pencil" size={15} />{t('reviews.write')}</button>}</div>
      {count > 0 && <div className="row" style={{ marginBottom: 14 }}><b style={{ fontSize: '1.6rem' }}>{avg.toFixed(1)}</b><Stars value={avg} size={20} /><span className="muted">({count})</span></div>}
      {open && (
        <form className="card col" onSubmit={submit} style={{ marginBottom: 16 }}>
          <div className="row" role="radiogroup" aria-label={t('reviews.rating')}>{[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} aria-checked={rating === n} role="radio" onClick={() => setRating(n)} style={{ color: 'var(--gold)' }}><Icon name="star" size={30} fill={n <= rating} /></button>)}</div>
          <input className="input" placeholder={t('reviews.titleField')} maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} />
          <textarea className="textarea" required minLength={5} maxLength={2000} placeholder={t('reviews.body')} value={body} onChange={(e) => setBody(e.target.value)} />
          <button className="btn" disabled={busy}>{busy ? <span className="spinner" /> : t('reviews.send')}</button>
        </form>
      )}
      {items.length === 0 ? <p className="muted">{t('reviews.empty')}</p> : (
        <div className="grid grid-2">
          {items.map((r) => (
            <article key={r.id} className="card col" style={{ gap: 6 }}>
              <div className="spread"><Stars value={r.rating} /><span className="muted xs">{date(r.createdAt)}</span></div>
              {r.title && <b>{r.title}</b>}
              <p>{r.body}</p>
              <div className="muted xs">{r.authorName}{r.verified ? ` · ${t('reviews.verified')}` : ''}</div>
              {r.reply && <div className="card-flat small"><b>{t('reviews.reply')}</b><p>{r.reply}</p></div>}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
