'use client';
import { useMemo } from 'react';
import { useI18n } from '@/lib/i18n';
import { Crud, type CrudConfig } from '@/components/admin/Crud';
import { fileUrl } from '@/lib/format';

export default function BrandsPage() {
  const { t } = useI18n();
  const cfg: CrudConfig = useMemo(() => ({
    title: t('adm.brands.title'), sub: t('adm.brands.sub'), path: '/admin/catalog/brands', perm: 'catalog.write', update: 'PATCH', paged: false, search: false,
    cols: [
      { key: 'logo', label: t('adm.image'), render: (r) => (r.logoUrl ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={fileUrl(String(r.logoUrl)) || ''} alt="" style={{ height: 34, borderRadius: 8 }} /> : '—') },
      { key: 'name', label: t('adm.name'), render: (r) => <b>{String(r.name)}</b> },
    ],
    fields: [
      { key: 'name', label: t('adm.name'), required: true },
      { key: 'logoUrl', label: t('adm.brands.logo'), type: 'image' },
    ],
    beforeSave: (b) => ({ ...b, logoUrl: b.logoUrl ?? undefined }),
  }), [t]);
  return <Crud cfg={cfg} />;
}
