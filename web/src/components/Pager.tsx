import Link from 'next/link';
import { Icon } from './Icon';

/** Pagination par liens (adresse partageable, indexable). */
export function Pager({ page, pages, basePath, params, label }: { page: number; pages: number; basePath: string; params: Record<string, string | undefined>; label: (key: string) => string }) {
  if (pages <= 1) return null;
  const href = (n: number) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v && k !== 'page') qs.set(k, v);
    if (n > 1) qs.set('page', String(n));
    const s = qs.toString();
    return `${basePath}${s ? `?${s}` : ''}`;
  };
  return (
    <nav className="pager" aria-label="Pagination">
      {page > 1 ? <Link className="btn btn-ghost btn-sm" href={href(page - 1)}><Icon name="back" size={16} />{label('common.previous')}</Link> : <span />}
      <span className="muted small">{page} / {pages}</span>
      {page < pages ? <Link className="btn btn-ghost btn-sm" href={href(page + 1)}>{label('common.next')}<Icon name="chev" size={16} /></Link> : <span />}
    </nav>
  );
}
