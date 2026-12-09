'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { get } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { Icon } from '@/components/Icon';
import { PaymentRow } from '@/components/PaymentRow';
import type { Transactions } from '@/lib/types';

const FILTERS = ['all', 'payment', 'refund', 'failed'] as const;

/** Historique des transactions : paiements (réussis, refusés), remboursements, totaux — groupés par mois. */
export default function PaymentsPage() {
  const { t, href, money, locale } = useI18n();
  const [data, setData] = useState<Transactions | null>(null);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('all');

  useEffect(() => { void get<Transactions>('/me/transactions').then(setData).catch(() => setData({ items: [], totals: { paidCents: 0, refundedCents: 0, count: 0, failed: 0 } })); }, []);

  const rows = useMemo(() => (data?.items ?? []).filter((i) => filter === 'all' || (filter === 'failed' ? i.status === 'FAILED' : i.kind === filter)), [data, filter]);
  const months = useMemo(() => {
    const fmt = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' });
    const out: { label: string; items: typeof rows }[] = [];
    for (const r of rows) {
      const label = fmt.format(new Date(r.at));
      const last = out[out.length - 1];
      if (last?.label === label) last.items.push(r); else out.push({ label, items: [r] });
    }
    return out;
  }, [rows, locale]);
  const anySim = data?.items.some((i) => i.simulated);

  return (
    <div className="stack">
      <div><h1>{t('pay.tx.title')}</h1><p className="muted small">{t('pay.tx.sub')}</p></div>

      {!data ? <div className="skeleton" style={{ height: 96 }} /> : (
        <div className="tx-stats">
          <div className="tx-stat rise"><span className="tx-ic"><Icon name="dollar" size={18} /></span><span className="muted xs">{t('pay.tx.paid')}</span><b>{money(data.totals.paidCents)}</b></div>
          <div className="tx-stat rise" style={{ animationDelay: '60ms' }}><span className="tx-ic is-ok"><Icon name="return" size={18} /></span><span className="muted xs">{t('pay.tx.refunded')}</span><b>{money(data.totals.refundedCents)}</b></div>
          <div className="tx-stat rise" style={{ animationDelay: '120ms' }}><span className="tx-ic is-gold"><Icon name="chart" size={18} /></span><span className="muted xs">{t('pay.tx.net')}</span><b>{money(data.totals.paidCents - data.totals.refundedCents)}</b></div>
        </div>
      )}

      <div className="chips">
        {FILTERS.map((f) => (
          <button key={f} className={`chip ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>
            {t(`pay.tx.f.${f}`)}{f === 'failed' && !!data?.totals.failed && <span className="chip-n">{data.totals.failed}</span>}
          </button>
        ))}
      </div>

      {!data ? [0, 1, 2].map((i) => <div key={i} className="skeleton" style={{ height: 64 }} />) : rows.length === 0 ? (
        <div className="empty card"><Icon name="dollar" size={56} /><h3>{t('pay.tx.empty')}</h3><p>{t('pay.tx.emptyText')}</p><Link className="btn" href={href('/departments')}>{t('cart.continue')}</Link></div>
      ) : months.map((m) => (
        <section key={m.label} className="tx-month">
          <h2 className="tx-month-h">{m.label}</h2>
          <div className="card tx-list">
            {m.items.map((p, i) => <div key={`${p.kind}-${p.id}`} className="rise" style={{ animationDelay: `${Math.min(i, 8) * 35}ms` }}><PaymentRow p={p} showOrder /></div>)}
          </div>
        </section>
      ))}

      {anySim && <p className="hint xs"><Icon name="info" size={13} /> {t('pay.tx.simNote')}</p>}
    </div>
  );
}
