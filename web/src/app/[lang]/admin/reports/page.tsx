'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { download, errorText, get } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/lib/toast';
import { Icon } from '@/components/Icon';
import { DataTable, PageHead, Stat } from '@/components/admin/ui';

interface Sale { day: string; orders: number; cents: number }
interface Tax { state: string; orders: number; salesCents: number; taxCents: number }
interface TaxRes { period: Tax[]; alerts: { state: string; message?: string; salesCents?: number; thresholdCents?: number }[] }
const iso = (d: Date) => d.toISOString().slice(0, 10);
const PRESETS = [{ k: '7', days: 7 }, { k: '30', days: 30 }, { k: '90', days: 90 }, { k: '365', days: 365 }];

export default function ReportsPage() {
  const { t, money, date } = useI18n();
  const toast = useToast();
  const [preset, setPreset] = useState('30');
  const [from, setFrom] = useState(() => iso(new Date(Date.now() - 29 * 86400000)));
  const [to, setTo] = useState(() => iso(new Date()));
  const [group, setGroup] = useState<'day' | 'week' | 'month'>('day');
  const [sales, setSales] = useState<Sale[] | null>(null);
  const [tax, setTax] = useState<TaxRes | null>(null);
  const pick = (k: string) => { setPreset(k); const d = PRESETS.find((p) => p.k === k)!.days; setFrom(iso(new Date(Date.now() - (d - 1) * 86400000))); setTo(iso(new Date())); };
  const load = useCallback(() => {
    setSales(null); setTax(null);
    get<Sale[]>('/admin/reports/sales', { from, to, group }).then(setSales).catch((e) => { toast.error(errorText(e)); setSales([]); });
    get<TaxRes>('/admin/reports/taxes', { from, to }).then(setTax).catch(() => setTax({ period: [], alerts: [] }));
  }, [from, to, group, toast]);
  useEffect(() => { load(); }, [load]);
  const totals = useMemo(() => { const s = sales || []; const cents = s.reduce((a, x) => a + x.cents, 0); const orders = s.reduce((a, x) => a + x.orders, 0); return { cents, orders, avg: orders ? Math.round(cents / orders) : 0 }; }, [sales]);
  const max = Math.max(1, ...(sales || []).map((s) => s.cents));
  const dl = async (path: string, name: string, q: Record<string, string>) => { try { await download(path, name, q); } catch (e) { toast.error(errorText(e)); } };
  return (
    <div className="stack">
      <PageHead title={t('adm.reports.title')} sub={t('adm.reports.sub')} />
      <div className="row-wrap">
        <div className="chips">{PRESETS.map((p) => <button key={p.k} className={`chip ${preset === p.k ? 'active' : ''}`} onClick={() => pick(p.k)}>{t(`adm.reports.p.${p.k}`)}</button>)}</div>
        <input className="input" type="date" style={{ width: 'auto' }} value={from} max={to} onChange={(e) => { setFrom(e.target.value); setPreset(''); }} aria-label={t('adm.reports.from')} />
        <input className="input" type="date" style={{ width: 'auto' }} value={to} min={from} onChange={(e) => { setTo(e.target.value); setPreset(''); }} aria-label={t('adm.reports.to')} />
        <select className="select" style={{ width: 'auto' }} value={group} onChange={(e) => setGroup(e.target.value as 'day' | 'week' | 'month')}>{['day', 'week', 'month'].map((g) => <option key={g} value={g}>{t(`adm.reports.g.${g}`)}</option>)}</select>
      </div>
      <div className="adm-stats">
        <Stat icon="dollar" label={t('adm.reports.revenue')} value={money(totals.cents)} />
        <Stat icon="bag" label={t('adm.n.orders')} value={totals.orders} />
        <Stat icon="chart" label={t('adm.reports.avg')} value={money(totals.avg)} />
      </div>
      <div className="card" style={{ padding: 16 }}>
        <div className="spread"><h3 className="card-title" style={{ margin: 0 }}>{t('adm.reports.salesChart')}</h3><button className="btn btn-sm btn-soft" onClick={() => void dl('/admin/reports/sales', 'ventes.csv', { from, to, group, format: 'csv' })}><Icon name="download" size={15} />CSV</button></div>
        {!sales ? <div className="skeleton" style={{ height: 140, marginTop: 12 }} /> : sales.length === 0 ? <p className="muted small">{t('adm.reports.none')}</p> : (
          <div className="adm-bars" style={{ marginTop: 14, height: 150 }} role="img" aria-label={t('adm.reports.salesChart')}>
            {sales.map((s) => <i key={s.day} title={`${date(s.day)} — ${money(s.cents)} (${s.orders})`} style={{ height: `${Math.max(3, (s.cents / max) * 100)}%` }} />)}
          </div>
        )}
      </div>
      <div className="card" style={{ padding: 16 }}>
        <div className="spread" style={{ flexWrap: 'wrap', gap: 8 }}><h3 className="card-title" style={{ margin: 0 }}>{t('adm.reports.taxes')}</h3>
          <span className="row-wrap"><button className="btn btn-sm btn-soft" onClick={() => void dl('/admin/reports/taxes', 'taxes.csv', { from, to, format: 'csv' })}><Icon name="download" size={15} />{t('adm.reports.taxCsv')}</button><button className="btn btn-sm btn-soft" onClick={() => void dl('/admin/reports/accounting.csv', 'comptabilite.csv', { from, to })}><Icon name="download" size={15} />{t('adm.reports.accounting')}</button></span></div>
        <p className="muted small">{t('adm.reports.taxesHint')}</p>
        {tax && tax.alerts.length > 0 && <div className="alert alert-warn" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>{tax.alerts.map((a) => <span key={a.state}><b>{a.state}</b> — {a.message || t('adm.reports.nexus')}</span>)}</div>}
        <DataTable<Tax & { id: string }> rows={tax ? tax.period.map((r) => ({ ...r, id: r.state })) : null} empty={t('adm.reports.none')} cols={[
          { key: 'state', label: t('address.state'), render: (r) => <b>{r.state}</b> },
          { key: 'orders', label: t('adm.n.orders'), render: (r) => r.orders },
          { key: 'sales', label: t('adm.reports.salesCol'), align: 'right', render: (r) => money(r.salesCents) },
          { key: 'tax', label: t('adm.reports.taxCol'), align: 'right', render: (r) => <b>{money(r.taxCents)}</b> },
        ]} />
      </div>
    </div>
  );
}
