'use client';
import { useCallback, useEffect, useState } from 'react';
import { api, errorText, post } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/lib/toast';
import { useAdminList, toCents } from '@/lib/admin';
import { Icon } from '@/components/Icon';
import { Modal } from '@/components/Modal';
import { DataTable, PageHead, StatePager, StatusBadge, Toolbar, useSearch } from '@/components/admin/ui';

interface Item { orderItemId: string; quantity: number; restock: boolean; orderItem: { name: string; sku: string; unitPriceCents: number; imageUrl?: string | null } }
interface Row { id: string; status: string; reason: string; comment: string | null; photoIds: string[]; adminNote: string | null; returnAddress: string | null; refundCents: number | null; createdAt: string; order: { number: string; email: string }; items: Item[] }
const STATUSES = ['REQUESTED', 'APPROVED', 'RECEIVED', 'REFUNDED', 'REJECTED'];

function Photo({ rid, mediaId }: { rid: string; mediaId: string }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let url: string | null = null; let dead = false;
    (async () => { try { const r = await api<Response>(`/admin/returns/${rid}/photos/${mediaId}`, { raw: true }); const b = await r.blob(); url = URL.createObjectURL(b); if (!dead) setSrc(url); } catch { /* photo indisponible */ } })();
    return () => { dead = true; if (url) URL.revokeObjectURL(url); };
  }, [rid, mediaId]);
  return src ? <a href={src} target="_blank" rel="noreferrer">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={src} alt="" style={{ width: 96, height: 96, objectFit: 'cover', borderRadius: 12 }} /></a> : <span className="skeleton" style={{ width: 96, height: 96, borderRadius: 12 }} />;
}

export default function ReturnsPage() {
  const { t, money, date, dateTime } = useI18n();
  const toast = useToast();
  const [q, dq, setQ] = useSearch();
  const [status, setStatus] = useState('');
  const { data, page, setPage, reload } = useAdminList<Row>('/admin/returns', { q: dq, status: status || undefined });
  const [open, setOpen] = useState<Row | null>(null);
  const [note, setNote] = useState('');
  const [addr, setAddr] = useState('');
  const [refund, setRefund] = useState('');
  const [restock, setRestock] = useState(true);
  const [busy, setBusy] = useState(false);
  const show = useCallback((r: Row) => { setOpen(r); setNote(r.adminNote || ''); setAddr(r.returnAddress || ''); setRefund(((r.items.reduce((s, i) => s + i.quantity * i.orderItem.unitPriceCents, 0)) / 100).toFixed(2)); setRestock(true); }, []);
  const act = async (action: 'approve' | 'reject' | 'receive' | 'refund') => {
    if (!open) return; setBusy(true);
    try {
      await post(`/admin/returns/${open.id}/${action}`, action === 'refund' ? { amountCents: toCents(refund), restock } : { note: note || undefined, returnAddress: addr || undefined });
      toast.ok(t('adm.returns.done')); setOpen(null); void reload();
    } catch (e) { toast.error(errorText(e)); }
    setBusy(false);
  };
  return (
    <div className="stack">
      <PageHead title={t('adm.returns.title')} sub={t('adm.returns.sub')} />
      <Toolbar q={q} onQ={setQ} />
      <div className="chips"><button className={`chip ${!status ? 'active' : ''}`} onClick={() => setStatus('')}>{t('adm.all')}</button>{STATUSES.map((s) => <button key={s} className={`chip ${status === s ? 'active' : ''}`} onClick={() => setStatus(s)}>{t(`ret.status.${s}`)}</button>)}</div>
      <DataTable<Row> rows={data?.items || null} onRow={show} cols={[
        { key: 'order', label: t('adm.orders.number'), render: (r) => <span><b>{r.order.number}</b><span className="muted xs" style={{ display: 'block' }}>{r.order.email}</span></span> },
        { key: 'reason', label: t('adm.reason'), render: (r) => t(`ret.reason.${r.reason}`) },
        { key: 'n', label: t('adm.returns.items'), hideMobile: true, render: (r) => r.items.reduce((s, i) => s + i.quantity, 0) },
        { key: 'date', label: t('adm.date'), hideMobile: true, render: (r) => date(r.createdAt) },
        { key: 'status', label: t('adm.status'), render: (r) => <StatusBadge status={r.status} map={{ REQUESTED: 'warn', APPROVED: 'info', RECEIVED: 'info', REFUNDED: 'ok', REJECTED: 'danger' }} /> },
      ]} />
      {data && <StatePager page={page} pages={data.pages} onChange={setPage} />}

      <Modal open={!!open} onClose={() => setOpen(null)} wide title={open ? `${t('adm.returns.one')} · ${open.order.number}` : ''}>
        {open && (
          <div className="stack">
            <div className="row-wrap"><StatusBadge status={open.status} map={{ REQUESTED: 'warn', APPROVED: 'info', RECEIVED: 'info', REFUNDED: 'ok', REJECTED: 'danger' }} /><span className="muted small">{dateTime(open.createdAt)}</span><span className="badge">{t(`ret.reason.${open.reason}`)}</span></div>
            {open.comment && <p className="card-flat" style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{open.comment}</p>}
            <div className="stack" style={{ gap: 8 }}>{open.items.map((i) => <div key={i.orderItemId} className="spread" style={{ padding: '8px 12px', borderRadius: 12, background: 'var(--surface)' }}><span>{i.orderItem.name}<span className="muted xs" style={{ display: 'block' }}>{i.orderItem.sku}</span></span><b>× {i.quantity}</b></div>)}</div>
            {open.photoIds.length > 0 && <div className="row-wrap">{open.photoIds.map((p) => <Photo key={p} rid={open.id} mediaId={p} />)}</div>}
            {open.refundCents ? <p className="small"><b>{t('adm.returns.refunded')}</b> {money(open.refundCents)}</p> : null}

            {(open.status === 'REQUESTED' || open.status === 'APPROVED') && <>
              <label className="field"><span>{t('adm.returns.note')}</span><textarea className="textarea" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('adm.returns.noteHint')} /></label>
              {open.status === 'REQUESTED' && <label className="field"><span>{t('adm.returns.address')}</span><textarea className="textarea" rows={3} value={addr} onChange={(e) => setAddr(e.target.value)} placeholder={t('adm.returns.addressHint')} /></label>}
            </>}
            {open.status === 'RECEIVED' && (
              <div className="stack">
                <label className="field"><span>{t('adm.returns.refundAmount')}</span><div className="adm-money"><span>$</span><input className="input" type="number" step="0.01" min="0" value={refund} onChange={(e) => setRefund(e.target.value)} /></div></label>
                <label className="row small"><span className="switch"><input type="checkbox" checked={restock} onChange={(e) => setRestock(e.target.checked)} /><span /></span>{t('adm.returns.restock')}</label>
              </div>
            )}
            <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
              {open.status === 'REQUESTED' && <><button className="btn btn-danger" disabled={busy} onClick={() => act('reject')}><Icon name="x" size={16} />{t('adm.returns.reject')}</button><button className="btn" disabled={busy} onClick={() => act('approve')}><Icon name="check" size={16} />{t('adm.returns.approve')}</button></>}
              {open.status === 'APPROVED' && <button className="btn" disabled={busy} onClick={() => act('receive')}><Icon name="box" size={16} />{t('adm.returns.receive')}</button>}
              {open.status === 'RECEIVED' && <button className="btn" disabled={busy} onClick={() => act('refund')}><Icon name="dollar" size={16} />{t('adm.returns.refund')}</button>}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
