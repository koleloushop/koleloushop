'use client';
import { useEffect, useMemo, useState } from 'react';
import { get } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { Crud, type CrudConfig, type Row } from '@/components/admin/Crud';
import { ActiveBadge, Dot } from '@/components/admin/cells';
import { fromTr, toTr, trName } from '@/lib/admin-tr';

export default function CategoriesPage() {
  const { t, locale } = useI18n();
  const [all, setAll] = useState<Row[]>([]);
  useEffect(() => { get<Row[]>('/admin/catalog/categories').then(setAll).catch(() => undefined); }, []);
  const cfg: CrudConfig = useMemo(() => ({
    title: t('adm.categories.title'), sub: t('adm.categories.sub'), path: '/admin/catalog/categories', perm: 'catalog.write', update: 'PATCH', search: false, paged: false,
    cols: [
      { key: 'name', label: t('adm.name'), render: (r) => <span style={{ paddingLeft: r.parentId ? 18 : 0 }}>{r.parentId ? '↳ ' : ''}<b>{trName(r, locale)}</b></span> },
      { key: 'parent', label: t('adm.categories.parent'), hideMobile: true, render: (r) => { const p = all.find((x) => x.id === r.parentId); return p ? trName(p, locale) : '—'; } },
      { key: 'color', label: t('adm.color'), hideMobile: true, render: (r) => <Dot color={r.color} /> },
      { key: 'n', label: t('adm.products.title'), render: (r) => String((r._count as { products?: number } | undefined)?.products ?? 0) },
      { key: 'active', label: t('adm.status'), render: (r) => <ActiveBadge on={r.isActive} yes={t('adm.active')} no={t('adm.inactive')} /> },
    ],
    fields: [
      { key: 'name', label: t('adm.name'), type: 'i18n', required: true },
      { key: 'description', label: t('adm.description'), type: 'i18n-area' },
      { key: 'parentId', help: 'catParent', label: t('adm.categories.parent'), type: 'select', options: [{ value: '', label: t('adm.categories.root') }, ...all.filter((c) => !c.parentId).map((c) => ({ value: c.id, label: trName(c, locale) }))] },
      { key: 'imageUrl', label: t('adm.image'), type: 'image' },
      { key: 'color', label: t('adm.color'), type: 'color' },
      { key: 'position', label: t('adm.position'), type: 'number' },
      { key: 'startsAt', label: t('adm.startsAt'), type: 'datetime', hint: t('adm.optional') },
      { key: 'endsAt', label: t('adm.endsAt'), type: 'datetime', hint: t('adm.optional') },
      { key: 'isActive', label: t('adm.active'), type: 'switch' },
    ],
    defaults: { isActive: true },
    prepare: (r) => fromTr(r, ['name', 'description']),
    beforeSave: (b) => { const o = toTr(b, ['name', 'description']); o.parentId = b.parentId || null; return o; },
  }), [t, locale, all]);
  return <Crud cfg={cfg} />;
}
