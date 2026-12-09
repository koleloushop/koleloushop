'use client';
import { useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { Icon } from '@/components/Icon';

/**
 * Paiement SIMULÉ (démonstration, comme sur Dasma) : une carte bancaire animée, mais rien n'est débité.
 * Le numéro ne quitte jamais le navigateur : seuls le résultat, la marque et les 4 derniers chiffres partent au serveur.
 * Les cartes de test reprennent celles de Stripe : 4242… acceptée, 0002 refusée, 9995 fonds insuffisants, 0069 expirée.
 */
export interface SimCard { number: string; exp: string; cvc: string; name: string }

const SCENARIOS = [
  { key: 'success', number: '4242 4242 4242 4242' },
  { key: 'declined', number: '4000 0000 0000 0002' },
  { key: 'insufficient_funds', number: '4000 0000 0000 9995' },
  { key: 'expired_card', number: '4000 0000 0000 0069' },
] as const;
const FAILURES: Record<string, string> = { '4000000000000002': 'declined', '4000000000009995': 'insufficient_funds', '4000000000000069': 'expired_card', '4000000000000127': 'incorrect_cvc' };

const digits = (v: string) => v.replace(/\D/g, '');
export const brandOf = (n: string) => {
  const d = digits(n);
  if (/^4/.test(d)) return 'visa';
  if (/^(5[1-5]|2[2-7])/.test(d)) return 'mastercard';
  if (/^3[47]/.test(d)) return 'amex';
  if (/^6(011|5)/.test(d)) return 'discover';
  return 'card';
};
const luhn = (d: string) => {
  let sum = 0;
  for (let i = 0; i < d.length; i++) {
    let n = Number(d[d.length - 1 - i]);
    if (i % 2) { n *= 2; if (n > 9) n -= 9; }
    sum += n;
  }
  return d.length >= 13 && sum % 10 === 0;
};
/** Carte de test pré-remplie (acceptée), valable deux ans. */
export const simDefault = (): SimCard => ({ number: '4242 4242 4242 4242', exp: nextYear(), cvc: '123', name: '' });
function nextYear() {
  const d = new Date();
  return `${String(d.getMonth() + 1).padStart(2, '0')} / ${String((d.getFullYear() + 2) % 100).padStart(2, '0')}`;
}

/** Contrôle la carte et donne le résultat à simuler (comme le ferait la banque). */
export function simOutcome(c: SimCard): { ok: false; invalid: true } | { ok: true; outcome: 'success' | 'failure'; reason?: string; card: { brand: string; last4: string } } {
  const d = digits(c.number);
  const [mm, yy] = c.exp.split('/').map((x) => Number(x.trim()));
  const now = new Date();
  const expOk = mm >= 1 && mm <= 12 && yy >= 0 && new Date(2000 + yy, mm, 1) > now;
  if (!luhn(d) || !/^\d{3,4}$/.test(c.cvc)) return { ok: false, invalid: true };
  const card = { brand: brandOf(d), last4: d.slice(-4) };
  if (FAILURES[d]) return { ok: true, outcome: 'failure', reason: FAILURES[d], card };
  if (!expOk) return c.exp ? { ok: true, outcome: 'failure', reason: 'expired_card', card } : { ok: false, invalid: true };
  return { ok: true, outcome: 'success', card };
}

export function SimPay({ value, onChange, disabled }: { value: SimCard; onChange: (c: SimCard) => void; disabled?: boolean }) {
  const { t } = useI18n();
  const [flip, setFlip] = useState(false);
  const d = digits(value.number);
  const brand = brandOf(d);
  const shown = (d + '•'.repeat(Math.max(0, 16 - d.length))).slice(0, 19).replace(/(.{4})/g, '$1 ').trim();
  const set = (patch: Partial<SimCard>) => onChange({ ...value, ...patch });
  const scenario = SCENARIOS.find((s) => digits(s.number) === d)?.key;
  const fill = (number: string) => set({ number, exp: value.exp || nextYear(), cvc: value.cvc || '123' });

  return (
    <div className="sim">
      <div className={`sim-card ${flip ? 'is-flip' : ''} brand-${brand}`} aria-hidden>
        <div className="sim-face sim-front">
          <div className="spread"><span className="sim-chip" /><span className="sim-brand">{brand === 'card' ? <Icon name="dollar" size={22} /> : brand}</span></div>
          <div className="sim-num">{shown}</div>
          <div className="spread sim-meta"><span className="truncate">{value.name || t('pay.sim.holder')}</span><span>{value.exp || 'MM / YY'}</span></div>
          <span className="sim-tag">{t('pay.sim.badge')}</span>
        </div>
        <div className="sim-face sim-back"><span className="sim-band" /><span className="sim-cvc">{value.cvc || '•••'}</span></div>
      </div>

      <div className="sim-scen">
        <span className="label">{t('pay.sim.scenario')}</span>
        <div className="sim-chips">
          {SCENARIOS.map((s) => (
            <button key={s.key} type="button" disabled={disabled} className={`chip ${scenario === s.key ? 'active' : ''} ${s.key === 'success' ? 'is-ok' : 'is-ko'}`} onClick={() => fill(s.number)}>
              <Icon name={s.key === 'success' ? 'check' : 'x'} size={13} />{t(`pay.sim.s.${s.key}`)}
            </button>
          ))}
        </div>
      </div>

      <div className="sim-grid">
        <input className="input sim-wide" inputMode="numeric" autoComplete="off" placeholder={t('pay.sim.number')} aria-label={t('pay.sim.number')} disabled={disabled}
          value={value.number} maxLength={23} onChange={(e) => set({ number: digits(e.target.value).slice(0, 19).replace(/(\d{4})(?=\d)/g, '$1 ') })} />
        <input className="input" inputMode="numeric" autoComplete="off" placeholder={t('pay.sim.expiry')} aria-label={t('pay.sim.expiry')} disabled={disabled}
          value={value.exp} maxLength={7} onChange={(e) => { const v = digits(e.target.value).slice(0, 4); set({ exp: v.length > 2 ? `${v.slice(0, 2)} / ${v.slice(2)}` : v }); }} />
        <input className="input" inputMode="numeric" autoComplete="off" placeholder={t('pay.sim.cvc')} aria-label={t('pay.sim.cvc')} disabled={disabled}
          value={value.cvc} maxLength={4} onFocus={() => setFlip(true)} onBlur={() => setFlip(false)} onChange={(e) => set({ cvc: digits(e.target.value).slice(0, 4) })} />
        <input className="input sim-wide" autoComplete="off" placeholder={t('pay.sim.holder')} aria-label={t('pay.sim.holder')} disabled={disabled}
          value={value.name} maxLength={40} onChange={(e) => set({ name: e.target.value.toUpperCase() })} />
      </div>
      <p className="sim-note"><Icon name="lock" size={14} />{t('pay.sim.note')}</p>
    </div>
  );
}
