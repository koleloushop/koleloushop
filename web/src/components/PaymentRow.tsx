'use client';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n';
import { Icon } from '@/components/Icon';
import type { Payment, Transaction } from '@/lib/types';

const BRANDS: Record<string, string> = { visa: 'Visa', mastercard: 'Mastercard', amex: 'Amex', discover: 'Discover', card: '' };

/** « Visa •••• 4242 », « PayPal », « Carte de test »… à partir du prestataire et du moyen noté. */
export function usePaymentLabel() {
  const { t } = useI18n();
  return (p: Pick<Payment, 'provider' | 'method'>) => {
    const [brand, last4] = (p.method || '').split('·');
    if (last4) return `${BRANDS[brand] ?? brand} •••• ${last4}`.trim();
    if (p.provider === 'stripe' && p.method && p.method !== 'card') return `${t('pay.method.stripe')} · ${p.method.replace(/_/g, ' ')}`;
    const k = `pay.method.${p.provider}`;
    const v = t(k);
    return v === k ? p.provider : v;
  };
}

const TONE: Record<string, string> = { SUCCEEDED: 'badge-ok', FAILED: 'badge-danger', PENDING: 'badge-warn', DISPUTED: 'badge-danger' };

/** Une ligne de transaction (paiement ou remboursement), utilisée dans le compte client et l'admin. */
export function PaymentRow({ p, showOrder }: { p: Payment & Partial<Pick<Transaction, 'kind' | 'orderId' | 'orderNumber'>>; showOrder?: boolean }) {
  const { t, money, dateTime, href } = useI18n();
  const label = usePaymentLabel();
  const refund = p.kind === 'refund';
  const failed = p.status === 'FAILED';
  const icon = refund ? 'return' : p.provider === 'paypal' ? 'globe' : p.provider === 'gift_card' ? 'gift' : 'dollar';
  return (
    <div className={`pay-row ${refund ? 'is-refund' : ''} ${failed ? 'is-failed' : ''}`}>
      <span className="pay-ic"><Icon name={failed ? 'x' : icon} size={18} /></span>
      <span className="pay-main">
        <span className="pay-title">
          {refund ? t('pay.kind.refund') : label(p)}
          {p.simulated && <span className="badge badge-sim">{t('pay.sim.badge')}</span>}
        </span>
        <span className="pay-sub">
          {dateTime(p.at)}
          {showOrder && p.orderNumber && p.orderId && <> · <Link href={href(`/account/orders/${p.orderId}`)}>{p.orderNumber}</Link></>}
        </span>
      </span>
      <span className="pay-end">
        <b className="pay-amt">{refund ? '+' : failed ? '' : '−'}{money(p.amountCents)}</b>
        <span className={`badge ${TONE[p.status] || ''}`}>{t(`pay.st.${p.status}`)}</span>
      </span>
    </div>
  );
}
