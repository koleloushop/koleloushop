'use client';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { del, get, patch, post, put, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { useToast } from '@/lib/toast';
import { fromCents, pick, toCents } from '@/lib/admin';
import { slugify } from '@/lib/format';
import { contentLocales, translateTexts } from '@/lib/content-locale';
import { Icon } from '@/components/Icon';
import { ConfirmModal } from '@/components/Modal';
import { PageHead, StatusBadge } from '@/components/admin/ui';
import { MediaPicker, mediaThumb, type MediaItem } from '@/components/admin/MediaPicker';
import { RichText } from '@/components/admin/RichText';
import { Dropdown, type DDOption } from '@/components/admin/Dropdown';
import { VideoField } from '@/components/admin/VideoField';
import { InfoTip, Lbl } from '@/components/admin/InfoTip';

interface Tr { name: string; slug: string; shortDescription: string; description: string; warning: string; seoTitle: string; seoDescription: string; isAiDraft: boolean; sections: { title: string; body: string; kind?: string }[] }
interface V { id?: string; sku: string; barcode: string; options: [string, string][]; price: string; compareAt: string; cost: string; weightGrams: string; lengthMm: string; widthMm: string; heightMm: string; isActive: boolean; trackStock: boolean; stock: string; lowStockAt: string; reserved?: number }
interface Cat { id: string; parentId: string | null; translations: { locale: string; name: string }[] }
interface AttrSet { id: string; key: string; name: Record<string, string>; attributes: { key: string; label: Record<string, string>; type: string; unit: string | null; options: string[]; requiredToPublish: boolean; translatable: boolean }[] }
interface Brand { id: string; name: string }
interface Detail {
  id: string; status: string; publishAt: string | null; brandId: string | null; attributeSetId: string | null; attributes: Record<string, unknown>; videoUrl: string | null;
  flammable: boolean; lithiumBattery: boolean; fragile: boolean; prop65: boolean; manufacturer: string | null; handlingDays: number | null; isFeatured: boolean; deletedAt: string | null;
  translations: (Partial<Tr> & { locale: string })[]; variants: Record<string, unknown>[]; categories: { categoryId: string }[]; media: { mediaId: string; media: MediaItem }[]; related: { relatedId?: string; relatedProductId?: string }[]; publishProblems: string[];
}

const blankTr = (): Tr => ({ name: '', slug: '', shortDescription: '', description: '', warning: '', seoTitle: '', seoDescription: '', isAiDraft: false, sections: [] });
/** Textes traduits automatiquement à l'enregistrement. */
const TR_KEYS = ['name', 'shortDescription', 'description', 'warning', 'seoTitle', 'seoDescription'] as const;
const sameTr = (a?: Tr, b?: Tr) => TR_KEYS.every((k) => (a?.[k] ?? '') === (b?.[k] ?? ''));

const blankV = (): V => ({ sku: '', barcode: '', options: [], price: '', compareAt: '', cost: '', weightGrams: '', lengthMm: '', widthMm: '', heightMm: '', isActive: true, trackStock: true, stock: '0', lowStockAt: '3' });
/** Rayons en liste : chaque rayon principal suivi de ses sous-rayons (décalés). */
function catOptions(cats: Cat[], locale: string): DDOption[] {
  const name = (c: Cat) => pick(c.translations, locale);
  const ids = new Set(cats.map((c) => c.id));
  const roots = cats.filter((c) => !c.parentId || !ids.has(c.parentId)).sort((a, b) => name(a).localeCompare(name(b)));
  return roots.flatMap((r) => [{ value: r.id, label: name(r) }, ...cats.filter((c) => c.parentId === r.id).sort((a, b) => name(a).localeCompare(name(b))).map((c) => ({ value: c.id, label: name(c), depth: 1 }))]);
}
const num = (v: string) => (v === '' ? null : Number(v));

export default function ProductEditor() {
  const { id } = useParams<{ id: string }>();
  const isNew = id === 'new';
  const { t, href, languages, locale } = useI18n();
  const { can } = useSession();
  const toast = useToast();
  const router = useRouter();
  const locales = useMemo(() => languages.filter((l) => l.isActive).map((l) => l.code), [languages]);
  const [loaded, setLoaded] = useState(isNew);
  const [tr, setTr] = useState<Record<string, Tr>>({});
  /* On écrit en français (langue par défaut) ; les autres langues sont traduites à l'enregistrement. */
  const { main, others } = useMemo(() => contentLocales(languages), [languages]);
  const [lang, setLang] = useState(main);
  const [showTr, setShowTr] = useState(false);
  const initialTr = useRef<Record<string, Tr>>({});
  const [variants, setVariants] = useState<V[]>([{ ...blankV() }]);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [catIds, setCatIds] = useState<string[]>([]);
  const [relatedIds, setRelatedIds] = useState<string[]>([]);
  const [f, setF] = useState({ brandId: '', attributeSetId: '', videoUrl: '', flammable: false, lithiumBattery: false, fragile: false, prop65: false, manufacturer: '', handlingDays: '', isFeatured: false });
  const [attrs, setAttrs] = useState<Record<string, unknown>>({});
  const [status, setStatus] = useState('DRAFT');
  const [publishAt, setPublishAt] = useState('');
  const [problems, setProblems] = useState<string[]>([]);
  const [deleted, setDeleted] = useState(false);
  const [cats, setCats] = useState<Cat[]>([]);
  const [sets, setSets] = useState<AttrSet[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [picker, setPicker] = useState(false);
  const [replaceIdx, setReplaceIdx] = useState<number | null>(null);
  const [busy, setBusy] = useState('');
  const [trashAsk, setTrashAsk] = useState(false);
  const canWrite = can('catalog.write');

  useEffect(() => {
    void get<Cat[]>('/admin/catalog/categories').then(setCats).catch(() => undefined);
    void get<AttrSet[]>('/admin/catalog/attribute-sets').then(setSets).catch(() => undefined);
    void get<Brand[]>('/admin/catalog/brands').then(setBrands).catch(() => undefined);
  }, []);

  const apply = useCallback((d: Detail) => {
    const next = Object.fromEntries(locales.map((l) => { const x = d.translations.find((y) => y.locale === l); return [l, x ? { ...blankTr(), ...x, warning: x.warning || '', seoTitle: x.seoTitle || '', seoDescription: x.seoDescription || '', sections: (x.sections as unknown as { title: string; body: string; kind?: string }[]) || [] } : blankTr()]; }));
    initialTr.current = next; setTr(next);
    setVariants(d.variants.length ? d.variants.map((v) => ({
      id: v.id as string, sku: String(v.sku || ''), barcode: String(v.barcode || ''), options: Object.entries((v.options || {}) as Record<string, string>), price: fromCents(v.priceCents as number), compareAt: v.compareAtCents ? fromCents(v.compareAtCents as number) : '', cost: v.costCents ? fromCents(v.costCents as number) : '',
      weightGrams: String(v.weightGrams ?? ''), lengthMm: v.lengthMm ? String(v.lengthMm) : '', widthMm: v.widthMm ? String(v.widthMm) : '', heightMm: v.heightMm ? String(v.heightMm) : '', isActive: !!v.isActive, trackStock: !!v.trackStock, stock: String(v.stock ?? 0), lowStockAt: String(v.lowStockAt ?? 3), reserved: Number(v.reserved || 0),
    })) : [blankV()]);
    setMedia(d.media.map((m) => m.media));
    setCatIds(d.categories.map((c) => c.categoryId));
    setRelatedIds(d.related.map((r) => (r.relatedId || r.relatedProductId) as string).filter(Boolean));
    setF({ brandId: d.brandId || '', attributeSetId: d.attributeSetId || '', videoUrl: d.videoUrl || '', flammable: d.flammable, lithiumBattery: d.lithiumBattery, fragile: d.fragile, prop65: d.prop65, manufacturer: d.manufacturer || '', handlingDays: d.handlingDays ? String(d.handlingDays) : '', isFeatured: d.isFeatured });
    setAttrs(d.attributes || {}); setStatus(d.status); setPublishAt(d.publishAt ? d.publishAt.slice(0, 16) : ''); setProblems(d.publishProblems || []); setDeleted(!!d.deletedAt);
  }, [locales]);

  useEffect(() => {
    if (isNew) { const blank = Object.fromEntries(locales.map((l) => [l, blankTr()])); initialTr.current = blank; setTr(blank); return; }
    void get<Detail>(`/admin/products/${id}`).then((d) => { apply(d); setLoaded(true); }).catch((e) => toast.error(errorText(e)));
  }, [id, isNew, apply, locales, toast]);

  const setT = (patchT: Partial<Tr>) => setTr((s) => ({ ...s, [lang]: { ...(s[lang] || blankTr()), ...patchT } }));
  const cur = tr[lang] || blankTr();
  // « Points forts » : une ligne = une puce affichée sous le prix, façon fiche Amazon (stockés comme section spéciale).
  const esc = (x: string) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const unesc = (x: string) => x.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const pointsText = [...(cur.sections.find((x) => x.kind === 'highlights')?.body ?? '').matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => unesc(m[1])).join('\n');
  const setPoints = (text: string) => {
    const lines = text.split('\n').slice(0, 8);
    const rest = cur.sections.filter((x) => x.kind !== 'highlights');
    setT({ sections: lines.some((l) => l.trim()) ? [{ title: 'highlights', kind: 'highlights', body: `<ul>${lines.filter((l) => l.trim()).map((l) => `<li>${esc(l.trim())}</li>`).join('')}</ul>` }, ...rest] : rest });
  };
  // « Guide des quantités / tailles » : tableau texte « Nom | valeur | valeur » (1re ligne = colonnes), stocké comme section spéciale.
  const gSec = cur.sections.find((x) => x.kind === 'guide');
  const gObj = (() => { try { return gSec ? (JSON.parse(gSec.body) as { cols: string[]; rows: { label: string; cells: string[] }[]; note?: string }) : null; } catch { return null; } })();
  const guideSaved = gObj ? [[t('guide.style'), ...gObj.cols].join(' | '), ...gObj.rows.map((r) => [r.label, ...r.cells].join(' | '))].join('\n') : '';
  const [gDraft, setGDraft] = useState<Record<string, { text?: string; note?: string }>>({});
  const gText = gDraft[lang]?.text ?? guideSaved;
  const gNote = gDraft[lang]?.note ?? gObj?.note ?? '';
  const setGuide = (text: string, note: string) => {
    setGDraft((d) => ({ ...d, [lang]: { text, note } }));
    const rows = text.split('\n').map((l) => l.split('|').map((c) => c.trim())).filter((l) => l.some(Boolean));
    const rest = cur.sections.filter((x) => x.kind !== 'guide');
    if (rows.length < 2 || rows[0].length < 2) return setT({ sections: rest });
    const cols = rows[0].slice(1).filter(Boolean);
    const body = JSON.stringify({ cols, rows: rows.slice(1).map((l) => ({ label: l[0], cells: cols.map((_, i) => l[i + 1] ?? '') })), note: note.trim() || undefined });
    setT({ sections: [...rest.filter((x) => x.kind === 'highlights'), { title: gSec?.title || t('guide.title'), kind: 'guide', body }, ...rest.filter((x) => x.kind !== 'highlights')] });
  };
  const setV = (i: number, p: Partial<V>) => setVariants((s) => s.map((v, j) => (j === i ? { ...v, ...p } : v)));
  const set = (p: Partial<typeof f>) => setF((s) => ({ ...s, ...p }));
  const attrSet = sets.find((s) => s.id === f.attributeSetId);

  const body = (trs: Record<string, Tr> = tr) => ({
    brandId: f.brandId || null, attributeSetId: f.attributeSetId || null, attributes: attrs, videoUrl: f.videoUrl || null,
    flammable: f.flammable, lithiumBattery: f.lithiumBattery, fragile: f.fragile, prop65: f.prop65, manufacturer: f.manufacturer || undefined, handlingDays: f.handlingDays ? Number(f.handlingDays) : null, isFeatured: f.isFeatured,
    translations: locales.filter((l) => trs[l]?.name.trim()).map((l) => ({ locale: l, name: trs[l].name.trim(), slug: trs[l].slug.trim() || slugify(trs[l].name), description: trs[l].description, shortDescription: trs[l].shortDescription, sections: trs[l].sections.filter((s) => s.title || s.body), warning: trs[l].warning || undefined, seoTitle: trs[l].seoTitle || undefined, seoDescription: trs[l].seoDescription || undefined, isAiDraft: trs[l].isAiDraft })),
    variants: variants.map((v) => ({
      ...(v.id ? { id: v.id } : {}), ...(v.sku.trim() ? { sku: v.sku.trim() } : {}), barcode: v.barcode.trim() || undefined, options: Object.fromEntries(v.options.filter(([k, x]) => k.trim() && x.trim())),
      priceCents: toCents(v.price), compareAtCents: v.compareAt ? toCents(v.compareAt) : null, costCents: v.cost ? toCents(v.cost) : null, weightGrams: Number(v.weightGrams || 0),
      lengthMm: num(v.lengthMm) ?? undefined, widthMm: num(v.widthMm) ?? undefined, heightMm: num(v.heightMm) ?? undefined, isActive: v.isActive, trackStock: v.trackStock, lowStockAt: Number(v.lowStockAt || 0), ...(v.id ? {} : { stock: Number(v.stock || 0) }),
    })),
    categoryIds: catIds, mediaIds: media.map((m) => m.id), relatedIds,
  });

  const save = async () => {
    if (!tr[main]?.name.trim() && !locales.some((l) => tr[l]?.name.trim())) { toast.error(t('adm.products.needName')); return; }
    setBusy('save');
    try {
      const full = await withTranslations();
      if (isNew) { const p = await post<{ id: string }>('/admin/products', body(full)); toast.ok(t('common.saved')); router.replace(href(`/admin/products/${p.id}`)); }
      else { const d = await patch<Detail>(`/admin/products/${id}`, body(full)); apply(d); toast.ok(t('common.saved')); }
    } catch (e) { toast.error(errorText(e)); } finally { setBusy(''); }
  };
  /**
   * Traduit le texte français vers les langues vides, ou non retouchées alors que le français a changé.
   * Sans assistant IA disponible, on enregistre tel quel : la boutique affiche le français.
   */
  const withTranslations = async (): Promise<Record<string, Tr>> => {
    const src = tr[main];
    if (!src?.name.trim()) return tr;
    const mainChanged = !sameTr(src, initialTr.current[main]);
    const targets = others.filter((l) => !tr[l]?.name.trim() || (mainChanged && sameTr(tr[l], initialTr.current[l])));
    if (!targets.length) return tr;
    const out = await translateTexts(main, targets, Object.fromEntries(TR_KEYS.map((k) => [k, src[k]])));
    if (!out) return tr;
    const next = { ...tr };
    for (const l of targets) {
      const o = out[l]; if (!o?.name) continue;
      const prev = next[l] || blankTr();
      next[l] = { ...prev, ...Object.fromEntries(TR_KEYS.map((k) => [k, typeof o[k] === 'string' ? o[k] : prev[k]])), slug: prev.slug, isAiDraft: false } as Tr;
    }
    setTr(next);
    return next;
  };
  const applyStatus = async (next: string) => {
    setBusy('status');
    try { await put(`/admin/products/${id}/status`, { status: next, publishAt: next === 'SCHEDULED' && publishAt ? new Date(publishAt).toISOString() : undefined }); const d = await get<Detail>(`/admin/products/${id}`); apply(d); toast.ok(t('common.saved')); }
    catch (e) { toast.error(errorText(e)); void get<Detail>(`/admin/products/${id}`).then(apply); } finally { setBusy(''); }
  };
  const translateAll = async () => {
    const from = lang; const src = tr[from];
    if (!src?.name) { toast.error(t('adm.products.needName')); return; }
    setBusy('ai');
    try {
      const to = locales.filter((l) => l !== from);
      const out = await post<Record<string, Partial<Tr>>>('/admin/ai/translate', { texts: { name: src.name, shortDescription: src.shortDescription, description: src.description, warning: src.warning, seoTitle: src.seoTitle, seoDescription: src.seoDescription }, from, to });
      setTr((s) => { const n = { ...s }; for (const l of to) { const o = out[l]; if (!o) continue; n[l] = { ...(n[l] || blankTr()), ...Object.fromEntries(Object.entries(o).filter(([k, v]) => typeof v === 'string' && v && ['name', 'shortDescription', 'description', 'warning', 'seoTitle', 'seoDescription'].includes(k))), slug: n[l]?.slug || '', isAiDraft: true }; } return n; });
      toast.ok(t('adm.products.translated'));
    } catch (e) { toast.error(errorText(e)); } finally { setBusy(''); }
  };
  const moveMedia = (i: number, d: -1 | 1) => setMedia((m) => { const n = [...m]; const j = i + d; if (j < 0 || j >= n.length) return m; [n[i], n[j]] = [n[j], n[i]]; return n; });
  const grams = (g: string) => { const n = Number(g); return n ? `≈ ${(n / 28.3495).toFixed(1)} oz` : ''; };

  if (!loaded) return <div className="skeleton" style={{ height: 320 }} />;
  const title = tr[locale]?.name || tr[main]?.name || Object.values(tr).find((x) => x.name)?.name || t('adm.products.new');
  const fieldChange = <K extends keyof typeof f>(k: K) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => set({ [k]: e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value } as Partial<typeof f>);

  return (
    <div className="stack">
      <PageHead back={<Link href={href('/admin/products')} className="link-btn row small"><Icon name="back" size={16} />{t('adm.n.products')}</Link>}
        title={<span className="row-wrap">{title}{!isNew && <StatusBadge status={status} />}{deleted && <span className="badge badge-danger">{t('adm.trash')}</span>}</span>}
        actions={!isNew && <>
          <button className="btn btn-ghost btn-sm" onClick={async () => { const p = await post<{ id: string }>(`/admin/products/${id}/duplicate`); router.push(href(`/admin/products/${p.id}`)); }} disabled={!canWrite}><Icon name="copy" size={15} />{t('adm.duplicate')}</button>
          {deleted ? <button className="btn btn-soft btn-sm" onClick={async () => { await post(`/admin/products/${id}/restore`); const d = await get<Detail>(`/admin/products/${id}`); apply(d); }}>{t('adm.restore')}</button> : <button className="btn btn-danger-soft btn-sm" onClick={() => setTrashAsk(true)} disabled={!canWrite}><Icon name="trash" size={15} />{t('adm.trash')}</button>}
        </>} />

      {problems.length > 0 && !isNew && <div className="alert alert-warn" style={{ flexDirection: 'column' }}><b className="row"><Icon name="alert" size={16} />{t('adm.products.problems')}</b>{problems.map((p) => <span key={p} className="small">• {p}</span>)}</div>}

      <div className="adm-panel">
        <div className="stack">
          {/* Texte */}
          <div className="card stack">
            <div className="spread" style={{ flexWrap: 'wrap', gap: 8 }}>
              <div className="card-title" style={{ margin: 0 }}><Icon name="pencil" size={18} />{t('adm.products.content')}{showTr && lang !== main && <span className="badge">{lang.toUpperCase()}</span>}</div>
              {others.length > 0 && (
                <button type="button" className="i18n-toggle" onClick={() => { setShowTr((o) => !o); setLang(main); }} aria-expanded={showTr}>
                  <Icon name="globe" size={13} /><span>{t('adm.i18n.translations')} · {others.map((l) => l.toUpperCase()).join(', ')}</span>
                  <span className={`i18n-state ${others.every((l) => tr[l]?.name.trim()) ? 'ok' : ''}`}>{others.every((l) => tr[l]?.name.trim()) ? t('adm.i18n.ready') : t('adm.i18n.auto')}</span>
                  <Icon name={showTr ? 'up' : 'down'} size={13} />
                </button>
              )}
            </div>
            {showTr && (
              <div className="i18n-bar">
                <div className="tabs" role="tablist">{[main, ...others].map((l) => <button key={l} role="tab" className={`tab ${lang === l ? 'active' : ''}`} onClick={() => setLang(l)}>{l.toUpperCase()}{tr[l]?.name ? '' : ' •'}</button>)}</div>
                <button className="btn btn-soft btn-sm" onClick={translateAll} disabled={busy === 'ai' || !canWrite || lang !== main}>{busy === 'ai' ? <span className="spinner" /> : <Icon name="sparkles" size={15} />}{t('adm.products.autoTranslate')}</button>
                <p className="muted xs" style={{ margin: 0, flexBasis: '100%' }}>{t('adm.i18n.productHint')}</p>
              </div>
            )}
            {cur.isAiDraft && <div className="alert alert-warn"><Icon name="sparkles" size={16} /><span>{t('adm.products.aiReview')}</span><button className="btn btn-sm btn-soft" style={{ marginLeft: 'auto' }} onClick={() => setT({ isAiDraft: false })}>{t('adm.products.validate')}</button></div>}
            <div className="field"><label>{t('adm.products.name')} *</label><input className="input" value={cur.name} onChange={(e) => setT({ name: e.target.value })} maxLength={160} /></div>
            <div className="field"><label>{t('adm.products.short')}</label><input className="input" value={cur.shortDescription} onChange={(e) => setT({ shortDescription: e.target.value })} maxLength={400} /></div>
            <div className="field"><label>{t('adm.products.description')}</label><RichText key={lang} value={cur.description} onChange={(html) => setT({ description: html })} minHeight={160} /></div>
            <div className="field"><label>{t('adm.products.points')}</label><textarea className="textarea" rows={5} value={pointsText} onChange={(e) => setPoints(e.target.value)} placeholder={t('adm.products.pointsHint')} /><span className="muted xs">{t('adm.products.pointsNote')}</span></div>
            <div className="field"><label>{t('adm.products.guide')}</label><textarea className="textarea" rows={5} value={gText} onChange={(e) => setGuide(e.target.value, gNote)} placeholder={'Style | 18" | 24"\nBox braids | 5 | 7'} style={{ fontFamily: 'ui-monospace, monospace', fontSize: '.85rem' }} /><input className="input" style={{ marginTop: 6 }} value={gNote} maxLength={300} onChange={(e) => setGuide(gText, e.target.value)} placeholder={t('adm.products.guideNote')} /><span className="muted xs">{t('adm.products.guideHint')}</span></div>
            <div className="field"><Lbl help="pWarning">{t('adm.products.warning')}</Lbl><input className="input" value={cur.warning} onChange={(e) => setT({ warning: e.target.value })} placeholder={t('adm.products.warningHint')} /></div>
            <details><summary className="small row" style={{ cursor: 'pointer', fontWeight: 700 }}>{t('adm.products.sections')}<InfoTip topic="pSections" /></summary>
              <div className="stack" style={{ marginTop: 8 }}>
                {cur.sections.map((s, i) => s.kind === 'highlights' || s.kind === 'guide' ? null : <div key={i} className="card-flat col"><div className="row"><input className="input" value={s.title} placeholder={t('adm.products.sectionTitle')} onChange={(e) => setT({ sections: cur.sections.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)) })} /><button className="btn btn-icon btn-sm btn-danger-soft" onClick={() => setT({ sections: cur.sections.filter((_, j) => j !== i) })} aria-label={t('common.delete')}><Icon name="trash" size={14} /></button></div><textarea className="textarea" rows={3} value={s.body} onChange={(e) => setT({ sections: cur.sections.map((x, j) => (j === i ? { ...x, body: e.target.value } : x)) })} /></div>)}
                <button className="btn btn-ghost btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => setT({ sections: [...cur.sections, { title: '', body: '' }] })}><Icon name="plus" size={14} />{t('adm.products.addSection')}</button>
              </div>
            </details>
            <details><summary className="small row" style={{ cursor: 'pointer', fontWeight: 700 }}>{t('adm.products.seo')}<InfoTip topic="pSeo" /></summary>
              <div className="stack" style={{ marginTop: 10 }}>
                <div className="field"><Lbl help="pSlug">{t('adm.products.slug')}</Lbl><input className="input" value={cur.slug} onChange={(e) => setT({ slug: slugify(e.target.value) })} placeholder={slugify(cur.name)} /></div>
                <div className="field"><label>{t('adm.products.seoTitle')}</label><input className="input" value={cur.seoTitle} onChange={(e) => setT({ seoTitle: e.target.value })} maxLength={70} /></div>
                <div className="field"><label>{t('adm.products.seoDescription')}</label><textarea className="textarea" rows={2} value={cur.seoDescription} onChange={(e) => setT({ seoDescription: e.target.value })} maxLength={170} /></div>
              </div>
            </details>
          </div>

          {/* Photos */}
          <div className="card stack">
            <div className="spread"><div className="card-title" style={{ margin: 0 }}><Icon name="image" size={18} />{t('adm.products.photos')}<InfoTip topic="pPhotos" /></div><button className="btn btn-soft btn-sm" onClick={() => setPicker(true)}><Icon name="plus" size={15} />{t('adm.products.addPhotos')}</button></div>
            {media.length === 0 ? <p className="muted small">{t('adm.products.noPhotos')}</p> : (
              <div className="adm-gallery photos">
                {media.map((m, i) => { const src = mediaThumb(m, 400); return (
                  <div key={m.id} className="aph">
                    <div className="aph-pic">
                      {src && /* eslint-disable-next-line @next/next/no-img-element */ <img src={src} alt="" />}
                      {i === 0 && <span className="badge badge-primary">{t('adm.products.main')}</span>}
                    </div>
                    <div className="aph-bar">
                      <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => moveMedia(i, -1)} aria-label={t('adm.photo.left')} title={t('adm.photo.left')} disabled={i === 0}><Icon name="back" size={16} /></button>
                      <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => moveMedia(i, 1)} aria-label={t('adm.photo.right')} title={t('adm.photo.right')} disabled={i === media.length - 1}><Icon name="chev" size={16} /></button>
                      <span className="grow" />
                      <button type="button" className="btn btn-danger-soft btn-icon btn-sm" onClick={() => setMedia((s) => s.filter((x) => x.id !== m.id))} aria-label={t('adm.photo.remove')} title={t('adm.photo.remove')}><Icon name="trash" size={16} /></button>
                    </div>
                    <button type="button" className="btn btn-soft btn-sm aph-replace" onClick={() => setReplaceIdx(i)} title={t('adm.photo.replaceTitle')}><Icon name="camera" size={15} />{t('adm.photo.replace')}</button>
                  </div>
                ); })}
              </div>
            )}
            <Link className="link-btn small" href={href('/admin/media')}><Icon name="camera" size={14} /> {t('adm.products.studio')}</Link>
          </div>

          {/* Variantes */}
          <div className="card stack">
            <div className="spread"><div className="card-title" style={{ margin: 0 }}><Icon name="layers" size={18} />{t('adm.products.variants')}<InfoTip topic="pVariants" /></div><button className="btn btn-soft btn-sm" onClick={() => setVariants((s) => [...s, blankV()])}><Icon name="plus" size={15} />{t('adm.products.addVariant')}</button></div>
            {variants.map((v, i) => (
              <div key={v.id || `n${i}`} className="adm-var stack" style={{ gap: 10 }}>
                <div className="spread"><b className="small">{v.options.filter(([, x]) => x).map(([, x]) => x).join(' / ') || t('adm.products.variant', { n: i + 1 })}</b><div className="row">
                  <label className="row small" style={{ gap: 6 }}><span className="switch"><input type="checkbox" checked={v.isActive} onChange={(e) => setV(i, { isActive: e.target.checked })} /><span /></span>{t('adm.active')}</label>
                  {variants.length > 1 && <button className="btn btn-icon btn-sm btn-danger-soft" onClick={() => setVariants((s) => s.filter((_, j) => j !== i))} aria-label={t('common.delete')}><Icon name="trash" size={14} /></button>}
                </div></div>
                <div className="form-grid cols-2">
                  <div className="field short"><Lbl required>{t('adm.products.price')}</Lbl><div className="adm-money"><span>$</span><input className="input" type="number" inputMode="decimal" step="0.01" min="0" value={v.price} onChange={(e) => setV(i, { price: e.target.value })} /></div></div>
                  <div className="field short"><Lbl help="pCompare">{t('adm.products.compareAt')}</Lbl><div className="adm-money"><span>$</span><input className="input" type="number" inputMode="decimal" step="0.01" min="0" value={v.compareAt} onChange={(e) => setV(i, { compareAt: e.target.value })} /></div></div>
                  <div className="field short"><Lbl help="pStock">{t('adm.products.stock')}</Lbl>{v.id ? <div className="row" title={t('adm.products.stockHint')}><b>{Number(v.stock) - (v.reserved || 0)}</b><Link className="btn btn-soft btn-sm" href={href(`/admin/inventory?q=${encodeURIComponent(v.sku)}`)}>{t('adm.products.adjust')}</Link></div> : <input className="input" type="number" min="0" value={v.stock} onChange={(e) => setV(i, { stock: e.target.value })} />}</div>
                  <div className="field short"><Lbl help="pWeight">{t('adm.products.weight')} <span className="muted">{grams(v.weightGrams)}</span></Lbl><input className="input" type="number" inputMode="numeric" min="0" value={v.weightGrams} onChange={(e) => setV(i, { weightGrams: e.target.value })} /></div>
                </div>
                <details className="fold" open={!v.id && !v.sku}>
                  <summary>{t('adm.products.moreDetails')}<Icon name="down" size={15} className="fold-caret" /></summary>
                  <div className="fold-body form-grid cols-2">
                    <div className="field short"><Lbl help="pSku">SKU</Lbl><input className="input" value={v.sku} onChange={(e) => setV(i, { sku: e.target.value })} placeholder={t('adm.products.skuAuto')} /></div>
                    <div className="field short"><Lbl help="pBarcode">{t('adm.products.barcode')}</Lbl><input className="input" value={v.barcode} onChange={(e) => setV(i, { barcode: e.target.value })} inputMode="numeric" /></div>
                    <div className="field short"><Lbl help="pCost">{t('adm.products.cost')}</Lbl><div className="adm-money"><span>$</span><input className="input" type="number" inputMode="decimal" step="0.01" min="0" value={v.cost} onChange={(e) => setV(i, { cost: e.target.value })} /></div></div>
                    <div className="field short"><Lbl help="pStock">{t('adm.products.lowStock')}</Lbl><input className="input" type="number" min="0" value={v.lowStockAt} onChange={(e) => setV(i, { lowStockAt: e.target.value })} /></div>
                  </div>
                </details>
                <div className="col" style={{ gap: 6 }}><div className="label row" style={{ gap: 6 }}>{t('adm.products.options')}<InfoTip topic="pOptions" /></div>
                  {v.options.map(([k, x], j) => <div key={j} className="row" style={{ gap: 6 }}><input className="input" value={k} placeholder={t('adm.products.optName')} onChange={(e) => setV(i, { options: v.options.map((o, q) => (q === j ? [e.target.value, o[1]] : o)) })} /><input className="input" value={x} placeholder={t('adm.products.optValue')} onChange={(e) => setV(i, { options: v.options.map((o, q) => (q === j ? [o[0], e.target.value] : o)) })} /><button className="btn btn-icon btn-sm btn-ghost" onClick={() => setV(i, { options: v.options.filter((_, q) => q !== j) })} aria-label={t('common.remove')}><Icon name="x" size={14} /></button></div>)}
                  <button className="btn btn-ghost btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => setV(i, { options: [...v.options, ['', '']] })}><Icon name="plus" size={14} />{t('adm.products.addOption')}</button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="stack">
          {!isNew && (
            <div className="card stack">
              <div className="card-title" style={{ margin: 0 }}><Icon name="flag" size={18} />{t('adm.products.publication')}<InfoTip topic="pStatus" /></div>
              <div className="row" style={{ gap: 8 }}>
                <select className="select" value={status} onChange={(e) => setStatus(e.target.value)} disabled={!canWrite}>{['DRAFT', 'PUBLISHED', 'SCHEDULED', 'ARCHIVED'].map((s) => <option key={s} value={s}>{t(`adm.pstatus.${s}`)}</option>)}</select>
                <button className="btn btn-soft" style={{ flex: 'none' }} onClick={() => applyStatus(status)} disabled={busy === 'status' || !canWrite}>{busy === 'status' ? <span className="spinner" /> : t('adm.apply')}</button>
              </div>
              {status === 'SCHEDULED' && <input className="input" type="datetime-local" value={publishAt} onChange={(e) => setPublishAt(e.target.value)} />}
            </div>
          )}
          <div className="card stack">
            <div className="card-title" style={{ margin: 0 }}><Icon name="grid" size={18} />{t('adm.products.organize')}</div>
            <div className="field"><Lbl help="pCats">{t('adm.n.categories')}</Lbl><Dropdown multiple options={catOptions(cats, locale)} value={catIds} onChange={setCatIds} placeholder={t('adm.products.pickCats')} title={t('adm.n.categories')} /></div>
            <div className="form-grid cols-2">
              <div className="field short"><label>{t('adm.n.brands')}</label><select className="select" value={f.brandId} onChange={fieldChange('brandId')}><option value="">—</option>{brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></div>
              <div className="field short"><Lbl help="pAttrSet">{t('adm.products.attrSet')}</Lbl><select className="select" value={f.attributeSetId} onChange={(e) => { set({ attributeSetId: e.target.value }); setAttrs({}); }}><option value="">—</option>{sets.map((s) => <option key={s.id} value={s.id}>{pick(s.name, locale)}</option>)}</select></div>
            </div>
            {attrSet && <div className="form-grid cols-2">{attrSet.attributes.map((a) => { const label = pick(a.label, locale) || a.key; const v = attrs[a.key]; const val = a.translatable ? ((v as Record<string, string>)?.[lang] ?? '') : (v ?? ''); const setA = (x: unknown) => setAttrs((s) => ({ ...s, [a.key]: a.translatable ? { ...((s[a.key] as Record<string, string>) || {}), [lang]: x } : x })); return (
              <div key={a.key} className={`field ${a.type === 'textarea' ? 'span-2' : ''} ${['select', 'number', 'boolean'].includes(a.type) ? 'short' : ''}`}><label>{label}{a.unit ? ` (${a.unit})` : ''}{a.translatable ? ` · ${lang.toUpperCase()}` : ''}{a.requiredToPublish ? ' *' : ''}</label>
                {a.type === 'textarea' ? <textarea className="textarea" rows={3} value={String(val)} onChange={(e) => setA(e.target.value)} />
                  : a.type === 'select' ? <select className="select" value={String(val)} onChange={(e) => setA(e.target.value)}><option value="">—</option>{a.options.map((o) => <option key={o} value={o}>{o}</option>)}</select>
                  : a.type === 'boolean' ? <label className="switch"><input type="checkbox" checked={!!val} onChange={(e) => setA(e.target.checked)} /><span /></label>
                  : <input className="input" type={a.type === 'number' ? 'number' : 'text'} value={String(val)} onChange={(e) => setA(a.type === 'number' && e.target.value !== '' ? Number(e.target.value) : e.target.value)} />}
              </div>
            ); })}</div>}
            <label className="opt"><span className="switch"><input type="checkbox" checked={f.isFeatured} onChange={fieldChange('isFeatured')} /><span /></span><span>{t('adm.products.featured')}</span></label>
          </div>
          <div className="card stack">
            <div className="card-title" style={{ margin: 0 }}><Icon name="shield" size={18} />{t('adm.products.compliance')}<InfoTip topic="pFlags" /></div>
            <div className="opt-grid">
              {([['fragile', 'adm.flag.fragile'], ['flammable', 'adm.flag.flammable'], ['lithiumBattery', 'adm.flag.lithium'], ['prop65', 'adm.flag.prop65']] as const).map(([k, label]) => <label key={k} className="opt"><span className="switch"><input type="checkbox" checked={f[k]} onChange={fieldChange(k)} /><span /></span><span>{t(label)}</span></label>)}
            </div>
            <details className="fold">
              <summary>{t('adm.products.moreInfo')}<Icon name="down" size={15} className="fold-caret" /></summary>
              <div className="fold-body">
                <div className="field"><label>{t('adm.products.manufacturer')}</label><input className="input" value={f.manufacturer} onChange={fieldChange('manufacturer')} /></div>
                <div className="field"><Lbl help="pHandling">{t('adm.products.handling')}</Lbl><input className="input" type="number" min="0" value={f.handlingDays} onChange={fieldChange('handlingDays')} placeholder={t('adm.products.handlingHint')} /></div>
                <div className="field"><Lbl help="pVideo">{t('adm.products.video')}</Lbl><VideoField value={f.videoUrl} onChange={(v) => set({ videoUrl: v })} /></div>
              </div>
            </details>
          </div>
        </div>
      </div>

      {canWrite && <div className="adm-sticky-bar"><Link className="btn btn-ghost" href={href('/admin/products')}>{t('common.cancel')}</Link><button className="btn" onClick={save} disabled={busy === 'save'}>{busy === 'save' ? <span className="spinner" /> : <><Icon name="check" size={17} />{t('common.save')}</>}</button></div>}
      <MediaPicker open={picker || replaceIdx !== null} onClose={() => { setPicker(false); setReplaceIdx(null); }} multiple={replaceIdx === null} selected={replaceIdx === null ? media.map((m) => m.id) : []}
        onPick={(items) => {
          if (replaceIdx === null) { setMedia((s) => [...s, ...items.filter((i) => !s.some((x) => x.id === i.id))]); return; }
          const it = items[0]; const idx = replaceIdx; if (!it) return;
          // La nouvelle photo prend la place de l'ancienne (même position) ; si elle était déjà dans la liste, elle n'est pas dupliquée.
          setMedia((s) => { const target = s[idx]; if (!target) return s; return s.map((x) => (x.id === target.id ? it : x)).filter((x, k, arr) => x.id !== it.id || arr.findIndex((y) => y.id === it.id) === k); });
        }} />
      <ConfirmModal open={trashAsk} onClose={() => setTrashAsk(false)} onConfirm={async () => { await del(`/admin/products/${id}`); router.push(href('/admin/products')); }} danger title={t('adm.deleteTitle')} text={t('adm.products.trashText')} confirmLabel={t('adm.trash')} />
    </div>
  );
}
