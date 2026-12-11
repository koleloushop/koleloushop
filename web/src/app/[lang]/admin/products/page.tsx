'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { api, download, errorText, get, post } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { useToast } from '@/lib/toast';
import { compressImage } from '@/lib/compress-image';
import { pick, useAdminList } from '@/lib/admin';
import { fileUrl } from '@/lib/format';
import { Icon } from '@/components/Icon';
import { Modal } from '@/components/Modal';
import { DataTable, PageHead, StatePager, StatusBadge, Toolbar, useSearch } from '@/components/admin/ui';

interface Img { url: string; variants?: { format: string; width: number; url?: string; key: string }[] }
interface Row { id: string; status: string; isFeatured: boolean; minPriceCents: number; translations: { locale: string; name: string }[]; variants: { id: string; stock: number; reserved: number; sku: string; trackStock: boolean; isActive: boolean }[]; media: { media: Img }[]; deletedAt: string | null }
interface Cat { id: string; parentId: string | null; translations: { locale: string; name: string }[] }

const STATUSES = ['', 'PUBLISHED', 'DRAFT', 'SCHEDULED', 'ARCHIVED'];

/** Miniature d'une photo : variante webp la plus proche de 300 px (sinon l'adresse principale). */
export const thumbOf = (m?: Img | null): string | null => {
  if (!m) return null;
  const v = (m.variants || []).filter((x) => x.format === 'webp').sort((a, b) => a.width - b.width).find((x) => x.width >= 300);
  return fileUrl(v?.url || m.url);
};

