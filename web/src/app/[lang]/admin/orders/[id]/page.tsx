'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { api, get, post, patch, del, download, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { useToast } from '@/lib/toast';
import { fromCents, toCents } from '@/lib/admin';
import { fileUrl } from '@/lib/format';
import { Icon } from '@/components/Icon';
import { PaymentRow } from '@/components/PaymentRow';
import { Modal, ConfirmModal } from '@/components/Modal';
import { AddressView } from '@/components/AddressForm';
import { PageHead, StatusBadge } from '@/components/admin/ui';
import type { Address } from '@/lib/types';

interface Item { id: string; name: string; sku: string; options: Record<string, string>; imageUrl: string | null; quantity: number; unitPriceCents: number; discountCents: number; isGift: boolean; flags: { fragile?: boolean; flammable?: boolean; lithiumBattery?: boolean } }
interface Ship { id: string; carrierId: string | null; trackingNumber: string; trackingUrl: string | null; status: string; shippedAt: string | null; estimatedAt: string | null; deliveredAt: string | null; carrier?: { name: string } | null; history?: unknown[] }
interface Ord {
  id: string; number: string; userId: string | null; email: string; status: string; currency: string; locale: string;
  subtotalCents: number; discountCents: number; shippingCents: number; taxCents: number; giftCardCents: number; totalCents: number; refundedCents: number; marginCents?: number;
  shippingAddress: Address; billingAddress: Address; shippingMethod: { name: string } | null; couponCode: string | null; customerNote: string | null;
  promisedShipAt: string | null; delayNotifiedAt: string | null; delayResponse: string | null; paidAt: string | null; createdAt: string; toShip?: boolean;
  items: Item[]; shipments: (Ship & { items?: { orderItemId: string; quantity: number }[] })[]; events: { id: string; type: string; message: string; isPublic: boolean; createdAt: string }[];
  refunds: { id: string; amountCents: number; reason: string; createdAt: string }[]; returns: { id: string; status: string; reason: string }[]; previousOrders?: number;
  simulated?: boolean; payments?: { id: string; provider: string; method: string | null; status: string; amountCents: number; updatedAt: string }[];
}
interface Carrier { id: string; name: string; code: string; isActive: boolean }

