'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { get, post, download, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/lib/toast';
import { useCart } from '@/lib/cart';
import { fileUrl } from '@/lib/format';
import { Icon } from '@/components/Icon';
import { Modal, ConfirmModal } from '@/components/Modal';
import { OrderTimeline, ShipmentCard } from '@/components/OrderTracker';
import { AddressView } from '@/components/AddressForm';
import { PhotoPicker } from '@/components/PhotoPicker';
import { PaymentRow } from '@/components/PaymentRow';
import type { CustomerOrder } from '@/lib/types';

const SHOWN_EVENTS = ['created', 'paid', 'preparing', 'shipped', 'delivered', 'cancelled', 'refunded', 'delayed', 'delay_accepted', 'tracking_updated', 'return_requested', 'shipment_removed'];
const REASONS = ['damaged', 'wrong_item', 'not_as_described', 'defective', 'allergic_reaction', 'changed_mind'];
const PHOTO_REASONS = ['damaged', 'wrong_item', 'defective'];

export default function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const { t, href, money, date, dateTime } = useI18n();
  const toast = useToast();
  const cart = useCart();
  const [o, setO] = useState<CustomerOrder | null>(null);
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);

  const load = useCallback(() => get<CustomerOrder>(`/me/orders/${id}`).then(setO).catch(() => setMissing(true)), [id]);
  useEffect(() => { void load(); }, [load]);

  if (missing) return <div className="empty card"><Icon name="search" size={60} /><h2>{t('error.notFound')}</h2><Link className="btn" href={href('/account/orders')}>{t('account.orders')}</Link></div>;
  if (!o) return <div className="stack"><div className="skeleton" style={{ height: 90 }} /><div className="skeleton" style={{ height: 240 }} /></div>;

  const run = async (key: string, fn: () => Promise<void>) => { setBusy(key); try { await fn(); } catch (e) { toast.error(errorText(e)); } finally { setBusy(''); } };
  const invoice = () => run('invoice', () => download(`/me/orders/${o.id}/invoice`, `${o.number}.pdf`));
  const reorder = () => run('reorder', async () => { await post(`/me/orders/${o.id}/reorder`); await cart.refresh(); cart.setOpen(true); toast.ok(t('acc.order.reordered')); });
  const answer = (accept: boolean) => run('delay', async () => { setO(await post<CustomerOrder>(`/me/orders/${o.id}/delay-response`, { accept })); toast.ok(t('common.saved')); });
  const cancel = () => run('cancel', async () => { setO(await post<CustomerOrder>(`/me/orders/${o.id}/cancel`, {})); setCancelOpen(false); toast.ok(t('acc.order.cancelled')); });
  const history = o.history.filter((h) => SHOWN_EVENTS.includes(h.type));
  const canReturn = ['DELIVERED', 'SHIPPED', 'PARTIALLY_SHIPPED'].includes(o.status) && o.items.some((i) => !i.isGift);

  return (
    <div className="stack">
      <Link href={href('/account/orders')} className="link-btn row small"><Icon name="back" size={16} />{t('account.orders')}</Link>
      <div className="spread" style={{ alignItems: 'flex-start' }}>
        <div><h1>{t('checkout.orderNumber', { number: o.number })}</h1><div className="muted small">{dateTime(o.createdAt)}</div></div>
        <span className="row" style={{ gap: 6 }}>{o.simulated && <span className="badge badge-sim">{t('pay.sim.badge')}</span>}<span className="badge badge-primary">{t(`order.status.${o.status}`)}</span></span>
      </div>

      <div className="row-wrap">
        <button className="btn btn-soft btn-sm" onClick={invoice} disabled={busy === 'invoice'}>{busy === 'invoice' ? <span className="spinner" /> : <Icon name="download" size={16} />}{t('order.invoice')}</button>
        <button className="btn btn-soft btn-sm" onClick={reorder} disabled={busy === 'reorder'}><Icon name="refresh" size={16} />{t('order.reorder')}</button>
        {canReturn && <button className="btn btn-soft btn-sm" onClick={() => setReturnOpen(true)}><Icon name="return" size={16} />{t('order.return')}</button>}
        {o.canCancel && <button className="btn btn-danger-soft btn-sm" onClick={() => setCancelOpen(true)}><Icon name="x" size={16} />{t('acc.order.cancel')}</button>}
      </div>

      {o.delay && !o.delay.response && (
        <div className="alert alert-warn" style={{ flexDirection: 'column' }}>
          <div className="row"><Icon name="clock" size={18} /><b>{t('order.delayTitle')}</b></div>
          <p>{t('order.delayText', { date: date(o.promisedShipAt) })}</p>
          <div className="row-wrap"><button className="btn btn-sm" onClick={() => answer(true)}>{t('order.delayWait')}</button><button className="btn btn-sm btn-ghost" onClick={() => answer(false)}>{t('order.delayCancel')}</button></div>
        </div>
      )}

      {!['CANCELLED', 'REFUNDED', 'PENDING_PAYMENT'].includes(o.status) && <div className="card"><OrderTimeline steps={o.timeline} /></div>}
      {o.shipments.map((s) => <ShipmentCard key={s.id} s={s} />)}

      <div className="card">
        <div className="card-title"><Icon name="bag" size={18} />{t('acc.order.items')}</div>
        {o.items.map((i) => (
          <div key={i.id} className="row" style={{ padding: '10px 0', borderTop: '1px solid var(--border)', alignItems: 'flex-start' }}>
            <span className="thumb">{i.imageUrl ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={fileUrl(i.imageUrl) || ''} alt="" loading="lazy" /> : <Icon name="box" size={24} />}</span>
            <div className="grow" style={{ minWidth: 0 }}>
              <b style={{ display: 'block' }}>{i.name}{i.isGift && <span className="badge badge-gold" style={{ marginLeft: 8 }}><Icon name="gift" size={11} />{t('cart.gift')}</span>}</b>
              {Object.keys(i.options || {}).length > 0 && <span className="muted xs">{Object.values(i.options).join(' · ')}</span>}
              <div className="muted xs">{i.quantity} × {money(i.unitPriceCents)}</div>
            </div>
            <b className="price">{money(i.unitPriceCents * i.quantity - i.discountCents)}</b>
          </div>
        ))}
        <div style={{ marginTop: 10 }}>
          <div className="kv"><span className="muted">{t('cart.subtotal')}</span><span>{money(o.subtotalCents)}</span></div>
          {o.discountCents > 0 && <div className="kv"><span className="muted">{t('cart.discount')}</span><span>−{money(o.discountCents)}</span></div>}
          {o.giftCardCents > 0 && <div className="kv"><span className="muted">{t('cart.giftCard')}</span><span>−{money(o.giftCardCents)}</span></div>}
          <div className="kv"><span className="muted">{t('cart.shipping')}</span><span>{money(o.shippingCents)}</span></div>
          <div className="kv"><span className="muted">{t('cart.tax')}</span><span>{money(o.taxCents)}</span></div>
          {o.refundedCents > 0 && <div className="kv"><span className="muted">{t('acc.order.refunded')}</span><span>−{money(o.refundedCents)}</span></div>}
          <div className="kv total"><span>{t('cart.total')}</span><span>{money(o.totalCents)}</span></div>
        </div>
      </div>

      {!!o.payments?.length && (
        <div className="card">
          <div className="card-title spread"><span className="row"><Icon name="dollar" size={18} />{t('pay.payment')}</span><Link className="link-btn xs" href={href('/account/payments')}>{t('pay.tx.title')} →</Link></div>
          {o.payments.map((p) => <PaymentRow key={p.id} p={p} />)}
          {o.refunds.map((r, i) => <PaymentRow key={`r${i}`} p={{ id: `r${i}`, kind: 'refund', provider: '', method: null, status: 'SUCCEEDED', amountCents: r.amountCents, at: r.at, simulated: o.simulated }} />)}
        </div>
      )}

      <div className="grid grid-2">
        <div className="card"><div className="card-title"><Icon name="pin" size={18} />{t('acc.order.shipTo')}</div><AddressView a={o.shippingAddress} />{o.shippingMethod && <div className="muted xs" style={{ marginTop: 8 }}>{o.shippingMethod.name}</div>}</div>
        <div className="card"><div className="card-title"><Icon name="dollar" size={18} />{t('acc.order.billTo')}</div><AddressView a={o.billingAddress} /></div>
      </div>

      {o.returns.length > 0 && (
        <div className="card">
          <div className="card-title"><Icon name="return" size={18} />{t('account.returns')}</div>
          {o.returns.map((r) => <div key={r.id} className="kv small"><span>{t(`ret.reason.${r.reason}`)} · {date(r.createdAt)}</span><span className="badge badge-primary">{t(`ret.status.${r.status}`)}</span></div>)}
        </div>
      )}

      {history.length > 0 && (
        <div className="card">
          <div className="card-title"><Icon name="clock" size={18} />{t('acc.order.history')}</div>
          <div className="steps">
            {history.map((h, i) => <div key={i} className="step done"><span className="dot"><Icon name="check" size={13} stroke={2.6} /></span><div><div className="small"><b>{t(`acc.order.ev.${h.type}`)}</b>{h.message ? ` — ${h.message}` : ''}</div><div className="muted xs">{dateTime(h.at)}</div></div></div>)}
          </div>
        </div>
      )}

      <div className="row-wrap"><Link className="btn btn-ghost btn-sm" href={href(`/account/messages?order=${o.number}`)}><Icon name="chat" size={16} />{t('acc.order.help')}</Link></div>

      <ConfirmModal open={cancelOpen} onClose={() => setCancelOpen(false)} onConfirm={cancel} busy={busy === 'cancel'} danger title={t('acc.order.cancelTitle')} text={t('acc.order.cancelText')} confirmLabel={t('acc.order.cancelYes')} />
      {returnOpen && <ReturnModal order={o} onClose={() => setReturnOpen(false)} onDone={() => { setReturnOpen(false); void load(); }} />}
    </div>
  );
}

