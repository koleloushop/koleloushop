'use client';
import { useI18n } from '@/lib/i18n';
import { Icon } from './Icon';

/** Pagination par état (espaces connectés : compte et administration). */
export function StatePager({ page, pages, onChange }: { page: number; pages: number; onChange: (n: number) => void }) {
  const { t } = useI18n();
  if (pages <= 1) return null;
  return (
    <nav className="pager" aria-label="Pagination">
      <button className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => onChange(page - 1)}><Icon name="back" size={16} />{t('common.previous')}</button>
      <span className="muted small">{page} / {pages}</span>
      <button className="btn btn-ghost btn-sm" disabled={page >= pages} onClick={() => onChange(page + 1)}>{t('common.next')}<Icon name="chev" size={16} /></button>
    </nav>
  );
}