export default function AdminOrder() {
  const { id } = useParams<{ id: string }>();
  const { t, href, money, date, dateTime } = useI18n();
  const tr = (k: string, fb: string) => { const v = t(k); return v === k ? fb : v; };
  const { can } = useSession();
  const toast = useToast();
  const [o, setO] = useState<Ord | null>(null);
  const [carriers, setCarriers] = useState<Carrier[]>([]);
  const [modal, setModal] = useState<'ship' | 'refund' | 'delay' | 'cancel' | 'note' | 'event' | null>(null);
  const [target, setTarget] = useState<Ship | null>(null);
  const [busy, setBusy] = useState('');

  const load = useCallback(() => get<Ord>(`/admin/orders/${id}`).then(setO).catch((e) => toast.error(errorText(e))), [id, toast]);
  useEffect(() => { void load(); void get<Carrier[]>('/admin/shipping/carriers').then((c) => setCarriers(c.filter((x) => x.isActive))).catch(() => undefined); }, [load]);
  if (!o) return <div className="skeleton" style={{ height: 300 }} />;

  const run = async (key: string, fn: () => Promise<unknown>, done?: string) => { setBusy(key); try { await fn(); await load(); if (done) toast.ok(done); } catch (e) { toast.error(errorText(e)); } finally { setBusy(''); } };
  const shippedQty = (itemId: string) => o.shipments.flatMap((s) => s.items || []).filter((i) => i.orderItemId === itemId).reduce((n, i) => n + i.quantity, 0);
  const remaining = o.items.filter((i) => !i.isGift || true).map((i) => ({ ...i, left: i.quantity - shippedQty(i.id) })).filter((i) => i.left > 0);
  const canShip = can('orders.ship') && ['PAID', 'PREPARING', 'PARTIALLY_SHIPPED'].includes(o.status);
  const pdf = (kind: 'packing-slip' | 'invoice') => run(kind, () => download(`/admin/orders/${o.id}/${kind}`, `${o.number}-${kind}.pdf`));

  return (
    <div className="stack">
      <PageHead back={<Link href={href('/admin/orders')} className="link-btn row small"><Icon name="back" size={16} />{t('adm.n.orders')}</Link>}
        title={<span className="row-wrap">{o.number} <StatusBadge status={o.status} /></span>}
        sub={`${dateTime(o.paidAt || o.createdAt)} · ${o.email}${o.previousOrders ? ` · ${t('adm.orders.previous', { n: o.previousOrders })}` : ''}`}
        actions={<>
          {canShip && o.status === 'PAID' && can('orders.update') && <button className="btn btn-soft btn-sm" onClick={() => run('prep', () => post(`/admin/orders/${o.id}/preparing`), t('common.saved'))}><Icon name="box" size={15} />{t('adm.orders.prepare')}</button>}
          {canShip && <button className="btn btn-sm" onClick={() => { setTarget(null); setModal('ship'); }}><Icon name="truck" size={16} />{t('adm.orders.ship')}</button>}
          <button className="btn btn-ghost btn-sm" onClick={() => pdf('packing-slip')}><Icon name="download" size={15} />{t('adm.orders.slip')}</button>
          <button className="btn btn-ghost btn-sm" onClick={() => pdf('invoice')}><Icon name="download" size={15} />{t('order.invoice')}</button>
        </>} />

      {o.simulated && <div className="alert alert-danger sim-alert"><Icon name="alert" size={18} /><span><b>{t('pay.sim.adminTitle')}</b> {t('pay.sim.adminText')}</span></div>}
      {o.toShip && <div className="alert alert-warn"><Icon name="truck" size={18} /><span>{t('adm.orders.toShipHint', { date: date(o.promisedShipAt) })}</span></div>}
      {o.delayNotifiedAt && <div className="alert"><Icon name="clock" size={18} /><span>{t('adm.orders.delayInfo', { date: date(o.promisedShipAt), answer: o.delayResponse ? t(`adm.orders.delay.${o.delayResponse}`) : t('adm.orders.delay.none') })}</span></div>}
      {o.customerNote && <div className="alert alert-warn"><Icon name="chat" size={18} /><span><b>{t('adm.orders.customerNote')}</b> {o.customerNote}</span></div>}

      <div className="adm-panel">
        <div className="stack">
          <div className="card">
            <div className="card-title"><Icon name="bag" size={18} />{t('acc.order.items')}</div>
            {o.items.map((i) => (
              <div key={i.id} className="row" style={{ padding: '10px 0', borderTop: '1px solid var(--border)', alignItems: 'flex-start' }}>
                <span className="thumb">{i.imageUrl ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={fileUrl(i.imageUrl) || ''} alt="" loading="lazy" /> : <Icon name="box" size={22} />}</span>
                <div className="grow" style={{ minWidth: 0 }}>
                  <b style={{ display: 'block' }}>{i.name}</b>
                  <span className="muted xs">{i.sku}{Object.keys(i.options || {}).length ? ` · ${Object.values(i.options).join(' / ')}` : ''}</span>
                  <div className="row-wrap" style={{ gap: 4, marginTop: 4 }}>
                    {i.isGift && <span className="badge badge-gold">{t('cart.gift')}</span>}
                    {i.flags?.fragile && <span className="badge badge-warn">{t('adm.flag.fragile')}</span>}
                    {i.flags?.flammable && <span className="badge badge-danger">{t('adm.flag.flammable')}</span>}
                    {i.flags?.lithiumBattery && <span className="badge badge-danger">{t('adm.flag.lithium')}</span>}
                    {shippedQty(i.id) > 0 && <span className="badge badge-ok">{t('adm.orders.shippedQty', { n: shippedQty(i.id), total: i.quantity })}</span>}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}><div className="muted xs">{i.quantity} × {money(i.unitPriceCents)}</div><b>{money(i.unitPriceCents * i.quantity - i.discountCents)}</b></div>
              </div>
            ))}
            <div style={{ marginTop: 10 }}>
              <div className="kv"><span className="muted">{t('cart.subtotal')}</span><span>{money(o.subtotalCents)}</span></div>
              {o.discountCents > 0 && <div className="kv"><span className="muted">{t('cart.discount')}{o.couponCode ? ` (${o.couponCode})` : ''}</span><span>−{money(o.discountCents)}</span></div>}
              <div className="kv"><span className="muted">{t('cart.shipping')}{o.shippingMethod ? ` (${o.shippingMethod.name})` : ''}</span><span>{money(o.shippingCents)}</span></div>
              <div className="kv"><span className="muted">{t('cart.tax')}</span><span>{money(o.taxCents)}</span></div>
              {o.giftCardCents > 0 && <div className="kv"><span className="muted">{t('cart.giftCard')}</span><span>−{money(o.giftCardCents)}</span></div>}
              {o.refundedCents > 0 && <div className="kv"><span className="muted">{t('acc.order.refunded')}</span><span>−{money(o.refundedCents)}</span></div>}
              <div className="kv total"><span>{t('cart.total')}</span><span>{money(o.totalCents)}</span></div>
              {o.marginCents !== undefined && o.marginCents !== null && <div className="kv small muted"><span>{t('adm.orders.margin')}</span><span>{money(o.marginCents)}</span></div>}
            </div>
            {can('orders.refund') && o.paidAt && o.status !== 'CANCELLED' && <button className="btn btn-ghost btn-sm" style={{ marginTop: 12 }} onClick={() => setModal('refund')}><Icon name="dollar" size={15} />{t('adm.orders.refund')}</button>}
          </div>

          <div className="card">
            <div className="spread" style={{ marginBottom: 8 }}><div className="card-title" style={{ margin: 0 }}><Icon name="truck" size={18} />{t('adm.orders.shipments')}</div>{canShip && remaining.length > 0 && <button className="btn btn-soft btn-sm" onClick={() => { setTarget(null); setModal('ship'); }}><Icon name="plus" size={15} />{t('adm.orders.addShipment')}</button>}</div>
            {o.shipments.length === 0 ? <p className="muted small">{t('adm.orders.noShipment')}</p> : o.shipments.map((s) => (
              <div key={s.id} className="card-flat col" style={{ marginTop: 10 }}>
                <div className="spread"><b>{s.carrier?.name || '—'}</b><span className={`badge ${s.status === 'delivered' ? 'badge-ok' : 'badge-info'}`}>{tr(`adm.ship.${s.status}`, s.status)}</span></div>
                <div className="small">{t('track.number')} : <b>{s.trackingNumber}</b></div>
                <div className="muted xs">{s.shippedAt && t('track.shippedOn', { date: date(s.shippedAt) })}{s.estimatedAt ? ` · ${t('track.estimated', { date: date(s.estimatedAt) })}` : ''}</div>
                {can('orders.ship') && <div className="row-wrap">
                  <button className="btn btn-soft btn-sm" onClick={() => { setTarget(s); setModal('ship'); }}><Icon name="pencil" size={14} />{t('adm.orders.editTracking')}</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => { setTarget(s); setModal('event'); }}><Icon name="plus" size={14} />{t('adm.orders.addEvent')}</button>
                  {s.trackingUrl && <a className="btn btn-ghost btn-sm" href={s.trackingUrl.replace('{number}', s.trackingNumber)} target="_blank" rel="noopener noreferrer"><Icon name="external" size={14} /></a>}
                  <button className="btn btn-icon btn-sm btn-danger-soft" aria-label={t('common.delete')} onClick={() => run('delship', () => del(`/admin/shipments/${s.id}`))}><Icon name="trash" size={14} /></button>
                </div>}
              </div>
            ))}
            {can('orders.ship') && o.shipments.length > 0 && o.status !== 'DELIVERED' && <button className="btn btn-ok btn-sm" style={{ marginTop: 12 }} onClick={() => run('deliv', () => post(`/admin/orders/${o.id}/delivered`), t('common.saved'))}><Icon name="check" size={15} />{t('adm.orders.markDelivered')}</button>}
          </div>

          {o.returns.length > 0 && <div className="card"><div className="card-title"><Icon name="return" size={18} />{t('account.returns')}</div>{o.returns.map((r) => <Link key={r.id} href={href(`/admin/returns?id=${r.id}`)} className="kv small" style={{ color: 'inherit' }}><span>{t(`ret.reason.${r.reason}`)}</span><StatusBadge status={r.status} /></Link>)}</div>}

          <div className="card">
            <div className="spread" style={{ marginBottom: 8 }}><div className="card-title" style={{ margin: 0 }}><Icon name="clock" size={18} />{t('acc.order.history')}</div>{can('orders.update') && <button className="btn btn-soft btn-sm" onClick={() => setModal('note')}><Icon name="plus" size={14} />{t('adm.orders.addNote')}</button>}</div>
            <div className="steps">{o.events.slice().reverse().map((e) => <div key={e.id} className="step done"><span className="dot"><Icon name={e.type === 'note' ? 'pencil' : 'check'} size={13} stroke={2.4} /></span><div><div className="small"><b>{t(`acc.order.ev.${e.type}`) === `acc.order.ev.${e.type}` ? e.type : t(`acc.order.ev.${e.type}`)}</b>{e.message ? ` — ${e.message}` : ''}{e.type === 'note' && !e.isPublic && <span className="badge" style={{ marginLeft: 6 }}>{t('adm.orders.private')}</span>}</div><div className="muted xs">{dateTime(e.createdAt)}</div></div></div>)}</div>
          </div>
        </div>

        <div className="stack">
          <div className="card"><div className="card-title"><Icon name="user" size={18} />{t('adm.orders.customer')}</div>{o.userId ? <Link href={href(`/admin/customers/${o.userId}`)}><b>{o.shippingAddress.firstName} {o.shippingAddress.lastName}</b></Link> : <b>{o.shippingAddress.firstName} {o.shippingAddress.lastName} <span className="badge">{t('adm.orders.guest')}</span></b>}<div className="muted small">{o.email}</div><div className="muted small">{o.shippingAddress.phone}</div></div>
          {!!o.payments?.length && <div className="card"><div className="card-title"><Icon name="dollar" size={18} />{t('pay.tx.title')}</div>
            {o.payments.map((p) => <PaymentRow key={p.id} p={{ ...p, at: p.updatedAt, simulated: p.provider === 'fake' }} />)}
          </div>}
          <div className="card"><div className="card-title"><Icon name="pin" size={18} />{t('acc.order.shipTo')}</div><AddressView a={o.shippingAddress} />{o.shippingAddress.instructions && <div className="alert" style={{ marginTop: 8 }}><Icon name="info" size={16} /><span>{o.shippingAddress.instructions}</span></div>}</div>
          <div className="card"><div className="card-title"><Icon name="dollar" size={18} />{t('acc.order.billTo')}</div><AddressView a={o.billingAddress} /></div>
          {can('orders.update') && !['CANCELLED', 'REFUNDED', 'DELIVERED'].includes(o.status) && <div className="card col">
            <button className="btn btn-ghost btn-sm" onClick={() => setModal('delay')}><Icon name="clock" size={15} />{t('adm.orders.delay')}</button>
            <button className="btn btn-danger-soft btn-sm" onClick={() => setModal('cancel')}><Icon name="x" size={15} />{t('acc.order.cancel')}</button>
          </div>}
        </div>
      </div>

      {modal === 'ship' && <ShipModal o={o} carriers={carriers} remaining={remaining} shipment={target} onClose={() => setModal(null)} onDone={() => { setModal(null); void load(); }} />}
      {modal === 'refund' && <RefundModal o={o} onClose={() => setModal(null)} onDone={() => { setModal(null); void load(); }} />}
      {modal === 'delay' && <DelayModal o={o} onClose={() => setModal(null)} onDone={() => { setModal(null); void load(); }} />}
      {modal === 'note' && <NoteModal o={o} onClose={() => setModal(null)} onDone={() => { setModal(null); void load(); }} />}
      {modal === 'event' && target && <EventModal s={target} onClose={() => setModal(null)} onDone={() => { setModal(null); void load(); }} />}
      <ConfirmModal open={modal === 'cancel'} onClose={() => setModal(null)} danger busy={busy === 'cancel'} title={t('acc.order.cancelTitle')} text={t('adm.orders.cancelText')} confirmLabel={t('acc.order.cancelYes')} onConfirm={() => run('cancel', async () => { await post(`/admin/orders/${o.id}/cancel`, {}); setModal(null); }, t('acc.order.cancelled'))} />
    </div>
  );
}

