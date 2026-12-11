'use client';
import { useEffect, useState } from 'react';
import { post, del, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/lib/toast';
import { useAdminList } from '@/lib/admin';
import { Icon } from '@/components/Icon';
import { PageHead, StatePager, StatusBadge, Toolbar, useSearch } from '@/components/admin/ui';

interface Ans { id: string; body: string; status: string; isStaff: boolean; createdAt: string; user?: { firstName?: string; lastName?: string } }
interface Row { id: string; body: string; status: string; createdAt: string; user?: { firstName?: string; lastName?: string; email?: string }; product?: { translations?: { locale: string; name: string }[] }; answers: Ans[] }
const STATUSES = ['pending', 'unanswered', 'approved', 'rejected'];

/** Questions des clientes : valider, répondre publiquement (badge « Vendeur »), valider ou masquer les réponses d'autres acheteuses. */
export default function QuestionsPage() {
  const { t, date, locale } = useI18n();
  const toast = useToast();
  const [q, dq, setQ] = useSearch();
  const [status, setStatus] = useState('pending');
  const { data, page, setPage, reload } = useAdminList<Row>('/admin/questions', { q: dq, status: status || undefined });
  const [reply, setReply] = useState<{ id: string; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { setReply(null); }, [status, page]);
  const run = async (fn: () => Promise<unknown>) => { setBusy(true); try { await fn(); void reload(); } catch (e) { toast.error(errorText(e)); } finally { setBusy(false); } };
  const prod = (r: Row) => r.product?.translations?.find((x) => x.locale === locale)?.name || r.product?.translations?.[0]?.name || '';
  const who = (u?: { firstName?: string; lastName?: string }) => `${u?.firstName || ''} ${u?.lastName?.slice(0, 1) || ''}`.trim() || '—';
  const needle = dq.trim().toLowerCase();
  const rows = (data?.items ?? []).filter((r) => !needle || r.body.toLowerCase().includes(needle) || prod(r).toLowerCase().includes(needle));
  return (
    <div className="stack">
      <PageHead title={t('adm.q.title')} sub={t('adm.q.sub')} />
      <Toolbar q={q} onQ={setQ} />
      <div className="chips"><button className={`chip ${!status ? 'active' : ''}`} onClick={() => setStatus('')}>{t('adm.all')}</button>{STATUSES.map((s) => <button key={s} className={`chip ${status === s ? 'active' : ''}`} onClick={() => setStatus(s)}>{t(`adm.q.st.${s}`)}</button>)}</div>
      {!data ? <div className="skeleton" style={{ height: 200, borderRadius: 18 }} /> : rows.length === 0 ? <div className="empty card"><Icon name="chat" size={54} /><p>{t('adm.q.empty')}</p></div> : (
        <div className="stack">
          {rows.map((r) => (
            <div key={r.id} className="card" style={{ padding: 16, display: 'grid', gap: 10, animation: 'fade-up .3s var(--ease) both' }}>
              <div className="spread" style={{ flexWrap: 'wrap', gap: 8 }}>
                <b style={{ overflowWrap: 'anywhere' }}>{r.body}</b>
                <StatusBadge status={r.status} map={{ pending: 'warn', approved: 'ok', rejected: 'danger' }} />
              </div>
              <p className="muted xs" style={{ margin: 0 }}>{who(r.user)} · {prod(r)} · {date(r.createdAt)}</p>
              {r.answers.map((a) => (
                <div key={a.id} className="card-flat small" style={{ display: 'grid', gap: 6 }}>
                  <div className="spread" style={{ gap: 8, flexWrap: 'wrap' }}>
                    <span className="row" style={{ gap: 6 }}>{a.isStaff ? <span className="badge badge-ok">{t('qa.staff')}</span> : <span className="badge">{t('adm.q.customerAnswer')} · {who(a.user)}</span>}<span className="muted xs">{date(a.createdAt)}</span></span>
                    <StatusBadge status={a.status} map={{ pending: 'warn', approved: 'ok', rejected: 'danger' }} />
                  </div>
                  <p style={{ margin: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{a.body}</p>
                  <div className="row-wrap">
                    {a.status !== 'approved' && <button className="btn btn-sm" disabled={busy} onClick={() => void run(() => post(`/admin/questions/answers/${a.id}/moderate`, { status: 'approved' }))}><Icon name="check" size={15} />{t('adm.q.approve')}</button>}
                    {a.status !== 'rejected' && <button className="btn btn-sm btn-danger-soft" disabled={busy} onClick={() => void run(() => post(`/admin/questions/answers/${a.id}/moderate`, { status: 'rejected' }))}><Icon name="x" size={15} />{t('adm.q.reject')}</button>}
                    <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => void run(() => del(`/admin/questions/answers/${a.id}`))}><Icon name="trash" size={14} />{t('adm.q.delete')}</button>
                  </div>
                </div>
              ))}
              {reply?.id === r.id && (
                <div className="col" style={{ gap: 8 }}>
                  <textarea className="textarea" rows={3} maxLength={1000} autoFocus value={reply.text} onChange={(e) => setReply({ id: r.id, text: e.target.value })} placeholder={t('adm.q.answerPh')} />
                  <div className="row-wrap"><button className="btn btn-sm" disabled={busy || reply.text.trim().length < 2} onClick={() => void run(async () => { await post(`/admin/questions/${r.id}/answer`, { body: reply.text.trim() }); setReply(null); })}><Icon name="check" size={15} />{t('adm.q.answer')}</button><button className="btn btn-ghost btn-sm" onClick={() => setReply(null)}>{t('common.cancel')}</button></div>
                </div>
              )}
              <div className="row-wrap">
                {r.status !== 'approved' && <button className="btn btn-sm" disabled={busy} onClick={() => void run(() => post(`/admin/questions/${r.id}/moderate`, { status: 'approved' }))}><Icon name="check" size={16} />{t('adm.q.approve')}</button>}
                {r.status !== 'rejected' && <button className="btn btn-sm btn-danger-soft" disabled={busy} onClick={() => void run(() => post(`/admin/questions/${r.id}/moderate`, { status: 'rejected' }))}><Icon name="x" size={16} />{t('adm.q.reject')}</button>}
                {reply?.id !== r.id && <button className="btn btn-sm btn-soft" onClick={() => setReply({ id: r.id, text: '' })}><Icon name="chat" size={16} />{t('adm.q.answer')}</button>}
                <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => void run(() => del(`/admin/questions/${r.id}`))}><Icon name="trash" size={14} />{t('adm.q.delete')}</button>
              </div>
            </div>
          ))}
        </div>
      )}
      {data && <StatePager page={page} pages={data.pages} onChange={setPage} />}
    </div>
  );
}
