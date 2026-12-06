'use client';
import { useI18n } from '@/lib/i18n';
import { Icon } from './Icon';
import type { CustomerShipment, TimelineStep } from '@/lib/types';

const ICONS: Record<string, string> = { PAID: 'check', PREPARING: 'box', SHIPPED: 'truck', DELIVERED: 'home' };

/** Frise horizontale : Payée → En préparation → Expédiée → Livrée. */
export function OrderTimeline({ steps }: { steps: TimelineStep[] }) {
  const { t, date } = useI18n();
  const current = steps.findIndex((s) => !s.done);
  return (
    <div className="hbar" role="list">
      {steps.map((s, i) => (
        <div key={s.step} role="listitem" className={`seg ${s.done ? 'done' : ''} ${i === current ? 'current' : ''}`}>
          <span className="dot"><Icon name={ICONS[s.step]} size={15} /></span>
          <span>{t(`track.step.${s.step}`)}</span>
          {s.at && <span className="xs muted" style={{ fontWeight: 500 }}>{date(s.at)}</span>}
        </div>
      ))}
    </div>
  );
}

/** Colis : transporteur, numéro de suivi, lien officiel et historique d'événements. */
export function ShipmentCard({ s }: { s: CustomerShipment }) {
  const { t, date, dateTime } = useI18n();
  return (
    <div className="card col pop-in" style={{ gap: 12 }}>
      <div className="spread">
        <div className="row"><span className="fiche-icon"><Icon name="truck" size={20} /></span><div><b>{s.carrier.name}</b><div className="muted small">{t('track.number')}: <b style={{ color: 'var(--text)' }}>{s.trackingNumber}</b></div></div></div>
        <span className={`badge ${s.status === 'delivered' ? 'badge-ok' : 'badge-primary'}`}>{t(`track.status.${s.status}`) === `track.status.${s.status}` ? s.status : t(`track.status.${s.status}`)}</span>
      </div>
      <div className="row-wrap">
        {s.shippedAt && <span className="badge"><Icon name="calendar" size={12} />{t('track.shippedOn', { date: date(s.shippedAt) })}</span>}
        {s.estimatedAt && !s.deliveredAt && <span className="badge badge-gold"><Icon name="clock" size={12} />{t('track.estimated', { date: date(s.estimatedAt) })}</span>}
        {s.deliveredAt && <span className="badge badge-ok"><Icon name="check" size={12} />{t('track.deliveredOn', { date: date(s.deliveredAt) })}</span>}
      </div>
      {s.trackingUrl && <a className="btn btn-soft btn-sm" style={{ alignSelf: 'flex-start' }} href={s.trackingUrl} target="_blank" rel="noopener noreferrer"><Icon name="external" size={15} />{t('order.track')}</a>}
      {s.events.length > 0 && (
        <div className="steps">
          {[...s.events].reverse().map((e, i) => (
            <div key={i} className={`step ${i === 0 ? 'current' : 'done'}`}>
              <span className="dot"><Icon name={i === 0 ? 'truck' : 'check'} size={14} /></span>
              <div><div className="t">{e.message || e.status}</div><div className="d">{dateTime(e.occurredAt)}{e.location ? ` · ${e.location}` : ''}</div></div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
