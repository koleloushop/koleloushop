'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { del, get, patch, post, put, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/lib/toast';
import { useSession } from '@/lib/session';
import { pick } from '@/lib/admin';
import { trName } from '@/lib/admin-tr';
import { Icon } from '@/components/Icon';
import { ConfirmModal, Modal } from '@/components/Modal';
import { I18nInput, ImageField, TranslationsToggle } from '@/components/admin/form';
import { autoTranslate, contentLocales, translateRecords, type I18nMap } from '@/lib/content-locale';
import { VideoField } from '@/components/admin/VideoField';
import { RichText } from '@/components/admin/RichText';
import { EntityPicker } from '@/components/admin/Pickers';
import { DataTable, PageHead, StatusBadge, Tabs } from '@/components/admin/ui';
import Link from 'next/link';
import { VISUAL_SLOTS, slotImage } from '@/lib/visual-slots';

type Obj = Record<string, unknown>;
interface PageTr { locale: string; title: string; slug: string; body: string; seoTitle?: string | null; seoDescription?: string | null }
interface PageRow { id: string; key: string; type: string; status: string; publishAt: string | null; translations: PageTr[]; blocks: Block[] }
interface Block { id: string; type: string; position: number; isActive: boolean; config: Obj; content: Record<string, Obj>; startsAt?: string | null; endsAt?: string | null }
interface MenuItem { type: string; label: Record<string, string>; target: string }
interface Menu { id: string; key: string; items: MenuItem[] }
type Tab = 'pages' | 'home' | 'menus';

export default function ContentPage() {
  const { t, href } = useI18n();
  const [tab, setTab] = useState<Tab>('pages');
  return (
    <div className="stack">
      <PageHead title={t('adm.content.title')} sub={t('adm.content.sub')} actions={<Link className="btn btn-sm btn-soft" href={href('/admin/faq')}><Icon name="info" size={16} />{t('adm.faq.title')}</Link>} />
      <Tabs value={tab} onChange={setTab} items={[{ key: 'pages', label: t('adm.content.pages') }, { key: 'home', label: t('adm.content.home') }, { key: 'menus', label: t('adm.content.menus') }]} />
      {tab === 'pages' && <Pages />}
      {tab === 'home' && <Home />}
      {tab === 'menus' && <Menus />}
    </div>
  );
}

const slugify = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);

function Pages() {
  const { t, locale, languages, dateTime } = useI18n();
  const { can } = useSession();
  const toast = useToast();
  const canWrite = can('content.manage');
  const codes = languages.filter((l) => l.isActive).map((l) => l.code);
  const [rows, setRows] = useState<PageRow[] | null>(null);
  const [edit, setEdit] = useState<PageRow | 'new' | null>(null);
  const [drop, setDrop] = useState<PageRow | null>(null);
  const load = useCallback(() => { get<PageRow[]>('/admin/pages').then((r) => setRows(r.filter((p) => p.key !== 'home'))).catch((e) => toast.error(errorText(e))); }, [toast]);
  useEffect(() => { load(); }, [load]);
  const remove = async () => { if (!drop) return; try { await del(`/admin/pages/${drop.id}`); setDrop(null); load(); } catch (e) { toast.error(errorText(e)); setDrop(null); } };
  return (
    <div className="stack">
      {canWrite && <div className="spread"><span className="muted small">{t('adm.content.pagesSub')}</span><button className="btn btn-sm" onClick={() => setEdit('new')}><Icon name="plus" size={16} />{t('adm.content.addPage')}</button></div>}
      <DataTable<PageRow> rows={rows} onRow={canWrite ? setEdit : undefined} cols={[
        { key: 'title', label: t('adm.content.pageTitle'), render: (r) => <b>{trName(r as unknown as Obj, locale, 'title')}</b> },
        { key: 'key', label: t('adm.code'), hideMobile: true, render: (r) => <code className="small">{r.key}</code> },
        { key: 'status', label: t('adm.status'), render: (r) => <span>{<StatusBadge status={r.status} map={{ published: 'ok', draft: '', scheduled: 'info' }} />}{r.publishAt && r.status === 'scheduled' && <span className="muted xs" style={{ display: 'block' }}>{dateTime(r.publishAt)}</span>}</span> },
      ]} actions={canWrite ? (r) => <button className="btn btn-icon btn-sm btn-danger-soft" onClick={() => setDrop(r)} aria-label={t('common.delete')}><Icon name="trash" size={15} /></button> : undefined} />
      {edit && <PageForm page={edit === 'new' ? null : edit} codes={codes} onClose={() => setEdit(null)} onDone={() => { setEdit(null); load(); }} />}
      <ConfirmModal open={!!drop} onClose={() => setDrop(null)} onConfirm={remove} danger title={t('adm.deleteTitle')} text={t('adm.deleteText')} confirmLabel={t('common.delete')} />
    </div>
  );
}

