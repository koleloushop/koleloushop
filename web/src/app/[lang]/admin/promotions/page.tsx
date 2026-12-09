'use client';
import { useEffect, useMemo, useState } from 'react';
import { get } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { Crud, type CrudConfig, type Row } from '@/components/admin/Crud';
import { ActiveBadge } from '@/components/admin/cells';
import { pick, fromCents, toCents } from '@/lib/admin';
import { trName } from '@/lib/admin-tr';

const TYPES = ['PERCENT_OFF', 'AMOUNT_OFF', 'BUNDLE', 'FREE_GIFT', 'FREE_SHIPPING'];

export default function PromotionsPage() {
  const { t, locale, money, date } = useI18n();
  const [cats, setCats] = useState<Row[]>([]);
  useEffect(() => { get<Row[]>('/admin/catalog/categories').then(setCats).catch(() => undefined); }, []);
  const cfg: CrudConfig = useMemo(() => ({
    title: t('adm.promos.title'), sub: t('adm.promos.sub'), path: '/admin/marketing/promotions', perm: 'marketing.manage', update: 'PUT', paged: false, search: false, wide: true,
    cols: [
      { key: 'name', label: t('adm.name'), render: (r) => <b>{pick(r.name, locale)}</b> },
      { key: 'type', label: t('adm.type'), render: (r) => <span className="badge badge-primary">{t(`adm.promos.type.${r.type}`)}</span> },
      { key: 'value', label: t('adm.coupons.value'), render: (r) => (r.type === 'PERCENT_OFF' ? `${r.value}%` : r.type === 'AMOUNT_OFF' ? money(Number(r.value)) : r.type === 'BUNDLE' ? `${r.buyQuantity} → ${r.payQuantity}` : '—') },
      { key: 'ends', label: t('adm.endsAt'), hideMobile: true, render: (r) => (r.endsAt ? date(String(r.endsAt)) : '∞') },
      { key: 'active', label: t('adm.status'), render: (r) => <ActiveBadge on={r.isActive} yes={t('adm.active')} no={t('adm.inactive')} /> },
    ],
    fields: [
      { key: 'name', label: t('adm.name'), type: 'i18n', required: true },
      { key: 'type', help: 'promoType', label: t('adm.type'), type: 'select', options: TYPES.map((x) => ({ value: x, label: t(`adm.promos.type.${x}`) })) },
      { key: 'valuePct', label: t('adm.coupons.percent'), type: 'number', min: 1, when: (v) => v.type === 'PERCENT_OFF' },
      { key: 'valueMoney', label: t('adm.amount'), type: 'money', when: (v) => v.type === 'AMOUNT_OFF' },
      { key: 'buyQuantity', help: 'promoBuy', label: t('adm.promos.buy'), type: 'number', min: 2, when: (v) => v.type === 'BUNDLE' },
      { key: 'payQuantity', label: t('adm.promos.pay'), type: 'number', min: 1, when: (v) => v.type === 'BUNDLE' },
      { key: 'thresholdCents', help: 'promoThreshold', label: t('adm.promos.threshold'), type: 'money', hint: t('adm.promos.thresholdHint'), when: (v) => ['FREE_GIFT', 'FREE_SHIPPING', 'PERCENT_OFF', 'AMOUNT_OFF'].includes(String(v.type)) },
      { key: 'productIds', label: t('adm.promos.products'), type: 'products', hint: t('adm.promos.scopeHint'), when: (v) => v.type !== 'FREE_SHIPPING' },
      { key: 'categoryIds', label: t('adm.promos.categories'), type: 'multi', options: cats.map((c) => ({ value: c.id, label: trName(c, locale) })), when: (v) => v.type !== 'FREE_SHIPPING' },
      { key: 'giftVariantIds', help: 'promoGift', label: t('adm.promos.gifts'), type: 'variants', when: (v) => v.type === 'FREE_GIFT' },
      { key: 'priority', help: 'promoPriority', label: t('adm.promos.priority'), type: 'number' },
      { key: 'startsAt', label: t('adm.startsAt'), type: 'datetime' },
      { key: 'endsAt', label: t('adm.endsAt'), type: 'datetime' },
      { key: 'isActive', label: t('adm.active'), type: 'switch' },
    ],
    defaults: { type: 'PERCENT_OFF', isActive: true, valuePct: 10, thresholdCents: '0.00', priority: 0 },
    prepare: (r) => ({ ...r, valuePct: r.type === 'PERCENT_OFF' ? r.value : '', valueMoney: r.type === 'AMOUNT_OFF' ? fromCents(Number(r.value)) : '' }),
    beforeSave: (b, raw) => {
      const o = { ...b }; const type = raw.type;
      o.value = type === 'PERCENT_OFF' ? Number(raw.valuePct || 0) : type === 'AMOUNT_OFF' ? toCents(raw.valueMoney as string) : 0;
      delete o.valuePct; delete o.valueMoney;
      if (type !== 'BUNDLE') { delete o.buyQuantity; delete o.payQuantity; }
      o.productIds = type === 'FREE_SHIPPING' ? [] : raw.productIds || [];
      o.categoryIds = type === 'FREE_SHIPPING' ? [] : raw.categoryIds || [];
      o.giftVariantIds = type === 'FREE_GIFT' ? raw.giftVariantIds || [] : [];
      return o;
    },
  }), [t, locale, money, date, cats]);
  return <Crud cfg={cfg} />;
}