export default function ProductsAdmin() {
  const { t, locale, href, money } = useI18n();
  const { can } = useSession();
  const toast = useToast();
  const router = useRouter();
  const [q, dq, setQ] = useSearch();
  const [status, setStatus] = useState('');
  const [trash, setTrash] = useState(false);
  const [categoryId, setCategoryId] = useState('');
  const [cats, setCats] = useState<Cat[]>([]);
  const [sel, setSel] = useState<string[]>([]);
  const [express, setExpress] = useState(false);
  const [imp, setImp] = useState<{ total: number; created: number; updated: number; errors: { line: number; message: string }[]; dryRun: boolean } | null>(null);
  const [impOpen, setImpOpen] = useState(false);
  const [pct, setPct] = useState('');
  const { data, page, setPage, reload } = useAdminList<Row>('/admin/products', { q: dq, status: status || undefined, trash: trash ? 1 : undefined, categoryId: categoryId || undefined });
  useEffect(() => { void get<Cat[]>('/admin/catalog/categories').then(setCats).catch(() => undefined); }, []);
  // Lien « Ajout express » de la barre admin : /admin/products?express=1
  useEffect(() => { if (new URLSearchParams(window.location.search).get('express') === '1') setExpress(true); }, []);
  const writer = can('catalog.write');

  const bulk = async (action: string, extra: Record<string, unknown> = {}) => {
    try {
      const r = await post<{ failed?: { id: string }[] }>('/admin/products/bulk', { ids: sel, action, ...extra });
      toast.ok(r.failed?.length ? t('adm.products.bulkPartial', { n: r.failed.length }) : t('common.saved'));
      setSel([]); void reload();
    } catch (e) { toast.error(errorText(e)); }
  };
  const doImport = async (file: File | undefined, dryRun: boolean) => {
    if (!file) return;
    try { const form = new FormData(); form.append('file', file); setImp(await api('/admin/products/import', { method: 'POST', form, query: { dryRun: dryRun ? 1 : undefined } })); if (!dryRun) void reload(); } catch (e) { toast.error(errorText(e)); }
  };
  const fileRef = useRef<File | undefined>(undefined);
  const stockOf = (r: Row) => r.variants.filter((v) => v.trackStock && v.isActive).reduce((n, v) => n + Math.max(0, v.stock - v.reserved), 0);

  return (
    <div className="stack">
      <PageHead title={t('adm.n.products')} sub={data ? t('adm.products.count', { n: data.total }) : undefined} actions={writer && <>
        <button className="btn btn-ghost btn-sm hide-mobile" onClick={() => { setImp(null); setImpOpen(true); }}><Icon name="upload" size={16} />{t('adm.import')}</button>
        <button className="btn btn-ghost btn-sm hide-mobile" onClick={() => download('/admin/products/export', 'products.csv', { format: 'csv' }).catch((e) => toast.error(errorText(e)))}><Icon name="download" size={16} />{t('adm.export')}</button>
        <button className="btn btn-soft btn-sm" onClick={() => setExpress(true)}><Icon name="sparkles" size={16} />{t('adm.products.express')}</button>
        <button className="btn btn-sm" onClick={() => router.push(href('/admin/products/new'))}><Icon name="plus" size={16} />{t('adm.add')}</button>
      </>} />
      <Toolbar q={q} onQ={setQ} placeholder={t('adm.products.search')}>
        <select className="select" style={{ width: 'auto', minHeight: 46 }} value={categoryId} onChange={(e) => setCategoryId(e.target.value)} aria-label={t('adm.n.categories')}>
          <option value="">{t('adm.products.allCategories')}</option>
          {cats.map((c) => <option key={c.id} value={c.id}>{c.parentId ? '— ' : ''}{pick(c.translations, locale)}</option>)}
        </select>
        <button className={`chip ${trash ? 'active' : ''}`} onClick={() => setTrash(!trash)}><Icon name="trash" size={14} />{t('adm.trash')}</button>
      </Toolbar>
      <div className="chips">{STATUSES.map((s) => <button key={s} className={`chip ${status === s ? 'active' : ''}`} onClick={() => setStatus(s)}>{s ? t(`adm.pstatus.${s}`) : t('adm.all')}</button>)}</div>

      {sel.length > 0 && writer && (
        <div className="card row-wrap rise" style={{ position: 'sticky', top: 66, zIndex: 20 }}>
          <b className="small">{t('adm.selected', { n: sel.length })}</b>
          {trash ? <button className="btn btn-sm" onClick={() => bulk('restore')}>{t('adm.restore')}</button> : <>
            <button className="btn btn-soft btn-sm" onClick={() => bulk('publish')}>{t('adm.pstatus.PUBLISHED')}</button>
            <button className="btn btn-ghost btn-sm" onClick={() => bulk('draft')}>{t('adm.pstatus.DRAFT')}</button>
            <button className="btn btn-ghost btn-sm" onClick={() => bulk('archive')}>{t('adm.pstatus.ARCHIVED')}</button>
            <button className="btn btn-ghost btn-sm" onClick={() => bulk('feature')}><Icon name="star" size={14} />{t('adm.products.feature')}</button>
            <span className="row" style={{ gap: 6 }}><input className="input" style={{ width: 84, minHeight: 36 }} type="number" placeholder="±%" value={pct} onChange={(e) => setPct(e.target.value)} /><button className="btn btn-ghost btn-sm" disabled={!pct} onClick={() => bulk('pricePercent', { percent: Number(pct) })}>{t('adm.products.priceChange')}</button></span>
            <button className="btn btn-danger-soft btn-sm" onClick={() => bulk('trash')}><Icon name="trash" size={14} />{t('adm.trash')}</button>
          </>}
        </div>
      )}

      <DataTable<Row> rows={data?.items || null} onRow={(r) => router.push(href(`/admin/products/${r.id}`))} cols={[
        { key: 'sel', label: '', render: (r) => <input type="checkbox" checked={sel.includes(r.id)} onClick={(e) => e.stopPropagation()} onChange={() => setSel((s) => (s.includes(r.id) ? s.filter((x) => x !== r.id) : [...s, r.id]))} aria-label="select" style={{ width: 18, height: 18, accentColor: 'var(--primary)' }} /> },
        { key: 'name', label: t('adm.products.name'), render: (r) => { const src = thumbOf(r.media[0]?.media); return <span className="row"><span className="thumb" style={{ width: 44, height: 44, borderRadius: 10 }}>{src ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={src} alt="" loading="lazy" /> : <Icon name="image" size={18} />}</span><b style={{ textAlign: 'left' }}>{pick(r.translations, locale) || '—'}{r.isFeatured && <Icon name="star" size={13} style={{ marginLeft: 6, color: 'var(--gold)' }} />}</b></span>; } },
        { key: 'status', label: t('adm.status'), render: (r) => <StatusBadge status={r.status} map={{}} /> },
        { key: 'stock', label: t('adm.products.stock'), render: (r) => { const n = stockOf(r); return <span className={`badge ${n <= 0 ? 'badge-danger' : n <= 5 ? 'badge-warn' : 'badge-ok'}`}>{n}</span>; } },
        { key: 'price', label: t('adm.products.price'), align: 'right', render: (r) => <b>{money(r.minPriceCents)}{r.variants.length > 1 ? '+' : ''}</b> },
      ]} />
      {data && <StatePager page={page} pages={data.pages} onChange={setPage} />}

      <ExpressModal open={express} onClose={() => setExpress(false)} onCreated={(id) => router.push(href(`/admin/products/${id}`))} />
      <Modal open={impOpen} onClose={() => setImpOpen(false)} title={t('adm.import')}>
        <div className="stack">
          <p className="muted small">{t('adm.products.importHelp')}</p>
          <input type="file" accept=".csv,.xlsx" className="input" style={{ paddingTop: 10 }} onChange={(e) => { fileRef.current = e.target.files?.[0]; setImp(null); }} />
          <div className="row-wrap"><button className="btn btn-soft btn-sm" onClick={() => void doImport(fileRef.current, true)}>{t('adm.products.dryRun')}</button><button className="btn btn-sm" onClick={() => void doImport(fileRef.current, false)}>{t('adm.import')}</button></div>
          {imp && <div className={`alert ${imp.errors.length ? 'alert-warn' : 'alert-ok'}`} style={{ flexDirection: 'column' }}><b>{imp.dryRun ? t('adm.products.dryDone') : t('adm.products.importDone')} : {imp.created} {t('adm.created')} · {imp.updated} {t('adm.updated')} / {imp.total}</b>{imp.errors.slice(0, 20).map((x) => <span key={x.line} className="small">{t('adm.line', { n: x.line })} : {x.message}</span>)}</div>}
        </div>
      </Modal>
    </div>
  );
}