function PageForm({ page, codes, onClose, onDone }: { page: PageRow | null; codes: string[]; onClose: () => void; onDone: () => void }) {
  const { t, languages } = useI18n();
  const toast = useToast();
  const { main, others } = contentLocales(languages);
  const [lang, setLang] = useState(main);
  const blankPage = (c: string): PageTr => ({ locale: c, title: '', slug: '', body: '', seoTitle: '', seoDescription: '' });
  const [tr, setTr] = useState<Record<string, PageTr>>(() => Object.fromEntries(codes.map((c) => [c, page?.translations.find((x) => x.locale === c) || blankPage(c)])));
  const initialTr = useRef(tr);
  const [status, setStatus] = useState(page?.status || 'draft');
  const [publishAt, setPublishAt] = useState(page?.publishAt ? new Date(new Date(page.publishAt).getTime() - new Date(page.publishAt).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '');
  const [busy, setBusy] = useState(false);
  const cur = tr[lang];
  const set = (patchTr: Partial<PageTr>) => setTr((x) => ({ ...x, [lang]: { ...x[lang], ...patchTr } }));
  const save = async () => {
    if (!tr[main]?.title.trim() && !Object.values(tr).some((x) => x.title.trim())) { toast.error(t('adm.content.titleRequired')); return; }
    setBusy(true);
    // Le français suffit : titre, texte et SEO sont traduits dans les autres langues.
    const full = await translateRecords(tr as unknown as Record<string, Obj>, initialTr.current as unknown as Record<string, Obj>, ['title', 'body', 'seoTitle', 'seoDescription'], main, others, (l) => blankPage(l) as unknown as Obj) as unknown as Record<string, PageTr>;
    setTr(full);
    const ordered = [full[main], ...others.map((l) => full[l])].filter(Boolean);
    const translations = ordered.filter((x) => x.title.trim()).map((x) => ({ locale: x.locale, title: x.title.trim(), slug: x.slug.trim() || slugify(x.title), body: x.body, seoTitle: x.seoTitle || undefined, seoDescription: x.seoDescription || undefined }));
    if (!translations.length) { toast.error(t('adm.content.titleRequired')); setBusy(false); return; }
    try {
      const body: Obj = { status, publishAt: status === 'scheduled' && publishAt ? new Date(publishAt).toISOString() : undefined, translations };
      if (page) await patch(`/admin/pages/${page.id}`, body); else await post('/admin/pages', { ...body, key: slugify(translations[0].title), type: 'custom' });
      toast.ok(t('common.saved')); onDone();
    } catch (e) { toast.error(errorText(e)); }
    setBusy(false);
  };
  return (
    <Modal open onClose={onClose} wide title={page ? t('common.edit') : t('adm.content.addPage')} footer={<><button className="btn btn-ghost" onClick={onClose}>{t('common.cancel')}</button><button className="btn" onClick={save} disabled={busy}>{busy ? <span className="spinner" /> : t('common.save')}</button></>}>
      <div className="stack">
        <TranslationsToggle lang={lang} onLang={setLang} isFilled={(l) => !!tr[l]?.title.trim()} />
        <label className="field"><span>{t('adm.content.pageTitle')}</span><input className="input" value={cur.title} onChange={(e) => set({ title: e.target.value })} /></label>
        <label className="field"><span>{t('adm.content.slug')}</span><input className="input" value={cur.slug} placeholder={slugify(cur.title)} onChange={(e) => set({ slug: slugify(e.target.value) })} /></label>
        <div className="field"><span>{t('adm.content.body')}</span><RichText key={lang} value={cur.body} onChange={(h) => set({ body: h })} minHeight={200} /></div>
        <details className="st-group"><summary><Icon name="search" size={18} /><span>{t('adm.content.seo')}</span><Icon name="down" size={16} className="st-caret" /></summary><div className="st-body">
          <input className="input" value={cur.seoTitle || ''} maxLength={70} placeholder={t('adm.content.seoTitle')} onChange={(e) => set({ seoTitle: e.target.value })} />
          <textarea className="textarea" rows={2} value={cur.seoDescription || ''} maxLength={160} placeholder={t('adm.content.seoDesc')} onChange={(e) => set({ seoDescription: e.target.value })} />
        </div></details>
        <div className="row-wrap">
          <select className="select" style={{ width: 'auto' }} value={status} onChange={(e) => setStatus(e.target.value)}>{['draft', 'published', 'scheduled'].map((s) => <option key={s} value={s}>{t(`adm.content.st.${s}`)}</option>)}</select>
          {status === 'scheduled' && <input className="input" style={{ width: 'auto' }} type="datetime-local" value={publishAt} onChange={(e) => setPublishAt(e.target.value)} />}
        </div>
      </div>
    </Modal>
  );
}

/* ───────── Accueil : blocs ───────── */
const BLOCKS: Record<string, { icon: string; content: string[]; area?: string[] }> = {
  hero: { icon: 'image', content: ['eyebrow', 'title', 'text', 'button'], area: ['text'] },
  categories: { icon: 'grid', content: ['title'] },
  showcase: { icon: 'image', content: ['title'] },
  lookbook: { icon: 'sparkles', content: ['title', 'text'], area: ['text'] },
  collection: { icon: 'layers', content: ['title'] },
  products: { icon: 'bag', content: ['title'] },
  banner: { icon: 'tag', content: ['title'] },
  video: { icon: 'video', content: ['title', 'text', 'button'], area: ['text'] },
  text: { icon: 'list', content: ['title', 'body'], area: ['body'] },
  promises: { icon: 'shield', content: ['title', 'items'], area: ['items'] },
  brands: { icon: 'star', content: ['title'] },
  newsletter: { icon: 'mail', content: ['title', 'text', 'button'], area: ['text'] },
};

function Home() {
  const { t, locale } = useI18n();
  const { can } = useSession();
  const toast = useToast();
  const canWrite = can('content.manage');
  const [page, setPage] = useState<PageRow | null>(null);
  const [edit, setEdit] = useState<Partial<Block> | null>(null);
  const [drop, setDrop] = useState<Block | null>(null);
  const load = useCallback(() => { get<PageRow[]>('/admin/pages').then((r) => setPage(r.find((p) => p.key === 'home') || null)).catch((e) => toast.error(errorText(e))); }, [toast]);
  useEffect(() => { load(); }, [load]);
  const blocks = useMemo(() => [...(page?.blocks || [])].sort((a, b) => a.position - b.position), [page]);
  const move = async (i: number, d: number) => { const ids = blocks.map((b) => b.id); const j = i + d; if (j < 0 || j >= ids.length) return; [ids[i], ids[j]] = [ids[j], ids[i]]; try { await put('/admin/blocks/order', { ids }); load(); } catch (e) { toast.error(errorText(e)); } };
  const toggle = async (b: Block) => { try { await put(`/admin/blocks/${b.id}`, { type: b.type, isActive: !b.isActive, config: b.config, content: b.content, position: b.position }); load(); } catch (e) { toast.error(errorText(e)); } };
  const remove = async () => { if (!drop) return; try { await del(`/admin/blocks/${drop.id}`); setDrop(null); load(); } catch (e) { toast.error(errorText(e)); setDrop(null); } };
  const title = (b: Block) => pick(Object.fromEntries(Object.entries(b.content || {}).map(([l, v]) => [l, (v as Obj).title])), locale) || t(`adm.block.${b.type}`);
  if (!page) return <div className="skeleton" style={{ height: 200, borderRadius: 18 }} />;
  return (
    <div className="stack">
      <div className="spread"><span className="muted small">{t('adm.content.homeSub')}</span>{canWrite && <button className="btn btn-sm" onClick={() => setEdit({ type: 'hero', isActive: true, config: {}, content: {} })}><Icon name="plus" size={16} />{t('adm.content.addBlock')}</button>}</div>
      <div className="stack" style={{ gap: 8 }}>
        {blocks.map((b, i) => (
          <div key={b.id} className="card block-row" style={{ opacity: b.isActive ? 1 : .55 }}>
            <span className="row block-row-main"><span className="fiche-icon"><Icon name={BLOCKS[b.type]?.icon || 'box'} size={18} /></span><span style={{ minWidth: 0 }}><b className="block-row-title">{title(b)}</b><span className="muted xs" style={{ display: 'block' }}>{t(`adm.block.${b.type}`)}</span></span></span>
            {canWrite && <span className="row block-row-tools">
              <button className="btn btn-icon btn-sm btn-ghost" disabled={i === 0} onClick={() => void move(i, -1)} aria-label="↑"><Icon name="up" size={15} /></button>
              <button className="btn btn-icon btn-sm btn-ghost" disabled={i === blocks.length - 1} onClick={() => void move(i, 1)} aria-label="↓"><Icon name="down" size={15} /></button>
              <label className="switch"><input type="checkbox" checked={b.isActive} onChange={() => void toggle(b)} /><span /></label>
              <button className="btn btn-icon btn-sm btn-soft" onClick={() => setEdit(b)} aria-label={t('common.edit')}><Icon name="pencil" size={15} /></button>
              <button className="btn btn-icon btn-sm btn-danger-soft" onClick={() => setDrop(b)} aria-label={t('common.delete')}><Icon name="trash" size={15} /></button>
            </span>}
          </div>
        ))}
        {!blocks.length && <div className="empty card"><Icon name="layers" size={54} /><p>{t('adm.empty')}</p></div>}
      </div>
      {edit && <BlockForm block={edit} pageId={page.id} onClose={() => setEdit(null)} onDone={() => { setEdit(null); load(); }} />}
      <ConfirmModal open={!!drop} onClose={() => setDrop(null)} onConfirm={remove} danger title={t('adm.deleteTitle')} text={t('adm.deleteText')} confirmLabel={t('common.delete')} />
    </div>
  );
}

function BlockForm({ block, pageId, onClose, onDone }: { block: Partial<Block>; pageId: string; onClose: () => void; onDone: () => void }) {
  const { t, locale, languages } = useI18n();
  const toast = useToast();
  const codes = languages.filter((l) => l.isActive).map((l) => l.code);
  const [type, setType] = useState(block.type || 'hero');
  const [cfg, setCfg] = useState<Obj>(block.config || {});
  const [active, setActive] = useState(block.isActive ?? true);
  const [content, setContent] = useState<Record<string, Obj>>(() => {
    const out: Record<string, Obj> = {};
    for (const c of codes) { const v = { ...((block.content?.[c] as Obj) || {}) }; if (Array.isArray(v.items)) v.items = (v.items as { title?: string; text?: string }[]).map((i) => `${i.title || ''} | ${i.text || ''}`).join('\n'); out[c] = v; }
    return out;
  });
  const { main, others } = contentLocales(languages);
  const [lang, setLang] = useState(main);
  const initialContent = useRef(content);
  const [collections, setCollections] = useState<Obj[]>([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => { get<Obj[]>('/admin/catalog/collections').then(setCollections).catch(() => undefined); }, []);
  const spec = BLOCKS[type];
  const setC = (k: string, v: string) => setContent((x) => ({ ...x, [lang]: { ...x[lang], [k]: v } }));
  const save = async () => {
    setBusy(true);
    try {
      // Textes saisis en français, traduits dans les autres langues (sauf corrections faites à la main).
      const full = await translateRecords<Obj>(content, initialContent.current, spec.content, main, others, () => ({}));
      setContent(full);
      const out: Record<string, Obj> = {};
      for (const c of codes) {
        const v: Obj = {}; for (const k of spec.content) { const raw = String(full[c]?.[k] ?? '').trim(); if (!raw) continue; v[k] = k === 'items' ? raw.split(/\n+/).map((l) => { const [a, ...b] = l.split('|'); return { title: a.trim(), text: b.join('|').trim() }; }).filter((i) => i.title) : raw; }
        if (Object.keys(v).length) out[c] = v;
      }
      const body = { type, isActive: active, config: cfg, content: out };
      if (block.id) await put(`/admin/blocks/${block.id}`, { ...body, position: block.position }); else await post(`/admin/pages/${pageId}/blocks`, body);
      toast.ok(t('common.saved')); onDone();
    } catch (e) { toast.error(errorText(e)); }
    setBusy(false);
  };
  const cur = content[lang] || {};
  return (
    <Modal open onClose={onClose} wide title={block.id ? t('common.edit') : t('adm.content.addBlock')} footer={<><button className="btn btn-ghost" onClick={onClose}>{t('common.cancel')}</button><button className="btn" onClick={save} disabled={busy}>{busy ? <span className="spinner" /> : t('common.save')}</button></>}>
      <div className="stack">
        {!block.id && <div className="adm-gallery" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))' }}>{Object.entries(BLOCKS).map(([k, v]) => <button key={k} className="card" style={{ padding: 10, display: 'grid', placeItems: 'center', gap: 4, borderColor: type === k ? 'var(--primary)' : undefined, background: type === k ? 'var(--tint)' : undefined }} onClick={() => { setType(k); setCfg({}); }}><Icon name={v.icon} size={22} /><small><b>{t(`adm.block.${k}`)}</b></small></button>)}</div>}
        <p className="muted small" style={{ margin: 0 }}>{t(`adm.block.${type}.hint`)}</p>
        <TranslationsToggle lang={lang} onLang={setLang} isFilled={(l) => spec.content.some((k) => String(content[l]?.[k] ?? '').trim())} />
        {spec.content.map((k) => (
          <label key={k} className="field"><span>{t(`adm.block.f.${k}`)}</span>
            {spec.area?.includes(k) ? <textarea className="textarea" rows={k === 'items' ? 5 : 3} value={String(cur[k] ?? '')} placeholder={k === 'items' ? t('adm.block.itemsHint') : undefined} onChange={(e) => setC(k, e.target.value)} /> : <input className="input" value={String(cur[k] ?? '')} onChange={(e) => setC(k, e.target.value)} />}
          </label>
        ))}
        {(type === 'hero' || type === 'banner') && <div className="field"><span>{type === 'hero' ? t('adm.slot.hero.main') : t('adm.image')}</span><ImageField value={String(cfg.imageUrl ?? '')} placeholder={type === 'hero' ? '/img/hero/beaute.webp' : undefined} size={1600} onChange={(v) => setCfg({ ...cfg, imageUrl: v })} /></div>}
        {(type === 'hero' || type === 'showcase' || type === 'lookbook') && (
          <fieldset className="slot-box">
            <legend>{t('adm.slot.title')}</legend>
            <p className="muted small" style={{ margin: '0 0 10px' }}>{t('adm.slot.hint')}</p>
            <div className="slot-grid">
              {VISUAL_SLOTS[type].map((sl) => (
                <div className="field" key={sl.key}><span>{t(sl.label)}</span>
                  <ImageField value={slotImage(cfg, sl.key)} placeholder={sl.image} size={type === 'hero' ? 1600 : 1000} onChange={(v) => { const images = { ...((cfg.images as Record<string, string>) || {}) }; if (v) images[sl.key] = v; else delete images[sl.key]; setCfg({ ...cfg, images }); }} />
                </div>
              ))}
            </div>
          </fieldset>
        )}
        {type === 'video' && <>
          <div className="field"><span>{t('adm.block.video.file')}</span><VideoField value={String(cfg.videoUrl ?? '')} poster={String(cfg.imageUrl ?? '') || null} onChange={(v) => setCfg({ ...cfg, videoUrl: v })} /></div>
          <div className="field"><span>{t('adm.block.video.cover')}</span><ImageField value={String(cfg.imageUrl ?? '')} size={1200} onChange={(v) => setCfg({ ...cfg, imageUrl: v })} /></div>
          <label className="field short"><span>{t('adm.block.video.format')}</span><select className="select" value={String(cfg.format ?? 'horizontal')} onChange={(e) => setCfg({ ...cfg, format: e.target.value })}>{['horizontal', 'vertical'].map((x) => <option key={x} value={x}>{t(`adm.block.video.${x}`)}</option>)}</select></label>
        </>}
        {(type === 'hero' || type === 'banner' || type === 'video') && <label className="field"><span>{t('adm.banners.link')}</span><input className="input" value={String(cfg.url ?? '')} placeholder="/c/cosmetics" onChange={(e) => setCfg({ ...cfg, url: e.target.value })} /></label>}
        {type === 'banner' && <label className="field"><span>{t('adm.banners.placement')}</span><select className="select" value={String(cfg.placement ?? 'home')} onChange={(e) => setCfg({ ...cfg, placement: e.target.value })}>{['home', 'category', 'cart'].map((x) => <option key={x} value={x}>{t(`adm.banners.place.${x}`)}</option>)}</select></label>}
        {type === 'collection' && <label className="field"><span>{t('adm.collections.title')}</span><select className="select" value={String(cfg.collectionKey ?? '')} onChange={(e) => setCfg({ ...cfg, collectionKey: e.target.value })}><option value="">—</option>{collections.map((c) => <option key={String(c.key)} value={String(c.key)}>{trName(c, locale)}</option>)}</select></label>}
        {type === 'products' && <>
          <label className="field"><span>{t('adm.block.source')}</span><select className="select" value={String(cfg.source ?? 'new')} onChange={(e) => setCfg({ ...cfg, source: e.target.value })}>{['new', 'best', 'featured', 'onSale', 'manual'].map((x) => <option key={x} value={x}>{t(`adm.block.src.${x}`)}</option>)}</select></label>
          {cfg.source === 'manual' && <div className="field"><span>{t('adm.products.title')}</span><EntityPicker mode="products" value={(cfg.productIds as string[]) || []} onChange={(v) => setCfg({ ...cfg, productIds: v })} /></div>}
        </>}
        {(type === 'collection' || type === 'products') && <label className="field"><span>{t('adm.block.limit')}</span><input className="input" type="number" min={2} max={24} value={Number(cfg.limit ?? 8)} onChange={(e) => setCfg({ ...cfg, limit: Number(e.target.value) })} /></label>}
        <label className="row small"><span className="switch"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /><span /></span>{t('adm.active')}</label>
      </div>
    </Modal>
  );
}

/* ───────── Menus ───────── */
function Menus() {
  const { t, locale, languages } = useI18n();
  const { can } = useSession();
  const toast = useToast();
  const canWrite = can('content.manage');
  const [menus, setMenus] = useState<Menu[] | null>(null);
  const [key, setKey] = useState('main');
  const [items, setItems] = useState<MenuItem[]>([]);
  const [cats, setCats] = useState<Obj[]>([]);
  const [cols, setCols] = useState<Obj[]>([]);
  const [pages, setPages] = useState<PageRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    get<Menu[]>('/admin/menus').then((m) => { setMenus(m); const f = m.find((x) => x.key === 'main') || m[0]; if (f) { setKey(f.key); setItems(f.items || []); } }).catch((e) => toast.error(errorText(e)));
    get<Obj[]>('/admin/catalog/categories').then(setCats).catch(() => undefined); get<Obj[]>('/admin/catalog/collections').then(setCols).catch(() => undefined); get<PageRow[]>('/admin/pages').then(setPages).catch(() => undefined);
  }, [toast]);
  const choose = (k: string) => { setKey(k); setItems(menus?.find((m) => m.key === k)?.items || []); setDirty(false); };
  const upd = (i: number, p: Partial<MenuItem>) => { setItems((x) => x.map((it, j) => (j === i ? { ...it, ...p } : it))); setDirty(true); };
  const options = (type: string) => (type === 'category' ? cats.filter((c) => !c.parentId).map((c) => ({ v: String(c.id), l: trName(c, locale) })) : type === 'collection' ? cols.map((c) => ({ v: String(c.key), l: trName(c, locale) })) : type === 'page' ? pages.map((p) => ({ v: p.key, l: trName(p as unknown as Obj, locale, 'title') })) : []);
  const move = (i: number, d: number) => { const a = [...items]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; setItems(a); setDirty(true); };
  const save = async () => {
    setBusy(true);
    try {
      // Libellés saisis en français, traduits dans les autres langues.
      const { main, others } = contentLocales(languages);
      const before = menus?.find((m) => m.key === key)?.items || [];
      const tr = await autoTranslate(Object.fromEntries(items.map((it, i) => [String(i), { value: (it.label || {}) as I18nMap, initial: (before[i]?.label || {}) as I18nMap }])), main, others);
      const next = items.map((it, i) => ({ ...it, label: tr[String(i)] || it.label }));
      await put(`/admin/menus/${key}`, { items: next });
      setItems(next); toast.ok(t('common.saved')); setDirty(false); setMenus((m) => (m || []).map((x) => (x.key === key ? { ...x, items: next } : x)));
    } catch (e) { toast.error(errorText(e)); }
    setBusy(false);
  };
  if (!menus) return <div className="skeleton" style={{ height: 200, borderRadius: 18 }} />;
  return (
    <div className="stack">
      <div className="chips">{menus.map((m) => <button key={m.key} className={`chip ${key === m.key ? 'active' : ''}`} onClick={() => choose(m.key)}>{t(`adm.menu.${m.key}`)}</button>)}</div>
      <div className="stack" style={{ gap: 8 }}>
        {items.map((it, i) => (
          <div key={i} className="card" style={{ padding: 12, display: 'grid', gap: 8 }}>
            <div className="row-wrap">
              <select className="select" style={{ width: 'auto', minHeight: 42 }} value={it.type} disabled={!canWrite} onChange={(e) => upd(i, { type: e.target.value, target: '' })}>{['category', 'collection', 'page', 'link'].map((x) => <option key={x} value={x}>{t(`adm.menu.type.${x}`)}</option>)}</select>
              {it.type === 'link' ? <input className="input" style={{ flex: '1 1 160px', minHeight: 42 }} value={it.target || ''} placeholder="/search" disabled={!canWrite} onChange={(e) => upd(i, { target: e.target.value })} /> : <select className="select" style={{ flex: '1 1 160px', minHeight: 42 }} value={it.target || ''} disabled={!canWrite} onChange={(e) => upd(i, { target: e.target.value })}><option value="">—</option>{options(it.type).map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}</select>}
              {canWrite && <span className="row"><button className="btn btn-icon btn-sm btn-ghost" onClick={() => move(i, -1)} disabled={i === 0} aria-label="↑"><Icon name="up" size={15} /></button><button className="btn btn-icon btn-sm btn-ghost" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="↓"><Icon name="down" size={15} /></button><button className="btn btn-icon btn-sm btn-danger-soft" onClick={() => { setItems(items.filter((_, j) => j !== i)); setDirty(true); }} aria-label={t('common.delete')}><Icon name="trash" size={15} /></button></span>}
            </div>
            <I18nInput value={it.label || {}} onChange={(label) => canWrite && upd(i, { label })} placeholder={t('adm.menu.label')} />
          </div>
        ))}
      </div>
      {canWrite && <div className="row-wrap"><button className="btn btn-soft" onClick={() => { setItems([...items, { type: 'link', label: {}, target: '' }]); setDirty(true); }}><Icon name="plus" size={16} />{t('adm.menu.add')}</button></div>}
      {dirty && <div className="adm-sticky-bar"><button className="btn btn-ghost" onClick={() => choose(key)}>{t('common.cancel')}</button><button className="btn" onClick={save} disabled={busy}>{busy ? <span className="spinner" /> : t('common.save')}</button></div>}
    </div>
  );
}
