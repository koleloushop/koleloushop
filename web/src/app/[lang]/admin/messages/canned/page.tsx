'use client';
import { useMemo } from 'react';
import { useI18n } from '@/lib/i18n';
import { Crud, type CrudConfig } from '@/components/admin/Crud';
import { pick } from '@/lib/admin';

export default function CannedPage() {
  const { t, locale } = useI18n();
  const cfg: CrudConfig = useMemo(() => ({
    title: t('adm.canned.title'), sub: t('adm.canned.sub'), path: '/admin/messages/canned', perm: 'messages.manage', update: 'PUT', paged: false, search: false, wide: true,
    cols: [
      { key: 'title', label: t('adm.canned.name'), render: (r) => <b>{String(r.title)}</b> },
      { key: 'body', label: t('adm.canned.text'), hideMobile: true, render: (r) => <span className="muted small">{pick(r.body, locale).slice(0, 90)}</span> },
    ],
    fields: [
      { key: 'title', label: t('adm.canned.name'), required: true },
      { key: 'body', label: t('adm.canned.text'), type: 'i18n-area', required: true, hint: t('adm.canned.hint') },
    ],
  }), [t, locale]);
  return <Crud cfg={cfg} />;
}