/** Ajout express : une photo + quelques mots → brouillon trilingue proposé par l'assistant, à relire avant publication. */
function ExpressModal({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (id: string) => void }) {
  const { t } = useI18n();
  const toast = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [hint, setHint] = useState('');
  const [barcode, setBarcode] = useState('');
  const [busy, setBusy] = useState(false);
  const go = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      let mediaId: string | undefined;
      if (file) {
        const form = new FormData(); form.append('file', await compressImage(file));
        const m = await api<{ id: string }>('/admin/media', { method: 'POST', form, query: { auto: 1 } });
        mediaId = m.id;
        for (let i = 0; i < 20; i++) { const cur = await get<{ status: string }>(`/admin/media/${mediaId}`); if (cur.status === 'READY') break; await new Promise((r) => setTimeout(r, 1500)); }
      }
      const p = await post<{ id: string }>('/admin/ai/product-draft', { mediaId, hint: hint || undefined, barcode: barcode || undefined });
      toast.ok(t('adm.products.draftReady'));
      onCreated(p.id);
    } catch (err) { toast.error(errorText(err)); } finally { setBusy(false); }
  };
  return (
    <Modal open={open} onClose={onClose} title={t('adm.products.express')}>
      <form className="stack" onSubmit={go}>
        <p className="muted small">{t('adm.products.expressText')}</p>
        <label className="adm-drop"><Icon name="camera" size={30} /><div>{file ? file.name : t('adm.products.pickPhoto')}</div><input type="file" accept="image/*" capture="environment" hidden onChange={(e) => setFile(e.target.files?.[0] || null)} /></label>
        <div className="field"><label>{t('adm.products.hint')}</label><input className="input" value={hint} onChange={(e) => setHint(e.target.value)} maxLength={600} placeholder={t('adm.products.hintExample')} /></div>
        <div className="field"><label>{t('adm.products.barcode')}</label><input className="input" value={barcode} onChange={(e) => setBarcode(e.target.value)} inputMode="numeric" maxLength={40} /></div>
        <button className="btn btn-block" disabled={busy || (!file && !hint && !barcode)}>{busy ? <><span className="spinner" />{t('adm.products.working')}</> : <><Icon name="sparkles" size={17} />{t('adm.products.generate')}</>}</button>
      </form>
    </Modal>
  );
}