function ShipModal({ o, carriers, remaining, shipment, onClose, onDone }: { o: Ord; carriers: Carrier[]; remaining: (Item & { left: number })[]; shipment: Ship | null; onClose: () => void; onDone: () => void }) {
  const { t } = useI18n();
  const toast = useToast();
  const [number, setNumber] = useState(shipment?.trackingNumber || '');
  const [carrierId, setCarrierId] = useState(shipment?.carrierId || carriers[0]?.id || '');
  const [qty, setQty] = useState<Record<string, number>>(() => Object.fromEntries(remaining.map((i) => [i.id, i.left])));
  const [eta, setEta] = useState(shipment?.estimatedAt?.slice(0, 10) || '');
  const [cost, setCost] = useState('');
  const [notify, setNotify] = useState(true);
  const [busy, setBusy] = useState(false);

  // Détection automatique du transporteur à partir du format du numéro de suivi.
  useEffect(() => {
    if (number.trim().length < 8) return;
    const timer = setTimeout(() => { void get<{ carrier?: { id: string } | null; id?: string }>('/admin/shipping/detect', { number: number.trim() }).then((r) => { const c = r?.carrier?.id || r?.id; if (c) setCarrierId(c); }).catch(() => undefined); }, 400);
    return () => clearTimeout(timer);
  }, [number]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const base = { carrierId: carrierId || undefined, trackingNumber: number.trim(), estimatedAt: eta ? new Date(`${eta}T12:00:00`).toISOString() : undefined, costCents: cost ? toCents(cost) : undefined, notify };
      if (shipment) await patch(`/admin/shipments/${shipment.id}`, base);
      else await post(`/admin/orders/${o.id}/shipments`, { ...base, items: remaining.filter((i) => (qty[i.id] || 0) > 0).map((i) => ({ orderItemId: i.id, quantity: qty[i.id] })) });
      toast.ok(t('adm.orders.shipped'));
      onDone();
    } catch (err) { toast.error(errorText(err)); } finally { setBusy(false); }
  };
  return (
    <Modal open onClose={onClose} title={shipment ? t('adm.orders.editTracking') : t('adm.orders.ship')}>
      <form className="stack" onSubmit={submit}>
        <div className="field"><label>{t('track.number')} *</label><input className="input" value={number} onChange={(e) => setNumber(e.target.value)} required autoFocus autoComplete="off" placeholder="9400 1118 9922 …" /><span className="hint xs muted">{t('adm.orders.detectHint')}</span></div>
        <div className="field"><label>{t('adm.orders.carrier')}</label><select className="select" value={carrierId} onChange={(e) => setCarrierId(e.target.value)}>{carriers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
        {!shipment && remaining.length > 1 && (
          <div className="col"><div className="label">{t('adm.orders.whichItems')}</div>
            {remaining.map((i) => <div key={i.id} className="row card-flat" style={{ padding: 10 }}><span className="grow small truncate">{i.name}</span><div className="qty"><button type="button" onClick={() => setQty({ ...qty, [i.id]: Math.max(0, (qty[i.id] || 0) - 1) })}><Icon name="minus" size={15} /></button><output>{qty[i.id] || 0}</output><button type="button" onClick={() => setQty({ ...qty, [i.id]: Math.min(i.left, (qty[i.id] || 0) + 1) })}><Icon name="plus" size={15} /></button></div></div>)}
          </div>
        )}
        <div className="form-grid cols-2">
          <div className="field"><label>{t('adm.orders.eta')}</label><input className="input" type="date" value={eta} onChange={(e) => setEta(e.target.value)} /></div>
          <div className="field"><label>{t('adm.orders.labelCost')}</label><div className="adm-money"><span>$</span><input className="input" type="number" step="0.01" min="0" value={cost} onChange={(e) => setCost(e.target.value)} /></div></div>
        </div>
        <label className="row"><span className="switch"><input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} /><span /></span><span className="small">{t('adm.orders.notify')}</span></label>
        <button className="btn btn-block" disabled={busy || number.trim().length < 4}>{busy ? <span className="spinner" /> : <><Icon name="truck" size={17} />{shipment ? t('common.save') : t('adm.orders.markShipped')}</>}</button>
      </form>
    </Modal>
  );
}

