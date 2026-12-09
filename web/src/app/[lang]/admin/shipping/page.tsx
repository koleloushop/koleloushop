'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { del, get, post, put } from '@/lib/api';
import { errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/lib/toast';
import { useSession } from '@/lib/session';
import { pick, toCents } from '@/lib/admin';
import { Icon } from '@/components/Icon';
import { ConfirmModal } from '@/components/Modal';
import { Crud, type CrudConfig } from '@/components/admin/Crud';
import { FormModal } from '@/components/admin/FormModal';
import { PageHead, Tabs } from '@/components/admin/ui';
import { ActiveBadge } from '@/components/admin/cells';
import type { FieldSpec, Values } from '@/components/admin/form';

interface Rate { id: string; name: Record<string, string>; type: string; priceCents: number; perKgCents: number; minWeightGrams: number | null; maxWeightGrams: number | null; minSubtotalCents: number | null; maxSubtotalCents: number | null; freeOverCents: number | null; minDays: number; maxDays: number; zipPrefixes: string[]; allowsFlammable: boolean; allowsLithium: boolean; isActive: boolean; position: number }
interface Zone { id: string; name: string; countries: string[]; states: string[]; position: number; isActive: boolean; rates: Rate[] }
interface Tax { id: string; state: string; rateBps: number; taxShipping: boolean; isActive: boolean; thresholdCents: number | null }
interface UsState { code: string; name: string }
type Tab = 'zones' | 'carriers' | 'taxes';
const RATE_TYPES = ['FLAT', 'WEIGHT', 'SUBTOTAL', 'PICKUP', 'LOCAL'];

export default function ShippingPage() {
  const { t } = useI18n();
  const [tab, setTab] = useState<Tab>('zones');
  return (
    <div className="stack">
      <PageHead title={t('adm.shipping.title')} sub={t('adm.shipping.sub')} />
      <Tabs value={tab} onChange={setTab} items={[{ key: 'zones', label: t('adm.shipping.zones') }, { key: 'carriers', label: t('adm.shipping.carriers') }, { key: 'taxes', label: t('adm.shipping.taxes') }]} />
      {tab === 'zones' && <Zones />}
      {tab === 'carriers' && <Carriers />}
      {tab === 'taxes' && <Taxes />}
    </div>
  );
}

function Carriers() {
  const { t } = useI18n();
  const cfg: CrudConfig = useMemo(() => ({
    title: '', sub: t('adm.shipping.carriersSub'), embedded: true, path: '/admin/shipping/carriers', perm: 'shipping.manage', update: 'PATCH', paged: false,
    cols: [
      { key: 'name', label: t('adm.name'), render: (r) => <b>{String(r.name)}</b> },
      { key: 'code', label: t('adm.code'), hideMobile: true },
      { key: 'active', label: t('adm.status'), render: (r) => <ActiveBadge on={r.isActive} yes={t('adm.active')} no={t('adm.inactive')} /> },
    ],
    fields: [
      { key: 'name', label: t('adm.name'), required: true, placeholder: 'USPS' },
      { key: 'code', label: t('adm.code'), required: true, placeholder: 'usps', lockOnEdit: true },
      { key: 'trackingUrl', help: 'trackingUrl', label: t('adm.shipping.trackingUrl'), type: 'url', span2: true, hint: t('adm.shipping.trackingUrlHint'), placeholder: 'https://tools.usps.com/go/TrackConfirmAction?tLabels={number}' },
      { key: 'numberPattern', label: t('adm.shipping.pattern'), hint: t('adm.shipping.patternHint'), span2: true },
      { key: 'logoUrl', label: t('adm.image'), type: 'image' },
      { key: 'position', label: t('adm.position'), type: 'number' },
      { key: 'isActive', label: t('adm.active'), type: 'switch' },
    ],
    defaults: { isActive: true },
  }), [t]);
  return <Crud cfg={cfg} />;
}

function Zones() {
  const { t, locale, money } = useI18n();
  const { can } = useSession();
  const toast = useToast();
  const canWrite = can('shipping.manage');
  const [zones, setZones] = useState<Zone[] | null>(null);
  const [states, setStates] = useState<UsState[]>([]);
  const [zone, setZone] = useState<{ row: Zone | null } | null>(null);
  const [rate, setRate] = useState<{ zone: Zone; row: Rate | null } | null>(null);
  const [drop, setDrop] = useState<{ kind: 'zone' | 'rate'; id: string } | null>(null);
  const load = useCallback(() => { get<Zone[]>('/admin/shipping/zones').then(setZones).catch((e) => toast.error(errorText(e))); }, [toast]);
  useEffect(() => { load(); get<UsState[]>('/shipping/states').then(setStates).catch(() => undefined); }, [load]);
  const remove = async () => { if (!drop) return; try { await del(drop.kind === 'zone' ? `/admin/shipping/zones/${drop.id}` : `/admin/shipping/rates/${drop.id}`); setDrop(null); load(); } catch (e) { toast.error(errorText(e)); setDrop(null); } };

  const zoneFields: FieldSpec[] = [
    { key: 'name', label: t('adm.name'), required: true },
    { key: 'states', help: 'zoneStates', label: t('adm.shipping.statesOnly'), type: 'tags', hint: t('adm.shipping.statesHint'), placeholder: 'AK, HI…' },
    { key: 'position', label: t('adm.position'), type: 'number', hint: t('adm.shipping.zoneOrderHint') },
    { key: 'isActive', label: t('adm.active'), type: 'switch' },
  ];
  const rateFields: FieldSpec[] = [
    { key: 'name', label: t('adm.name'), type: 'i18n', required: true },
    { key: 'type', help: 'rateType', label: t('adm.type'), type: 'select', options: RATE_TYPES.map((x) => ({ value: x, label: t(`adm.shipping.rateType.${x}`) })) },
    { key: 'priceCents', label: t('adm.shipping.price'), type: 'money' },
    { key: 'perKgCents', label: t('adm.shipping.perKg'), type: 'money', when: (v) => v.type === 'WEIGHT' },
    { key: 'freeOverCents', help: 'rateFree', label: t('adm.shipping.freeOver'), type: 'money', hint: t('adm.shipping.freeOverHint') },
    { key: 'minSubtotalCents', label: t('adm.shipping.minCart'), type: 'money', when: (v) => v.type === 'SUBTOTAL' },
    { key: 'maxSubtotalCents', label: t('adm.shipping.maxCart'), type: 'money', when: (v) => v.type === 'SUBTOTAL' },
    { key: 'minWeightGrams', label: t('adm.shipping.minWeight'), type: 'number', min: 0 },
    { key: 'maxWeightGrams', label: t('adm.shipping.maxWeight'), type: 'number', min: 0 },
    { key: 'minDays', label: t('adm.shipping.minDays'), type: 'number', min: 0 },
    { key: 'maxDays', label: t('adm.shipping.maxDays'), type: 'number', min: 0 },
    { key: 'zipPrefixes', help: 'zipPrefixes', label: t('adm.shipping.zip'), type: 'tags', hint: t('adm.shipping.zipHint'), when: (v) => v.type === 'LOCAL' || v.type === 'PICKUP' },
    { key: 'allowsFlammable', help: 'hazmat', label: t('adm.shipping.flammable'), type: 'switch' },
    { key: 'allowsLithium', help: 'hazmat', label: t('adm.shipping.lithium'), type: 'switch' },
    { key: 'position', label: t('adm.position'), type: 'number' },
    { key: 'isActive', label: t('adm.active'), type: 'switch' },
  ];
  const nul = (x: unknown) => (x === '' || x === null || x === undefined ? null : Number(x));

  return (
    <div className="stack">
      <div className="spread"><span className="muted small">{t('adm.shipping.zonesSub')}</span>{canWrite && <button className="btn btn-sm" onClick={() => setZone({ row: null })}><Icon name="plus" size={16} />{t('adm.shipping.addZone')}</button>}</div>
      {!zones ? [0, 1].map((i) => <div key={i} className="skeleton" style={{ height: 150, borderRadius: 18 }} />) : zones.map((z) => (
        <div key={z.id} className="card" style={{ padding: 16, display: 'grid', gap: 12, opacity: z.isActive ? 1 : .6 }}>
          <div className="spread" style={{ flexWrap: 'wrap' }}>
            <div><h3 style={{ margin: 0 }}>{z.name}</h3><p className="muted small" style={{ margin: 0 }}>{z.states.length ? t('adm.shipping.statesCount', { n: z.states.length }) + ' : ' + z.states.join(', ') : t('adm.shipping.allStates')}</p></div>
            {canWrite && <div className="row-wrap">
              <button className="btn btn-sm btn-soft" onClick={() => setRate({ zone: z, row: null })}><Icon name="plus" size={15} />{t('adm.shipping.addRate')}</button>
              <button className="btn btn-icon btn-sm btn-soft" onClick={() => setZone({ row: z })} aria-label={t('common.edit')}><Icon name="pencil" size={15} /></button>
              <button className="btn btn-icon btn-sm btn-danger-soft" onClick={() => setDrop({ kind: 'zone', id: z.id })} aria-label={t('common.delete')}><Icon name="trash" size={15} /></button>
            </div>}
          </div>
          <div className="stack" style={{ gap: 8 }}>
            {z.rates.length === 0 && <p className="muted small">{t('adm.shipping.noRate')}</p>}
            {z.rates.map((r) => (
              <div key={r.id} className="spread" style={{ padding: '10px 14px', borderRadius: 14, background: 'var(--surface)', opacity: r.isActive ? 1 : .55, gap: 10, flexWrap: 'wrap' }}>
                <div style={{ minWidth: 0 }}>
                  <b>{pick(r.name, locale)}</b> <span className="badge">{t(`adm.shipping.rateType.${r.type}`)}</span>
                  <div className="muted small">{r.type === 'WEIGHT' ? `${money(r.priceCents)} + ${money(r.perKgCents)}/kg` : r.type === 'PICKUP' || r.type === 'LOCAL' ? money(r.priceCents) : money(r.priceCents)}{r.freeOverCents ? ` · ${t('adm.shipping.freeOverShort', { amount: money(r.freeOverCents) })}` : ''} · {r.minDays}–{r.maxDays} {t('adm.shipping.days')}</div>
                </div>
                {canWrite && <div className="row">
                  <button className="btn btn-icon btn-sm btn-ghost" onClick={() => setRate({ zone: z, row: r })} aria-label={t('common.edit')}><Icon name="pencil" size={15} /></button>
                  <button className="btn btn-icon btn-sm btn-ghost" onClick={() => setDrop({ kind: 'rate', id: r.id })} aria-label={t('common.delete')}><Icon name="trash" size={15} /></button>
                </div>}
              </div>
            ))}
          </div>
        </div>
      ))}

      <FormModal open={!!zone} onClose={() => setZone(null)} title={zone?.row ? t('common.edit') : t('adm.shipping.addZone')} fields={zoneFields} row={zone?.row as unknown as Values | null} defaults={{ isActive: true }}
        extra={states.length ? <p className="muted small">{t('adm.shipping.statesList', { list: states.map((s) => s.code).join(' ') })}</p> : null}
        onSubmit={async (b) => { const body = { name: b.name, countries: zone?.row?.countries?.length ? zone.row.countries : ['US'], states: ((b.states as string[]) || []).map((s) => s.toUpperCase()), position: b.position ?? 0, isActive: b.isActive }; if (zone?.row) await put(`/admin/shipping/zones/${zone.row.id}`, body); else await post('/admin/shipping/zones', body); load(); }} />
      <FormModal open={!!rate} wide onClose={() => setRate(null)} title={rate?.row ? t('common.edit') : t('adm.shipping.addRate')} fields={rateFields}
        row={rate?.row ? ({ ...rate.row, priceCents: rate.row.priceCents, perKgCents: rate.row.perKgCents } as unknown as Values) : null}
        defaults={{ type: 'FLAT', isActive: true, minDays: 3, maxDays: 7, priceCents: '0.00', perKgCents: '0.00' }}
        onSubmit={async (b) => {
          const body = { ...b, minWeightGrams: nul(b.minWeightGrams), maxWeightGrams: nul(b.maxWeightGrams), minSubtotalCents: b.minSubtotalCents ? b.minSubtotalCents : null, maxSubtotalCents: b.maxSubtotalCents ? b.maxSubtotalCents : null, freeOverCents: b.freeOverCents ? b.freeOverCents : null, zipPrefixes: b.zipPrefixes || [] };
          if (rate?.row) await put(`/admin/shipping/rates/${rate.row.id}`, body); else await post(`/admin/shipping/zones/${rate!.zone.id}/rates`, body);
          load();
        }} />
      <ConfirmModal open={!!drop} onClose={() => setDrop(null)} onConfirm={remove} danger title={t('adm.deleteTitle')} text={t('adm.deleteText')} confirmLabel={t('common.delete')} />
    </div>
  );
}

function Taxes() {
  const { t } = useI18n();
  const { can } = useSession();
  const toast = useToast();
  const canWrite = can('shipping.manage');
  const [rows, setRows] = useState<Tax[] | null>(null);
  const [names, setNames] = useState<Record<string, string>>({});
  const [edit, setEdit] = useState<Tax | null>(null);
  const [q, setQ] = useState('');
  const load = useCallback(() => { get<Tax[]>('/admin/shipping/taxes').then(setRows).catch((e) => toast.error(errorText(e))); }, [toast]);
  useEffect(() => { load(); get<UsState[]>('/shipping/states').then((s) => setNames(Object.fromEntries(s.map((x) => [x.code, x.name])))).catch(() => undefined); }, [load]);
  const fields: FieldSpec[] = [
    { key: 'ratePct', label: t('adm.taxes.rate'), type: 'number', step: 0.001, min: 0, hint: t('adm.taxes.rateHint') },
    { key: 'taxShipping', label: t('adm.taxes.onShipping'), type: 'switch' },
    { key: 'thresholdCents', label: t('adm.taxes.threshold'), type: 'money', hint: t('adm.taxes.thresholdHint') },
    { key: 'isActive', label: t('adm.active'), type: 'switch' },
  ];
  const list = (rows || []).filter((r) => !q || r.state.toLowerCase().includes(q.toLowerCase()) || (names[r.state] || '').toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="stack">
      <p className="muted small" style={{ margin: 0 }}>{t('adm.taxes.sub')}</p>
      <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('adm.search')} />
      {!rows ? <div className="skeleton" style={{ height: 200, borderRadius: 18 }} /> : (
        <div className="adm-gallery" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))' }}>
          {list.map((r) => (
            <button key={r.state} className="card" style={{ padding: 12, textAlign: 'left', opacity: r.isActive ? 1 : .5 }} disabled={!canWrite} onClick={() => setEdit(r)}>
              <div className="spread"><b>{r.state}</b><span className="badge badge-primary">{(r.rateBps / 100).toFixed(2)}%</span></div>
              <div className="muted small">{names[r.state] || ''}</div>
            </button>
          ))}
        </div>
      )}
      <FormModal open={!!edit} onClose={() => setEdit(null)} title={edit ? `${edit.state} — ${names[edit.state] || ''}` : ''} fields={fields}
        row={edit ? ({ ratePct: edit.rateBps / 100, taxShipping: edit.taxShipping, isActive: edit.isActive, thresholdCents: edit.thresholdCents } as unknown as Values) : null}
        onSubmit={async (b, raw) => { await put(`/admin/shipping/taxes/${edit!.state}`, { rateBps: Math.round(Number(raw.ratePct || 0) * 100), taxShipping: b.taxShipping, isActive: b.isActive, thresholdCents: raw.thresholdCents ? toCents(raw.thresholdCents as string) : null }); load(); }} />
    </div>
  );
}

