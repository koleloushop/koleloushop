'use client';
import { useCallback, useEffect, useState } from 'react';
import { get, post, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/lib/toast';
import { useSession } from '@/lib/session';
import { useAdminList } from '@/lib/admin';
import { Icon } from '@/components/Icon';
import { Modal } from '@/components/Modal';
import { FormModal } from '@/components/admin/FormModal';
import { DataTable, PageHead, StatePager, Tabs, Toolbar, useSearch } from '@/components/admin/ui';
import type { FieldSpec } from '@/components/admin/form';

interface Row { id?: string; variantId: string; productId: string; sku: string; name: string; options: Record<string, string>; stock: number; reserved: number; available: number; lowStockAt: number; nextExpiry: string | null; stockValueCents: number }
interface Lot { id: string; code: string; quantity: number; expiresAt: string; expired: boolean; clearancePct: number; sku: string; name: string; supplier: string | null }
interface Move { id: string; delta: number; after: number; reason: string; reference: string | null; createdAt: string }
interface Supplier { id: string; name: string }
type Tab = 'stock' | 'expiring' | 'count';

export default function InventoryPage() {
  const { t } = useI18n();
  const [tab, setTab] = useState<Tab>('stock');
  return (
    <div className="stack">
      <PageHead title={t('adm.inventory.title')} sub={t('adm.inventory.sub')} />
      <Tabs value={tab} onChange={setTab} items={[{ key: 'stock', label: t('adm.inventory.stock') }, { key: 'expiring', label: t('adm.inventory.expiring') }, { key: 'count', label: t('adm.inventory.count') }]} />
      {tab === 'stock' && <Stock />}
      {tab === 'expiring' && <Expiring />}
      {tab === 'count' && <Count />}
    </div>
  );
}

function Stock() {
  const { t, money, dateTime, date } = useI18n();
  const { can } = useSession();
  const toast = useToast();
  const canWrite = can('inventory.write');
  const [q, dq, setQ] = useSearch();
  const [filter, setFilter] = useState('');
  const { data, page, setPage, reload } = useAdminList<Row>('/admin/inventory', { q: dq, filter: filter || undefined });
  const [adj, setAdj] = useState<Row | null>(null);
  const [lot, setLot] = useState<Row | null>(null);
  const [moves, setMoves] = useState<{ row: Row; list: Move[] } | null>(null);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  useEffect(() => { get<Supplier[]>('/admin/inventory/suppliers').then(setSuppliers).catch(() => undefined); }, []);
  const openMoves = async (r: Row) => { try { setMoves({ row: r, list: await get<Move[]>(`/admin/inventory/variants/${r.variantId}/movements`) }); } catch (e) { toast.error(errorText(e)); } };

  const adjFields: FieldSpec[] = [
    { key: 'delta', help: 'stockDelta', label: t('adm.inventory.delta'), type: 'number', required: true, hint: t('adm.inventory.deltaHint') },
    { key: 'reason', label: t('adm.reason'), type: 'select', options: ['restock', 'damaged', 'lost', 'return', 'correction', 'sample'].map((x) => ({ value: x, label: t(`adm.inventory.reason.${x}`) })) },
  ];
  const lotFields: FieldSpec[] = [
    { key: 'code', label: t('adm.inventory.lotCode'), required: true },
    { key: 'quantity', label: t('adm.inventory.qty'), type: 'number', required: true, min: 1 },
    { key: 'expiresAt', help: 'lots', label: t('adm.inventory.expiresAt'), type: 'date', hint: t('adm.inventory.expiresHint') },
    { key: 'supplierId', label: t('adm.suppliers.title'), type: 'select', options: [{ value: '', label: '—' }, ...suppliers.map((s) => ({ value: s.id, label: s.name }))] },
    { key: 'unitCostCents', label: t('adm.inventory.unitCost'), type: 'money' },
  ];
  const tone = (r: Row) => (r.available <= 0 ? 'badge-danger' : r.available <= r.lowStockAt ? 'badge-warn' : 'badge-ok');
  return (
    <div className="stack">
      <Toolbar q={q} onQ={setQ} />
      <div className="chips">{['', 'low', 'out'].map((f) => <button key={f} className={`chip ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>{t(`adm.inventory.filter.${f || 'all'}`)}</button>)}</div>
      <DataTable<Row> rows={data ? data.items.map((r) => ({ ...r, id: r.variantId })) : null} cols={[
        { key: 'name', label: t('adm.name'), render: (r) => <span><b>{r.name}</b><span className="muted xs" style={{ display: 'block' }}>{r.sku}{Object.values(r.options || {}).length ? ` · ${Object.values(r.options).join(' / ')}` : ''}</span></span> },
        { key: 'stock', label: t('adm.inventory.available'), render: (r) => <span className={`badge ${tone(r)}`}>{r.available}</span> },
        { key: 'res', label: t('adm.inventory.reserved'), hideMobile: true, render: (r) => r.reserved },
        { key: 'exp', label: t('adm.inventory.nextExpiry'), hideMobile: true, render: (r) => (r.nextExpiry ? date(r.nextExpiry) : '—') },
        { key: 'val', label: t('adm.inventory.value'), hideMobile: true, align: 'right', render: (r) => money(r.stockValueCents) },
      ]} actions={(r) => <>
        <button className="btn btn-icon btn-sm btn-ghost" onClick={() => void openMoves(r)} aria-label={t('adm.inventory.history')}><Icon name="clock" size={15} /></button>
        {canWrite && <><button className="btn btn-sm btn-soft" onClick={() => setAdj(r)}>{t('adm.inventory.adjust')}</button><button className="btn btn-icon btn-sm btn-soft" onClick={() => setLot(r)} aria-label={t('adm.inventory.addLot')}><Icon name="plus" size={15} /></button></>}
      </>} />
      {data && <StatePager page={page} pages={data.pages} onChange={setPage} />}
      <FormModal open={!!adj} onClose={() => setAdj(null)} title={adj ? `${adj.name} (${adj.stock})` : ''} fields={adjFields} defaults={{ delta: 1, reason: 'restock' }} onSubmit={async (b) => { await post('/admin/inventory/adjust', { variantId: adj!.variantId, delta: Number(b.delta), reason: b.reason }); void reload(); }} />
      <FormModal open={!!lot} onClose={() => setLot(null)} title={lot ? `${t('adm.inventory.addLot')} — ${lot.name}` : ''} fields={lotFields} defaults={{ quantity: 1 }}
        onSubmit={async (b) => { await post('/admin/inventory/lots', { variantId: lot!.variantId, code: b.code, quantity: Number(b.quantity), supplierId: b.supplierId || undefined, expiresAt: b.expiresAt || undefined, unitCostCents: b.unitCostCents ? b.unitCostCents : undefined }); void reload(); }} />
      <Modal open={!!moves} onClose={() => setMoves(null)} title={moves ? `${t('adm.inventory.history')} — ${moves.row.name}` : ''}>
        {moves && (moves.list.length === 0 ? <p className="muted">{t('adm.empty')}</p> : <div className="stack" style={{ gap: 8 }}>{moves.list.map((m) => <div key={m.id} className="spread" style={{ padding: '8px 12px', borderRadius: 12, background: 'var(--surface)' }}><span><b>{m.reason}</b><span className="muted xs" style={{ display: 'block' }}>{dateTime(m.createdAt)}{m.reference ? ` · ${m.reference}` : ''}</span></span><span><b style={{ color: m.delta < 0 ? 'var(--danger)' : 'var(--ok)' }}>{m.delta > 0 ? '+' : ''}{m.delta}</b><span className="muted xs"> → {m.after}</span></span></div>)}</div>)}
      </Modal>
    </div>
  );
}

function Expiring() {
  const { t, date } = useI18n();
  const [days, setDays] = useState(60);
  const [rows, setRows] = useState<Lot[] | null>(null);
  const load = useCallback(() => { get<Lot[]>('/admin/inventory/expiring', { days }).then(setRows).catch(() => setRows([])); }, [days]);
  useEffect(() => { load(); }, [load]);
  return (
    <div className="stack">
      <div className="row-wrap"><span className="muted small">{t('adm.inventory.expiringSub')}</span>{[30, 60, 90, 180].map((d) => <button key={d} className={`chip ${days === d ? 'active' : ''}`} onClick={() => setDays(d)}>{d} {t('adm.shipping.days')}</button>)}</div>
      <DataTable<Lot> rows={rows} empty={t('adm.inventory.noExpiring')} cols={[
        { key: 'name', label: t('adm.name'), render: (r) => <span><b>{r.name}</b><span className="muted xs" style={{ display: 'block' }}>{r.sku} · {r.code}</span></span> },
        { key: 'qty', label: t('adm.inventory.qty'), render: (r) => r.quantity },
        { key: 'exp', label: t('adm.inventory.expiresAt'), render: (r) => <span className={`badge ${r.expired ? 'badge-danger' : 'badge-warn'}`}>{date(r.expiresAt)}</span> },
        { key: 'pct', label: t('adm.inventory.clearance'), render: (r) => (r.clearancePct ? <span className="badge badge-primary">−{r.clearancePct}%</span> : '—') },
      ]} />
    </div>
  );
}

/** Inventaire par code-barres : on scanne ou saisit, on compte, puis on enregistre les écarts. */
function Count() {
  const { t } = useI18n();
  const toast = useToast();
  const [code, setCode] = useState('');
  const [lines, setLines] = useState<{ variantId: string; name: string; sku: string; stock: number; counted: number }[]>([]);
  const [busy, setBusy] = useState(false);
  const scan = async (e: React.FormEvent) => {
    e.preventDefault(); const c = code.trim(); if (!c) return;
    setCode('');
    const existing = lines.find((l) => l.sku === c);
    if (existing) { setLines(lines.map((l) => (l === existing ? { ...l, counted: l.counted + 1 } : l))); return; }
    try {
      const r = await get<{ found?: boolean; variantId?: string; id?: string; sku: string; name?: string; stock?: number; product?: { translations?: { name: string }[] }; variant?: { id: string; sku: string; stock: number } }>(`/admin/products/barcode/${encodeURIComponent(c)}`);
      if (r.found === false) throw new Error('?');
      const vid = r.variantId || r.variant?.id || r.id;
      if (!vid) throw new Error('?');
      setLines((x) => [...x, { variantId: vid, name: r.name || r.product?.translations?.[0]?.name || r.sku || c, sku: r.sku || r.variant?.sku || c, stock: r.stock ?? r.variant?.stock ?? 0, counted: 1 }]);
    } catch { toast.error(t('adm.inventory.unknownCode', { code: c })); }
  };
  const save = async () => {
    setBusy(true);
    try { await post('/admin/inventory/count', { items: lines.map((l) => ({ variantId: l.variantId, counted: l.counted })) }); toast.ok(t('adm.inventory.countDone')); setLines([]); } catch (e) { toast.error(errorText(e)); }
    setBusy(false);
  };
  return (
    <div className="stack">
      <p className="muted small" style={{ margin: 0 }}>{t('adm.inventory.countSub')}</p>
      <form className="row" onSubmit={scan}><input className="input" autoFocus value={code} onChange={(e) => setCode(e.target.value)} placeholder={t('adm.inventory.scan')} inputMode="text" /><button className="btn"><Icon name="scan" size={18} />{t('adm.add')}</button></form>
      {lines.length > 0 && <>
        <div className="stack" style={{ gap: 8 }}>
          {lines.map((l) => (
            <div key={l.variantId} className="spread card-flat" style={{ gap: 10 }}>
              <span style={{ minWidth: 0 }}><b>{l.name}</b><span className="muted xs" style={{ display: 'block' }}>{l.sku} · {t('adm.inventory.expected', { n: l.stock })}</span></span>
              <span className="row"><button className="btn btn-icon btn-sm btn-soft" onClick={() => setLines(lines.map((x) => (x === l ? { ...x, counted: Math.max(0, x.counted - 1) } : x)))} aria-label="−"><Icon name="minus" size={15} /></button><input className="input" type="number" min={0} style={{ width: 76, textAlign: 'center' }} value={l.counted} onChange={(e) => setLines(lines.map((x) => (x === l ? { ...x, counted: Math.max(0, Number(e.target.value) || 0) } : x)))} /><button className="btn btn-icon btn-sm btn-soft" onClick={() => setLines(lines.map((x) => (x === l ? { ...x, counted: x.counted + 1 } : x)))} aria-label="+"><Icon name="plus" size={15} /></button></span>
            </div>
          ))}
        </div>
        <button className="btn" onClick={save} disabled={busy}>{busy ? <span className="spinner" /> : <><Icon name="check" size={18} />{t('adm.inventory.saveCount')}</>}</button>
      </>}
    </div>
  );
}