function RefundModal({ o, onClose, onDone }: { o: Ord; onClose: () => void; onDone: () => void }) {
  const { t, money } = useI18n();
  const toast = useToast();
  const max = o.totalCents + o.giftCardCents - o.refundedCents;
  const [amount, setAmount] = useState(fromCents(max));
  const [reason, setReason] = useState('');
  const [restock, setRestock] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await post(`/admin/orders/${o.id}/refunds`, { amountCents: toCents(amount), reason: reason || undefined, restock: Object.entries(restock).filter(([, n]) => n > 0).map(([orderItemId, quantity]) => ({ orderItemId, quantity })) });
      toast.ok(t('adm.orders.refunded')); onDone();
    } catch (err) { toast.error(errorText(err)); } finally { setBusy(false); }
  };
  return (
    <Modal open onClose={onClose} title={t('adm.orders.refund')}>
      <form className="stack" onSubmit={submit}>
        <div className="alert"><Icon name="info" size={16} /><span>{t('adm.orders.refundMax', { amount: money(max) })}</span></div>
        <div className="field"><label>{t('adm.amount')} *</label><div className="adm-money"><span>$</span><input className="input" type="number" step="0.01" min="0.01" max={max / 100} value={amount} onChange={(e) => setAmount(e.target.value)} required /></div></div>
        <div className="field"><label>{t('adm.reason')}</label><input className="input" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={200} /></div>
        <div className="col"><div className="label">{t('adm.orders.restock')}</div>
          {o.items.map((i) => <div key={i.id} className="row card-flat" style={{ padding: 10 }}><span className="grow small truncate">{i.name}</span><div className="qty"><button type="button" onClick={() => setRestock({ ...restock, [i.id]: Math.max(0, (restock[i.id] || 0) - 1) })}><Icon name="minus" size={15} /></button><output>{restock[i.id] || 0}</output><button type="button" onClick={() => setRestock({ ...restock, [i.id]: Math.min(i.quantity, (restock[i.id] || 0) + 1) })}><Icon name="plus" size={15} /></button></div></div>)}
        </div>
        <button className="btn btn-block" disabled={busy}>{busy ? <span className="spinner" /> : t('adm.orders.refund')}</button>
      </form>
    </Modal>
  );
}

