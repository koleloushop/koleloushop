'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { get } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useDebounced } from '@/lib/admin';
import { Icon } from '../Icon';

interface Res { orders: { id: string; number: string; email?: string }[]; products: { id: string; name: string }[]; customers: { id: string; email: string; firstName?: string; lastName?: string }[] }

/** Recherche globale : commandes, produits, clients. */
export function AdminSearch() {
  const { t, href } = useI18n();
  const [q, setQ] = useState('');
  const dq = useDebounced(q, 300);
  const [res, setRes] = useState<Res | null>(null);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const inp = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (dq.trim().length < 2) { setRes(null); return; }
    let alive = true;
    void get<Res>('/admin/search', { q: dq.trim() }).then((r) => { if (alive) setRes(r); }).catch(() => undefined);
    return () => { alive = false; };
  }, [dq]);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const none = res && !res.orders.length && !res.products.length && !res.customers.length;
  const done = () => { setOpen(false); setQ(''); };
  return (
    <div className="adm-gsearch" ref={box} onClick={() => inp.current?.focus()}>
      <Icon name="search" size={18} />
      <input ref={inp} value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} placeholder={t('adm.globalSearch')} aria-label={t('adm.globalSearch')} />
      {open && res && (
        <div className="adm-results card pop-in">
          {none && <div className="muted small" style={{ padding: 12 }}>{t('adm.noResult')}</div>}
          {res.orders.length > 0 && <div><div className="adm-group-title">{t('adm.n.orders')}</div>{res.orders.map((o) => <Link key={o.id} onClick={done} className="adm-hit" href={href(`/admin/orders/${o.id}`)}><Icon name="bag" size={16} /><b>{o.number}</b><span className="muted xs truncate">{o.email}</span></Link>)}</div>}
          {res.products.length > 0 && <div><div className="adm-group-title">{t('adm.n.products')}</div>{res.products.map((p) => <Link key={p.id} onClick={done} className="adm-hit" href={href(`/admin/products/${p.id}`)}><Icon name="tag" size={16} /><span className="truncate">{p.name}</span></Link>)}</div>}
          {res.customers.length > 0 && <div><div className="adm-group-title">{t('adm.n.customers')}</div>{res.customers.map((c) => <Link key={c.id} onClick={done} className="adm-hit" href={href(`/admin/customers/${c.id}`)}><Icon name="user" size={16} /><b>{[c.firstName, c.lastName].filter(Boolean).join(' ') || c.email}</b><span className="muted xs truncate">{c.email}</span></Link>)}</div>}
        </div>
      )}
    </div>
  );
}
