'use client';
import { useI18n } from '@/lib/i18n';
import { useStates } from '@/lib/states';
import type { Address } from '@/lib/types';

export const EMPTY_ADDRESS: Address = { firstName: '', lastName: '', company: '', line1: '', line2: '', city: '', state: '', zip: '', country: 'US', phone: '', instructions: '', label: '' };

export function addressLine(a: Address): string {
  return [a.line1, a.line2, `${a.city}, ${a.state} ${a.zip}`].filter(Boolean).join(', ');
}

/** Formulaire d'adresse américaine (Prénom, Nom, rue, appartement, ville, État, ZIP, téléphone). */
export function AddressForm({ value, onChange, disabled, withLabel }: { value: Address; onChange: (a: Address) => void; disabled?: boolean; withLabel?: boolean }) {
  const { t } = useI18n();
  const states = useStates();
  const set = (k: keyof Address) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => onChange({ ...value, [k]: e.target.value });
  return (
    <div className="form-grid cols-2">
      {withLabel && <div className="field span-2"><label>{t('address.label')}</label><input className="input" value={value.label || ''} onChange={set('label')} disabled={disabled} placeholder={t('address.labelHint')} maxLength={40} /></div>}
      <div className="field short"><label>{t('address.firstName')}</label><input className="input" value={value.firstName} onChange={set('firstName')} disabled={disabled} autoComplete="given-name" required /></div>
      <div className="field short"><label>{t('address.lastName')}</label><input className="input" value={value.lastName} onChange={set('lastName')} disabled={disabled} autoComplete="family-name" required /></div>
      <div className="field span-2"><label>{t('address.line1')}</label><input className="input" value={value.line1} onChange={set('line1')} disabled={disabled} autoComplete="address-line1" required /></div>
      <div className="field span-2"><label>{t('address.line2')}</label><input className="input" value={value.line2 || ''} onChange={set('line2')} disabled={disabled} autoComplete="address-line2" /></div>
      <div className="field short"><label>{t('address.city')}</label><input className="input" value={value.city} onChange={set('city')} disabled={disabled} autoComplete="address-level2" required /></div>
      <div className="field short"><label>{t('address.state')}</label>
        <select className="select" value={value.state} onChange={set('state')} disabled={disabled} autoComplete="address-level1" required>
          <option value="">—</option>
          {states.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
        </select>
      </div>
      <div className="field short"><label>{t('address.zip')}</label><input className="input" value={value.zip} onChange={set('zip')} disabled={disabled} inputMode="numeric" autoComplete="postal-code" maxLength={10} required /></div>
      <div className="field short"><label>{t('address.phone')}</label><input className="input" type="tel" value={value.phone} onChange={set('phone')} disabled={disabled} autoComplete="tel" required /></div>
      <div className="field span-2"><label>{t('address.instructions')}</label><input className="input" value={value.instructions || ''} onChange={set('instructions')} disabled={disabled} maxLength={300} /></div>
    </div>
  );
}

export function AddressView({ a }: { a: Address }) {
  return (
    <div className="small" style={{ lineHeight: 1.5 }}>
      <b>{a.firstName} {a.lastName}</b>{a.company ? ` · ${a.company}` : ''}<br />
      {a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />
      {a.city}, {a.state} {a.zip}<br />
      <span className="muted">{a.phone}</span>
    </div>
  );
}
