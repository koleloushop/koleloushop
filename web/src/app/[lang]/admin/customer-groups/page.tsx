'use client';
import { useMemo } from 'react';
import { useI18n } from '@/lib/i18n';
import { Crud, type CrudConfig } from '@/components/admin/Crud';

export default function GroupsPage() {
  const { t } = useI18n();
  const cfg: CrudConfig = useMemo(() => ({
    title: t('adm.groups.title'), sub: t('adm.groups.sub'), path: '/admin/customers/groups', perm: 'customers.write', paged: false, search: false, noEdit: true,
    cols: [{ key: 'name', label: t('adm.name'), render: (r) => <b>{String(r.name)}</b> }],
    fields: [{ key: 'name', label: t('adm.name'), required: true }],
  }), [t]);
  return <Crud cfg={cfg} />;
}
