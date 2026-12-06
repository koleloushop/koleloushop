'use client';
import { useI18n } from '@/lib/i18n';
import { AuditLog } from '@/components/admin/AuditLog';
import { PageHead } from '@/components/admin/ui';

export default function AuditPage() {
  const { t } = useI18n();
  return <div className="stack"><PageHead title={t('adm.team.audit')} sub={t('adm.team.auditSub')} /><AuditLog /></div>;
}
