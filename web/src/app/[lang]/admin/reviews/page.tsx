'use client';
import { useEffect, useState } from 'react';
import { api, post, del, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/lib/toast';
import { useAdminList } from '@/lib/admin';
import { Icon } from '@/components/Icon';
import { Modal } from '@/components/Modal';
import { PageHead, StatePager, StatusBadge, Toolbar, useSearch } from '@/components/admin/ui';

interface Row { id: string; photoIds?: string[]; rating: number; title?: string | null; body?: string | null; status: string; verified?: boolean; orderItemId?: string | null; reply?: string | null; createdAt: string; authorName?: string; user?: { firstName?: string; lastName?: string }; product?: { translations?: { locale: string; name: string }[] }; productName?: string }
const STATUSES = ['pending', 'approved', 'rejected'];
const REASONS = ['spam', 'offensive', 'off_topic', 'personal_data', 'fake'];

/** Photo d'un avis : récupérée avec la session de l'équipe (l'avis n'est pas encore public). */
function AdminPhoto({ rid, mediaId }: { rid: string; mediaId: string }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    let dead = false; let url = '';
    (async () => { try { const r = await api<Response>(`/admin/reviews/${rid}/photos/${mediaId}`, { raw: true }); const b = await r.blob(); url = URL.createObjectURL(b); if (!dead) setSrc(url); } catch { /* photo indisponible */ } })();
    return () => { dead = true; if (url) URL.revokeObjectURL(url); };
  }, [rid, mediaId]);
  return src ? <a href={src} target="_blank" rel="noopener noreferrer" className="rv-adm-photo">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={src} alt="" /></a> : <span className="rv-adm-photo skeleton" />;
}

export default function ReviewsPage() {
  const { t, date, locale } = useI18n();
  const toast = useToast();
  const [q, dq, setQ] = useSearch();
  const [status, setStatus] = useState('pending');
  const { data, page, setPage, reload } = useAdminList<Row>('/admin/reviews', { q: dq, status: status || undefined });
  const [rej, setRej] = useState<Row | null>(null);
  const [reason, setReason] = useState('spam');
  const [reply, setReply] = useState<{ row: Row; text: string } | null>(null);
  const run = async (fn: () => Promise<unknown>) => { try { await fn(); void reload(); } catch (e) { toast.error(errorText(e)); } };
  const prod = (r: Row) => r.productName || r.product?.translations?.find((x) => x.locale === locale)?.name || r.product?.translations?.[0]?.name || '';
  const who = (r: Row) => r.authorName || `${r.user?.firstName || ''} ${r.user?.lastName || ''}`.trim() || '—';
  return (
    <div className="stack">
      <PageHead title={t('adm.reviews.title')} sub={t('adm.reviews.sub')} />
      <Toolbar q={q} onQ={setQ} />
      <div className="chips"><button className={`chip ${!status ? 'active' : ''}`} onClick={() => setStatus('')}>{t('adm.all')}</button>{STATUSES.map((s) => <button key={s} className={`chip ${status === s ? 'active' : ''}`} onClick={() => setStatus(s)}>{t(`adm.reviews.st.${s}`)}</button>)}</div>
      {!data ? <div className="skeleton" style={{ height: 200, borderRadius: 18 }} /> : data.items.length === 0 ? <div className="empty card"><Icon name="star" size={54} /><p>{t('adm.reviews.empty')}</p></div> : (
        <div className="stack">
          {data.items.map((r) => (
            <div key={r.id} className="card" style={{ padding: 16, display: 'grid', gap: 10, animation: 'fade-up .3s var(--ease) both' }}>
              <div className="spread" style={{ flexWrap: 'wrap', gap: 8 }}>
                <span className="row"><span style={{ color: '#E0A526', letterSpacing: 2 }} aria-label={`${r.rating}/5`}>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span>{(r.verified || r.orderItemId) && <span className="badge badge-ok">{t('adm.reviews.verified')}</span>}</span>
                <StatusBadge status={r.status} map={{ pending: 'warn', approved: 'ok', rejected: 'danger' }} />
              </div>
              {r.title && <b>{r.title}</b>}
              {r.body && <p style={{ margin: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{r.body}</p>}
              {!!r.photoIds?.length && <div className="row-wrap" aria-label={t('adm.reviews.photos')}>{r.photoIds.map((m) => <AdminPhoto key={m} rid={r.id} mediaId={m} />)}</div>}
              <p className="muted xs" style={{ margin: 0 }}>{who(r)} · {prod(r)} · {date(r.createdAt)}</p>
              {r.reply && <div className="card-flat small"><b>{t('adm.reviews.yourReply')}</b><br />{r.reply}<button className="btn btn-ghost btn-sm" onClick={() => void run(() => del(`/admin/reviews/${r.id}/reply`))}>{t('common.remove')}</button></div>}
              <div className="row-wrap">
                {r.status !== 'approved' && <button className="btn btn-sm" onClick={() => void run(() => post(`/admin/reviews/${r.id}/moderate`, { status: 'approved' }))}><Icon name="check" size={16} />{t('adm.reviews.approve')}</button>}
                {r.status !== 'rejected' && <button className="btn btn-sm btn-danger-soft" onClick={() => { setRej(r); setReason('spam'); }}><Icon name="x" size={16} />{t('adm.reviews.reject')}</button>}
                <button className="btn btn-sm btn-soft" onClick={() => setReply({ row: r, text: r.reply || '' })}><Icon name="chat" size={16} />{t('adm.reviews.reply')}</button>
              </div>
            </div>
          ))}
        </div>
      )}
      {data && <StatePager page={page} pages={data.pages} onChange={setPage} />}
      <Modal open={!!rej} onClose={() => setRej(null)} title={t('adm.reviews.reject')} footer={<><button className="btn btn-ghost" onClick={() => setRej(null)}>{t('common.cancel')}</button><button className="btn btn-danger" onClick={() => void run(async () => { await post(`/admin/reviews/${rej!.id}/moderate`, { status: 'rejected', reason }); setRej(null); })}>{t('adm.reviews.reject')}</button></>}>
        <div className="stack">{REASONS.map((x) => <label key={x} className="row" style={{ padding: '10px 12px', borderRadius: 14, background: reason === x ? 'var(--tint)' : 'var(--surface)' }}><input type="radio" name="reason" checked={reason === x} onChange={() => setReason(x)} style={{ accentColor: 'var(--primary)', width: 18, height: 18 }} />{t(`adm.reviews.reason.${x}`)}</label>)}</div>
      </Modal>
      <Modal open={!!reply} onClose={() => setReply(null)} title={t('adm.reviews.reply')} footer={<><button className="btn btn-ghost" onClick={() => setReply(null)}>{t('common.cancel')}</button><button className="btn" disabled={!reply?.text.trim()} onClick={() => void run(async () => { await post(`/admin/reviews/${reply!.row.id}/moderate`, { status: reply!.row.status === 'rejected' ? 'rejected' : 'approved', reply: reply!.text.trim() }); setReply(null); })}>{t('common.save')}</button></>}>
        <textarea className="textarea" rows={4} value={reply?.text || ''} onChange={(e) => setReply((x) => (x ? { ...x, text: e.target.value } : x))} placeholder={t('adm.reviews.replyHint')} />
      </Modal>
    </div>
  );
}