function DelayModal({ o, onClose, onDone }: { o: Ord; onClose: () => void; onDone: () => void }) {
  const { t } = useI18n();
  const toast = useToast();
  const [date, setDate] = useState(o.promisedShipAt?.slice(0, 10) || '');
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); try { await post(`/admin/orders/${o.id}/delay`, { newDate: new Date(`${date}T12:00:00`).toISOString() }); toast.ok(t('adm.orders.delaySent')); onDone(); } catch (err) { toast.error(errorText(err)); } finally { setBusy(false); } };
  return <Modal open onClose={onClose} title={t('adm.orders.delay')}><form className="stack" onSubmit={submit}><p className="muted small">{t('adm.orders.delayText')}</p><div className="field"><label>{t('adm.orders.newDate')}</label><input className="input" type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></div><button className="btn btn-block" disabled={busy || !date}>{busy ? <span className="spinner" /> : t('adm.orders.delaySend')}</button></form></Modal>;
}

function NoteModal({ o, onClose, onDone }: { o: Ord; onClose: () => void; onDone: () => void }) {
  const { t } = useI18n();
  const toast = useToast();
  const [message, setMessage] = useState('');
  const [isPublic, setPublic] = useState(false);
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); try { await post(`/admin/orders/${o.id}/notes`, { message, isPublic }); onDone(); } catch (err) { toast.error(errorText(err)); } finally { setBusy(false); } };
  return <Modal open onClose={onClose} title={t('adm.orders.addNote')}><form className="stack" onSubmit={submit}><textarea className="textarea" rows={4} required value={message} onChange={(e) => setMessage(e.target.value)} maxLength={1000} /><label className="row"><span className="switch"><input type="checkbox" checked={isPublic} onChange={(e) => setPublic(e.target.checked)} /><span /></span><span className="small">{t('adm.orders.noteVisible')}</span></label><button className="btn btn-block" disabled={busy}>{busy ? <span className="spinner" /> : t('common.save')}</button></form></Modal>;
}

