'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { get, post, errorText, ApiError } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { useToast } from '@/lib/toast';
import { Icon } from './Icon';

interface Answer { id: string; body: string; createdAt: string; isStaff: boolean; author: string | null }
interface Question { id: string; body: string; createdAt: string; author: string; answers: Answer[] }
interface Result { items: Question[]; count: number; canAnswer: boolean; page: number; pages: number }

/** Questions et réponses publiques d'une fiche produit (style Amazon) : recherche, question, réponse de l'équipe ou d'un acheteur. */
export function Questions({ productId }: { productId: string }) {
  const { t, date } = useI18n();
  const { user } = useSession();
  const toast = useToast();
  const [data, setData] = useState<Result | null>(null);
  const [items, setItems] = useState<Question[]>([]);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [off, setOff] = useState(false);
  const [asking, setAsking] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [reply, setReply] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => { if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => setDebounced(search.trim()), 350); return () => { if (timer.current) clearTimeout(timer.current); }; }, [search]);

  const load = useCallback(async (pg: number, replace: boolean) => {
    try {
      const r = await get<Result>(`/products/${productId}/questions`, { page: pg, limit: 5, search: debounced || undefined });
      setData(r); setPage(pg); setItems((prev) => (replace ? r.items : [...prev, ...r.items]));
    } catch (err) { if (err instanceof ApiError && err.status === 404) setOff(true); setData((d) => d ?? { items: [], count: 0, canAnswer: false, page: 1, pages: 1 }); }
  }, [productId, debounced]);
  useEffect(() => { void load(1, true); }, [load, user?.id]);

  const ask = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try { await post('/me/questions', { productId, body: text }); toast.ok(t('qa.thanks')); setText(''); setAsking(false); } catch (err) { toast.error(errorText(err)); } finally { setBusy(false); }
  };
  const answer = async (e: React.FormEvent, id: string) => {
    e.preventDefault();
    setBusy(true);
    try { await post(`/me/questions/${id}/answers`, { body: reply }); toast.ok(t('qa.answerThanks')); setReply(''); setReplyTo(null); void load(1, true); }
    catch (err) { toast.error(err instanceof ApiError && err.code === 'NOT_BUYER' ? t('qa.buyersOnly') : errorText(err)); } finally { setBusy(false); }
  };

  // Section masquée si la fonction est coupée (404) ; sinon elle reste visible même vide, pour inviter à poser la 1re question.
  if (!data || off) return null;
  const total = data.count;

  return (
    <section className="section qa" id="questions">
      <div className="section-head"><h2>{t('qa.title')}</h2><button className="btn btn-soft btn-sm" onClick={() => (user ? setAsking(!asking) : toast.error(t('qa.signin')))}><Icon name="chat" size={15} />{t('qa.ask')}</button></div>

      {asking && (
        <form className="card col qa-form" onSubmit={ask}>
          <textarea className="textarea" required minLength={8} maxLength={300} rows={3} placeholder={t('qa.placeholder')} value={text} onChange={(e) => setText(e.target.value)} />
          <div className="spread"><span className="muted xs">{text.length}/300</span><button className="btn" disabled={busy}>{busy ? <span className="spinner" /> : t('qa.send')}</button></div>
        </form>
      )}

      {(total > 3 || search) && (
        <label className="qa-search"><Icon name="search" size={17} /><input className="input" type="search" value={search} placeholder={t('qa.search')} onChange={(e) => setSearch(e.target.value)} /></label>
      )}

      {items.length === 0 ? <p className="muted">{search ? t('qa.noMatch') : t('qa.empty')}</p> : (
        <div className="qa-list">
          {items.map((q) => (
            <article key={q.id} className="card qa-item">
              <div className="qa-q"><span className="qa-tag">{t('qa.q')}</span><div><b>{q.body}</b><div className="muted xs">{q.author} · {date(q.createdAt)}</div></div></div>
              {q.answers.length === 0 ? <p className="muted small qa-none">{t('qa.noAnswer')}</p> : q.answers.map((a) => (
                <div key={a.id} className="qa-a"><span className="qa-tag a">{t('qa.a')}</span>
                  <div>
                    <p>{a.body}</p>
                    <div className="muted xs row" style={{ gap: 6 }}>{a.isStaff ? <span className="badge badge-ok"><Icon name="shield" size={12} />{t('qa.staff')}</span> : <span>{a.author} · {t('qa.buyer')}</span>}<span>· {date(a.createdAt)}</span></div>
                  </div>
                </div>
              ))}
              {data.canAnswer && (replyTo === q.id ? (
                <form className="col qa-reply" onSubmit={(e) => void answer(e, q.id)}>
                  <textarea className="textarea" required minLength={2} maxLength={1000} rows={3} placeholder={t('qa.answerPh')} value={reply} onChange={(e) => setReply(e.target.value)} autoFocus />
                  <div className="row-wrap"><button className="btn btn-sm" disabled={busy}>{busy ? <span className="spinner" /> : t('qa.answerSend')}</button><button type="button" className="btn btn-ghost btn-sm" onClick={() => setReplyTo(null)}>{t('rv.close')}</button></div>
                </form>
              ) : <button className="btn btn-ghost btn-sm qa-btn" onClick={() => { setReplyTo(q.id); setReply(''); }}><Icon name="pencil" size={14} />{t('qa.answer')}</button>)}
            </article>
          ))}
        </div>
      )}
      {page < data.pages && <div style={{ textAlign: 'center', marginTop: 14 }}><button className="btn btn-soft" onClick={() => void load(page + 1, false)}>{t('qa.more')}</button></div>}
    </section>
  );
}
