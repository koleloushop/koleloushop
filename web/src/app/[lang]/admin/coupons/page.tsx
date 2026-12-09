'use client';
import { useMemo } from 'react';
import { useI18n } from '@/lib/i18n';
import { Crud, type CrudConfig } from '@/components/admin/Crud';
import { ActiveBadge } from '@/components/admin/cells';
import { fromCents, toCents } from '@/lib/admin';

export default function CouponsPage() {
  const { t, money, date } = useI18n();
  const cfg: CrudConfig = useMemo(() => ({
    title: t('adm.coupons.title'), sub: t('adm.coupons.sub'), path: '/admin/marketing/coupons', perm: 'marketing.manage', paged: false, search: false,
    cols: [
      { key: 'code', label: t('adm.coupons.code'), render: (r) => <b style={{ letterSpacing: 1 }}>{String(r.code)}</b> },
      { key: 'value', label: t('adm.coupons.value'), render: (r) => (r.type === 'PERCENT' ? `${r.value}%` : r.type === 'FIXED' ? money(Number(r.value)) : t('adm.coupons.type.FREE_SHIPPING')) },
      { key: 'used', label: t('adm.coupons.used'), render: (r) => `${r.usedCount ?? 0}${r.maxUses ? ` / ${r.maxUses}` : ''}` },
      { key: 'ends', label: t('adm.endsAt'), hideMobile: true, render: (r) => (r.endsAt ? date(String(r.endsAt)) : '∞') },
      { key: 'active', label: t('adm.status'), render: (r) => <ActiveBadge on={r.isActive} yes={t('adm.active')} no={t('adm.inactive')} /> },
    ],
    fields: [
      { key: 'code', label: t('adm.coupons.code'), required: true, hint: t('adm.coupons.codeHint') },
      { key: 'type', help: 'couponType', label: t('adm.type'), type: 'select', options: ['PERCENT', 'FIXED', 'FREE_SHIPPING'].map((x) => ({ value: x, label: t(`adm.coupons.type.${x}`) })) },
      { key: 'valuePct', label: t('adm.coupons.percent'), type: 'number', min: 1, when: (v) => v.type === 'PERCENT' },
      { key: 'valueMoney', label: t('adm.amount'), type: 'money', when: (v) => v.type === 'FIXED' },
      { key: 'minSubtotalCents', help: 'couponMin', label: t('adm.coupons.min'), type: 'money' },
      { key: 'maxUses', help: 'couponLimits', label: t('adm.coupons.maxUses'), type: 'number', min: 1, hint: t('adm.coupons.unlimited') },
      { key: 'maxUsesPerUser', help: 'couponLimits', label: t('adm.coupons.maxPerUser'), type: 'number', min: 1, hint: t('adm.coupons.unlimited') },
      { key: 'startsAt', label: t('adm.startsAt'), type: 'datetime' },
      { key: 'endsAt', label: t('adm.endsAt'), type: 'datetime' },
      { key: 'firstOrderOnly', help: 'firstOrder', label: t('adm.coupons.firstOrder'), type: 'switch' },
      { key: 'isActive', label: t('adm.active'), type: 'switch' },
    ],
    defaults: { type: 'PERCENT', isActive: true, minSubtotalCents: '0.00', valuePct: 10 },
    prepare: (r) => ({ ...r, valuePct: r.type === 'PERCENT' ? r.value : '', valueMoney: r.type === 'FIXED' ? fromCents(Number(r.value)) : '' }),
    beforeSave: (b, raw) => {
      const o = { ...b }; const type = raw.type;
      o.code = String(raw.code || '').trim().toUpperCase();
      o.value = type === 'PERCENT' ? Number(raw.valuePct || 0) : type === 'FIXED' ? toCents(raw.valueMoney as string) : 0;
      delete o.valuePct; delete o.valueMoney;
      return o;
    },
  }), [t, money, date]);
  return <Crud cfg={cfg} />;
}
