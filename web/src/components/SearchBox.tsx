'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { get } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { Icon } from './Icon';
import { ProductArt } from './ProductArt';
import { Pic } from './Pic';
import type { ProductCard } from '@/lib/types';

interface Suggest { products: ProductCard[]; categories: { name: string; slug: string }[] }

export function SearchBox({ autoFocus, onDone }: { autoFocus?: boolean; onDone?: () => void }) {
  const { t, href, money } = useI18n();
  const router = useRouter();
  const [q, setQ] = useState('');
  const [data, setData] = useState<Suggest | null>(null);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setData(null); return; }
    const ctl = new AbortController();
    const id = setTimeout(async () => {
      try { setData(await get<Suggest>('/search/suggest', { q: term }, { signal: ctl.signal, auth: false })); } catch { /* requête annulée */ }
    }, 180);
    return () => { clearTimeout(id); ctl.abort(); };
  }, [q]);

  useEffect(() => {
    const out = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', out);
    return () => document.removeEventListener('mousedown', out);
  }, []);

  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const term = q.trim();
    if (!term) return;
    setOpen(false);
    router.push(`${href('/search')}?q=${encodeURIComponent(term)}`);
    onDone?.();
  };
  const done = () => { setOpen(false); setQ(''); onDone?.(); };

  return (
    <div ref={box} className="searchbox">
      <form onSubmit={submit} role="search">
        <Icon name="search" size={20} className="ico" />
        <input
          type="search" value={q} autoFocus={autoFocus} placeholder={t('search.placeholder')} aria-label={t('nav.search')}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} enterKeyHint="search" autoComplete="off"
        />
        {q && <button type="button" className="clear" aria-label={t('common.cancel')} onClick={() => { setQ(''); setData(null); }}><Icon name="x" size={16} /></button>}
      </form>
      {open && q.trim().length >= 2 && data && (
        <div className="suggest">
          {data.categories.length > 0 && <h4>{t('nav.departments')}</h4>}
          {data.categories.map((c) => (
            <Link key={c.slug} href={href(`/c/${c.slug}`)} onClick={done}><Icon name="grid" size={18} /><span className="t">{c.name}</span></Link>
          ))}
          {data.products.length > 0 && <h4>{t('search.products')}</h4>}
          {data.products.map((p) => (
            <Link key={p.id} href={href(`/products/${p.slug}`)} onClick={done}>
              <span className="thumb" style={{ width: 44, height: 44 }}>{p.image ? <Pic image={p.image} sizes="44px" /> : <ProductArt name={p.name} id={p.id} />}</span>
              <span className="grow"><div className="t truncate">{p.name}</div><div className="s">{money(p.priceCents)}</div></span>
            </Link>
          ))}
          {!data.products.length && !data.categories.length && <div className="empty small">{t('search.noResults', { query: q.trim() })}</div>}
          {(data.products.length > 0 || data.categories.length > 0) && <button type="button" onClick={() => submit()}><Icon name="search" size={18} /><span className="t">{t('search.seeAll', { query: q.trim() })}</span></button>}
        </div>
      )}
    </div>
  );
}