function EventModal({ s, onClose, onDone }: { s: Ship; onClose: () => void; onDone: () => void }) {
  const { t } = useI18n();
  const toast = useToast();
  const [status, setStatus] = useState('in_transit');
  const [message, setMessage] = useState('');
  const [location, setLocation] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); try { await post(`/admin/shipments/${s.id}/events`, { status, message: message || undefined, location: location || undefined }); toast.ok(t('common.saved')); onDone(); } catch (err) { toast.error(errorText(err)); } finally { setBusy(false); } };
  return (
    <Modal open onClose={onClose} title={t('adm.orders.addEvent')}>
      <form className="stack" onSubmit={submit}>
        <div className="field"><label>{t('adm.status')}</label><select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>{['in_transit', 'out_for_delivery', 'delivered', 'exception'].map((x) => <option key={x} value={x}>{t(`adm.ship.${x}`)}</option>)}</select></div>
        <div className="field"><label>{t('adm.orders.eventMessage')}</label><input className="input" value={message} onChange={(e) => setMessage(e.target.value)} maxLength={200} /></div>
        <div className="field"><label>{t('adm.orders.eventPlace')}</label><input className="input" value={location} onChange={(e) => setLocation(e.target.value)} maxLength={100} /></div>
        <button className="btn btn-block" disabled={busy}>{busy ? <span className="spinner" /> : t('common.save')}</button>
      </form>
    </Modal>
  );
}
void api;
