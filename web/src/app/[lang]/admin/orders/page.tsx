'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { api, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/lib/toast';
import { useSession } from '@/lib/session';
import { useAdminList } from '@/lib/admin';
import { Icon } from '@/components/Icon';
import { Modal } from '@/components/Modal';
import { DataTable, PageHead, StatePager, StatusBadge, Toolbar, useSearch } from '@/components/admin/ui';

interface Row { id: string; number: string; email: string; status: string; totalCents: number; createdAt: string; paidAt: string | null; shippingAddress: { firstName: string; lastName: string; state: string }; promisedShipAt: string | null; simulated?: boolean }
type Res = { counts?: Record<string, number> };
const STATUSES = ['PAID', 'PREPARING', 'PARTIALLY_SHIPPED', 'SHIPPED', 'DELIVERED', 'PENDING_PAYMENT', 'CANCELLED', 'REFUNDED'];

function Inner() {
  const { t, href, money, date } = useI18n();
  const toast = useToast();
  const router = useRouter();
  const sp = useSearchParams();
  const [q, dq, setQ] = useSearch();
  const [status, setStatus] = useState(sp.get('status') || '');
  const [toShip, setToShip] = useState(sp.get('toShip') === '1');
  const [late, setLate] = useState(sp.get('late') === '1');
  const [sel, setSel] = useState<string[]>([]);
  const { can } = useSession();
  const [imp, setImp] = useState(false);
  const [report, setReport] = useState<{ total: number; shipped: number; errors: { line: number; message: string }[] } | null>(null);
  const { data, page, setPage, reload } = useAdminList<Row>('/admin/orders', { q: dq, status: status || undefined, toShip: toShip ? 1 : undefined, late: late ? 1 : undefined });
  const counts = (data as unknown as Res | null)?.counts || {};

  const slips = async () => {
    try {
      const res = await api<Response>('/admin/orders/packing-slips', { method: 'POST', body: { ids: sel }, raw: true });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      window.open(URL.createObjectURL(await res.blob()), '_blank');
    } catch (e) { toast.error(errorText(e)); }
  };
  const importCsv = async (file: File | undefined) => {
    if (!file) return;
    try {
      const form = new FormData();
      form.append('file', file);
      setReport(await api('/admin/orders/shipments/import', { method: 'POST', form }));
      reload();
    } catch (e) { toast.error(errorText(e)); }
  };
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <div className="stack">
      <PageHead title={t('adm.n.orders')} actions={<>{can('orders.ship') && <button className="btn btn-ghost btn-sm" onClick={() => { setReport(null); setImp(true); }}><Icon name="upload" size={16} />{t('adm.orders.import')}</button>}{sel.length > 0 && <button className="btn btn-sm" onClick={slips}><Icon name="download" size={16} />{t('adm.orders.slips', { n: sel.length })}</button>}</>} />
      <Toolbar q={q} onQ={setQ} placeholder={t('adm.orders.search')}>
        <button className={`chip ${toShip ? 'active' : ''}`} onClick={() => setToShip(!toShip)}><Icon name="truck" size={14} />{t('adm.dash.toShip')}</button>
        <button className={`chip ${late ? 'active' : ''}`} onClick={() => setLate(!late)}><Icon name="clock" size={14} />{t('adm.dash.late')}</button>
      </Toolbar>
      <div className="chips">
        <button className={`chip ${status === '' ? 'active' : ''}`} onClick={() => setStatus('')}>{t('adm.all')}</button>
        {STATUSES.map((s) => <button key={s} className={`chip ${status === s ? 'active' : ''}`} onClick={() => setStatus(s)}>{t(`order.status.${s}`)}{counts[s] ? <span className="n">{counts[s]}</span> : null}</button>)}
      </div>
      <DataTable<Row> rows={data?.items || null} onRow={(r) => router.push(href(`/admin/orders/${r.id}`))} cols={[
        { key: 'sel', label: '', render: (r) => <input type="checkbox" checked={sel.includes(r.id)} onClick={(e) => e.stopPropagation()} onChange={() => toggle(r.id)} aria-label={r.number} style={{ width: 18, height: 18, accentColor: 'var(--primary)' }} /> },
        { key: 'number', label: t('adm.orders.number'), render: (r) => <b className="row" style={{ gap: 6 }}>{r.number}{r.simulated && <span className="badge badge-sim">{t('pay.sim.badge')}</span>}</b> },
        { key: 'date', label: t('adm.date'), render: (r) => date(r.paidAt || r.createdAt) },
        { key: 'customer', label: t('adm.n.customers'), render: (r) => <span>{r.shippingAddress?.firstName} {r.shippingAddress?.lastName}<span className="muted xs" style={{ display: 'block' }}>{r.email}</span></span> },
        { key: 'state', label: t('address.state'), render: (r) => r.shippingAddress?.state || '—', hideMobile: true },
        { key: 'status', label: t('adm.status'), render: (r) => <StatusBadge status={r.status} /> },
        { key: 'total', label: t('cart.total'), align: 'right', render: (r) => <b>{money(r.totalCents)}</b> },
      ]} />
      {data && <StatePager page={page} pages={data.pages} onChange={setPage} />}
      <Modal open={imp} onClose={() => setImp(false)} title={t('adm.orders.import')}>
        <div className="stack">
          <p className="muted small">{t('adm.orders.importHelp')}</p>
          <code className="card-flat small" style={{ display: 'block' }}>order_number,tracking_number,carrier</code>
          <input type="file" accept=".csv,text/csv" className="input" style={{ paddingTop: 10 }} onChange={(e) => void importCsv(e.target.files?.[0])} />
          {report && <div className={`alert ${report.errors.length ? 'alert-warn' : 'alert-ok'}`} style={{ flexDirection: 'column' }}><b>{t('adm.orders.importDone', { n: report.shipped, total: report.total })}</b>{report.errors.map((x) => <span key={x.line} className="small">{t('adm.line', { n: x.line })} : {x.message}</span>)}</div>}
        </div>
      </Modal>
    </div>
  );
}
export default function OrdersAdmin() { return <Suspense fallback={<div className="skeleton" style={{ height: 300 }} />}><Inner /></Suspense>; }
