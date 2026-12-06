'use client';
import { useEffect, useRef, useState } from 'react';
import { get } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useDebounced, pick } from '@/lib/admin';
import { Icon } from '../Icon';

interface Hit { id: string; label: string; sub?: string }
type Mode = 'products' | 'variants';

/** Sélecteur de produits (ou de déclinaisons) avec recherche : retient les identifiants, affiche les noms. */
export function EntityPicker({ mode, value, onChange, max }: { mode: Mode; value: string[]; onChange: (v: string[]) => void; max?: number }) {
  const { t, locale } = useI18n();
  const [q, setQ] = useState('');
  const dq = useDebounced(q, 300);
  const [hits, setHits] = useState<Hit[]>([]);
  const names = useRef<Record<string, Hit>>({});
  const [, force] = useState(0);

  // Noms des éléments déjà choisis.
  useEffect(() => {
    const missing = value.filter((id) => !names.current[id]);
    if (!missing.length) return;
    let dead = false;
    (async () => {
      if (mode === 'products') {
        await Promise.all(missing.map(async (id) => { try { const p = await get<{ id: string; translations: Record<string, unknown>[] }>(`/admin/products/${id}`); names.current[id] = { id, label: pick(p.translations, locale) }; } catch { names.current[id] = { id, label: id.slice(-6) }; } }));
      } else {
        try { const r = await get<{ items: { variantId: string; name: string; sku: string }[] }>('/admin/inventory', { limit: 200 }); for (const v of r.items) names.current[v.variantId] = { id: v.variantId, label: v.name, sub: v.sku }; } catch { /* noms facultatifs */ }
        for (const id of missing) if (!names.current[id]) names.current[id] = { id, label: id.slice(-6) };
      }
      if (!dead) force((n) => n + 1);
    })();
    return () => { dead = true; };
  }, [value, mode, locale]);

  // Recherche.
  useEffect(() => {
    if (dq.trim().length < 2) { setHits([]); return; }
    let dead = false;
    (async () => {
      try {
        if (mode === 'products') {
          const r = await get<{ items: { id: string; translations: Record<string, unknown>[] }[] }>('/admin/products', { q: dq, limit: 8 });
          if (!dead) setHits(r.items.map((p) => ({ id: p.id, label: pick(p.translations, locale) })));
        } else {
          const r = await get<{ items: { variantId: string; name: string; sku: string }[] }>('/admin/inventory', { q: dq, limit: 8 });
          if (!dead) setHits(r.items.map((v) => ({ id: v.variantId, label: v.name, sub: v.sku })));
        }
      } catch { if (!dead) setHits([]); }
    })();
    return () => { dead = true; };
  }, [dq, mode, locale]);

  const add = (h: Hit) => { names.current[h.id] = h; if (!value.includes(h.id) && (!max || value.length < max)) onChange([...value, h.id]); setQ(''); setHits([]); };
  return (
    <div className="col" style={{ gap: 8 }}>
      {value.length > 0 && <div className="adm-tags">{value.map((id) => { const n = names.current[id]; return <span key={id} className="badge badge-primary">{n?.label || '…'}{n?.sub ? ` · ${n.sub}` : ''}<button type="button" onClick={() => onChange(value.filter((x) => x !== id))} aria-label="×"><Icon name="x" size={11} stroke={2.6} /></button></span>; })}</div>}
      <div style={{ position: 'relative' }}>
        <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t(mode === 'products' ? 'adm.pick.products' : 'adm.pick.variants')} />
        {hits.length > 0 && (
          <div className="card" style={{ position: 'absolute', zIndex: 20, left: 0, right: 0, top: '100%', marginTop: 4, padding: 6, maxHeight: 260, overflow: 'auto' }}>
            {hits.map((h) => <button type="button" key={h.id} className="btn btn-ghost btn-block" style={{ justifyContent: 'flex-start', textAlign: 'left' }} onClick={() => add(h)}><span style={{ minWidth: 0 }}>{h.label}{h.sub && <small className="muted"> · {h.sub}</small>}</span></button>)}
          </div>
        )}
      </div>
    </div>
  );
}