function ReturnModal({ order, onClose, onDone }: { order: CustomerOrder; onClose: () => void; onDone: () => void }) {
  const { t } = useI18n();
  const toast = useToast();
  const [qty, setQty] = useState<Record<string, number>>({});
  const [reason, setReason] = useState('changed_mind');
  const [comment, setComment] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const items = order.items.filter((i) => !i.isGift);
  const chosen = Object.entries(qty).filter(([, n]) => n > 0).map(([orderItemId, quantity]) => ({ orderItemId, quantity }));
  const needPhoto = PHOTO_REASONS.includes(reason);

  const submit = async () => {
    if (!chosen.length) { toast.error(t('acc.return.pick')); return; }
    if (needPhoto && !photos.length) { toast.error(t('acc.return.photoNeeded')); return; }
    setBusy(true);
    try { await post(`/me/orders/${order.id}/returns`, { reason, comment: comment || undefined, items: chosen, photoIds: photos }); toast.ok(t('acc.return.sent')); onDone(); }
    catch (e) { toast.error(errorText(e)); } finally { setBusy(false); }
  };

  return (
    <Modal open onClose={onClose} title={t('order.return')} footer={<><button className="btn btn-ghost" onClick={onClose}>{t('common.cancel')}</button><button className="btn" onClick={submit} disabled={busy}>{busy ? <span className="spinner" /> : t('acc.return.send')}</button></>}>
      <div className="stack">
        <div className="col">
          <div className="label">{t('acc.return.which')}</div>
          {items.map((i) => (
            <div key={i.id} className="row card-flat" style={{ padding: 10 }}>
              <span className="thumb" style={{ width: 48, height: 48 }}>{i.imageUrl ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={fileUrl(i.imageUrl) || ''} alt="" /> : <Icon name="box" size={20} />}</span>
              <div className="grow small" style={{ minWidth: 0 }}><b className="truncate" style={{ display: 'block' }}>{i.name}</b><span className="muted xs">× {i.quantity}</span></div>
              <div className="qty">
                <button type="button" onClick={() => setQty({ ...qty, [i.id]: Math.max(0, (qty[i.id] || 0) - 1) })} aria-label="−"><Icon name="minus" size={16} /></button>
                <output>{qty[i.id] || 0}</output>
                <button type="button" onClick={() => setQty({ ...qty, [i.id]: Math.min(i.quantity, (qty[i.id] || 0) + 1) })} aria-label="+"><Icon name="plus" size={16} /></button>
              </div>
            </div>
          ))}
        </div>
        <div className="field"><label>{t('acc.return.reason')}</label><select className="select" value={reason} onChange={(e) => setReason(e.target.value)}>{REASONS.map((r) => <option key={r} value={r}>{t(`ret.reason.${r}`)}</option>)}</select></div>
        <div className="field"><label>{t('acc.return.comment')} <span className="muted">({t('common.optional')})</span></label><textarea className="textarea" rows={3} maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} /></div>
        <div className="field"><label>{t('acc.return.photos')}{needPhoto && ' *'}</label><PhotoPicker kind="return" max={6} onChange={setPhotos} />{needPhoto && <span className="hint xs muted">{t('acc.return.photoHint')}</span>}</div>
      </div>
    </Modal>
  );
}
