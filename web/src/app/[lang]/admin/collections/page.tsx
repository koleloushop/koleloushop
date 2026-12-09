'use client';
import { useMemo } from 'react';
import { useI18n } from '@/lib/i18n';
import { Crud, type CrudConfig } from '@/components/admin/Crud';
import { ActiveBadge, Dot } from '@/components/admin/cells';
import { fromTr, toTr, trName } from '@/lib/admin-tr';
import { fromCents, toCents } from '@/lib/admin';

export default function CollectionsPage() {
  const { t, locale } = useI18n();
  const cfg: CrudConfig = useMemo(() => ({
    title: t('adm.collections.title'), sub: t('adm.collections.sub'), path: '/admin/catalog/collections', perm: 'catalog.write', update: 'PATCH', paged: false, wide: true,
    cols: [
      { key: 'name', label: t('adm.name'), render: (r) => <b>{trName(r, locale)}</b> },
      { key: 'type', label: t('adm.type'), render: (r) => <span className="badge badge-primary">{t(`adm.collections.type.${r.type}`)}</span> },
      { key: 'home', label: t('adm.collections.home'), hideMobile: true, render: (r) => (r.showOnHome ? '✓' : '—') },
      { key: 'color', label: t('adm.color'), hideMobile: true, render: (r) => <Dot color={r.color} /> },
      { key: 'active', label: t('adm.status'), render: (r) => <ActiveBadge on={r.isActive} yes={t('adm.active')} no={t('adm.inactive')} /> },
    ],
    fields: [
      { key: 'name', label: t('adm.name'), type: 'i18n', required: true },
      { key: 'description', label: t('adm.description'), type: 'i18n-area' },
      { key: 'type', help: 'collType', label: t('adm.type'), type: 'select', options: [{ value: 'MANUAL', label: t('adm.collections.type.MANUAL') }, { value: 'AUTOMATIC', label: t('adm.collections.type.AUTOMATIC') }] },
      { key: 'productIds', label: t('adm.products.title'), type: 'products', when: (v) => v.type === 'MANUAL' },
      { key: 'rNewer', help: 'collRules', label: t('adm.collections.rule.newer'), type: 'number', min: 0, hint: t('adm.collections.rule.newerHint'), when: (v) => v.type === 'AUTOMATIC' },
      { key: 'rUnder', label: t('adm.collections.rule.under'), type: 'money', when: (v) => v.type === 'AUTOMATIC' },
      { key: 'rSale', label: t('adm.collections.rule.sale'), type: 'switch', when: (v) => v.type === 'AUTOMATIC' },
      { key: 'rFeatured', label: t('adm.collections.rule.featured'), type: 'switch', when: (v) => v.type === 'AUTOMATIC' },
      { key: 'imageUrl', label: t('adm.image'), type: 'image' },
      { key: 'color', label: t('adm.color'), type: 'color' },
      { key: 'position', label: t('adm.position'), type: 'number' },
      { key: 'startsAt', label: t('adm.startsAt'), type: 'datetime', hint: t('adm.optional') },
      { key: 'endsAt', label: t('adm.endsAt'), type: 'datetime', hint: t('adm.optional') },
      { key: 'showOnHome', label: t('adm.collections.home'), type: 'switch' },
      { key: 'isActive', label: t('adm.active'), type: 'switch' },
    ],
    defaults: { isActive: true, type: 'MANUAL', showOnHome: true },
    prepare: (r) => {
      const rules = (r.rules || {}) as Record<string, unknown>;
      const prods = ((r.products as { productId?: string; id?: string }[]) || []).map((p) => p.productId || p.id).filter(Boolean);
      return { ...fromTr(r, ['name', 'description']), productIds: prods, rNewer: rules.newerThanDays ?? '', rUnder: rules.priceUnderCents ? fromCents(Number(rules.priceUnderCents)) : '', rSale: !!rules.onSale, rFeatured: !!rules.featured } as typeof r;
    },
    beforeSave: (b, raw) => {
      const o = toTr(b, ['name', 'description']);
      const rules: Record<string, unknown> = {};
      if (raw.type === 'AUTOMATIC') {
        if (raw.rNewer) rules.newerThanDays = Number(raw.rNewer);
        if (raw.rUnder) rules.priceUnderCents = toCents(raw.rUnder as string);
        if (raw.rSale) rules.onSale = true;
        if (raw.rFeatured) rules.featured = true;
      }
      for (const k of ['rNewer', 'rUnder', 'rSale', 'rFeatured']) delete o[k];
      o.rules = rules;
      if (raw.type !== 'MANUAL') delete o.productIds;
      return o;
    },
  }), [t, locale]);
  return <Crud cfg={cfg} />;
}
