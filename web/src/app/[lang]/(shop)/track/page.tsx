'use client';
import { useState } from 'react';
import { post, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { Icon } from '@/components/Icon';
import { OrderTimeline, ShipmentCard } from '@/components/OrderTracker';
import type { TrackResult } from '@/lib/types';

export default function TrackPage() {
  const { t, date } = useI18n();
  const [number, setNumber] = useState('');
  const [email, setEmail] = useState('');
  const [res, setRes] = useState<TrackResult | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(''); setRes(null);
    try { setRes(await post<TrackResult>('/orders/track', { number: number.trim(), email: email.trim() }, { auth: false })); } catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  };
  return (
    <div className="container" style={{ paddingTop: 24, maxWidth: 760 }}>
      <h1 style={{ marginBottom: 6 }}>{t('track.title')}</h1>
      <p className="muted" style={{ marginBottom: 16 }}>{t('track.intro')}</p>
      <form className="card form-grid cols-2" onSubmit={submit}>
        <div className="field"><label>{t('track.orderNumber')}</label><input className="input" required value={number} onChange={(e) => setNumber(e.target.value)} placeholder="KL-1001" /></div>
        <div className="field"><label>{t('auth.email')}</label><input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <button className="btn span-2" disabled={busy}>{busy ? <span className="spinner" /> : <><Icon name="search" size={18} />{t('track.search')}</>}</button>
      </form>
      {error && <div className="alert alert-danger" style={{ marginTop: 14 }}><Icon name="alert" size={18} />{error}</div>}
      {res && (
        <div className="stack pop-in" style={{ marginTop: 20 }}>
          <div className="card"><div className="spread" style={{ marginBottom: 14 }}><b>{res.number}</b>{res.promisedShipAt && <span className="badge badge-gold">{t('checkout.shipBy', { date: date(res.promisedShipAt) })}</span>}</div><OrderTimeline steps={res.timeline} /></div>
          {res.shipments.map((s) => <ShipmentCard key={s.id} s={s} />)}
        </div>
      )}
    </div>
  );
}
