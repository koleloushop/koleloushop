'use client';
import { useMemo } from 'react';
import { useI18n } from '@/lib/i18n';
import { Crud, type CrudConfig } from '@/components/admin/Crud';
import { ActiveBadge } from '@/components/admin/cells';

export default function GiftCardsPage() {
  const { t, money, date, languages } = useI18n();
  const cfg: CrudConfig = useMemo(() => ({
    title: t('adm.gift.title'), sub: t('adm.gift.sub'), path: '/admin/marketing/gift-cards', perm: 'marketing.manage', paged: false, search: false, noEdit: true, addLabel: t('adm.gift.add'),
    cols: [
      { key: 'code', label: t('adm.coupons.code'), render: (r) => <b style={{ letterSpacing: 1 }}>{String(r.code)}</b> },
      { key: 'balance', label: t('adm.gift.balance'), render: (r) => `${money(Number(r.balanceCents))} / ${money(Number(r.initialCents))}` },
      { key: 'recipient', label: t('adm.gift.recipient'), hideMobile: true },
      { key: 'exp', label: t('adm.gift.expires'), hideMobile: true, render: (r) => (r.expiresAt ? date(String(r.expiresAt)) : '∞') },
      { key: 'active', label: t('adm.status'), render: (r) => <ActiveBadge on={r.isActive} yes={t('adm.active')} no={t('adm.inactive')} /> },
    ],
    fields: [
      { key: 'amountCents', help: 'giftCard', label: t('adm.amount'), type: 'money', required: true, hint: t('adm.gift.amountHint') },
      { key: 'recipient', label: t('adm.gift.recipient'), type: 'email', hint: t('adm.gift.recipientHint') },
      { key: 'expiresAt', label: t('adm.gift.expires'), type: 'date' },
      { key: 'locale', label: t('adm.language'), type: 'select', options: languages.filter((l) => l.isActive).map((l) => ({ value: l.code, label: l.name })) },
    ],
    defaults: { amountCents: '25.00' },
    beforeSave: (b) => { const o = { ...b }; if (!o.recipient) delete o.recipient; if (!o.expiresAt) delete o.expiresAt; return o; },
  }), [t, money, date, languages]);
  return <Crud cfg={cfg} />;
}
