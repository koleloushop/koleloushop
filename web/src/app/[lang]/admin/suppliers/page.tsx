'use client';
import { useMemo } from 'react';
import { useI18n } from '@/lib/i18n';
import { Crud, type CrudConfig } from '@/components/admin/Crud';

export default function SuppliersPage() {
  const { t } = useI18n();
  const cfg: CrudConfig = useMemo(() => ({
    title: t('adm.suppliers.title'), sub: t('adm.suppliers.sub'), path: '/admin/inventory/suppliers', perm: 'inventory.write', update: 'PATCH', paged: false,
    cols: [
      { key: 'name', label: t('adm.name'), render: (r) => <b>{String(r.name)}</b> },
      { key: 'email', label: t('adm.email'), hideMobile: true },
      { key: 'phone', label: t('adm.phone') },
    ],
    fields: [
      { key: 'name', label: t('adm.name'), required: true },
      { key: 'email', label: t('adm.email'), type: 'email' },
      { key: 'phone', label: t('adm.phone') },
      { key: 'notes', label: t('adm.notes'), type: 'textarea' },
    ],
  }), [t]);
  return <Crud cfg={cfg} />;
}
