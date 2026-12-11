'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/lib/toast';
import { compressImage } from '@/lib/compress-image';
import { Icon } from '@/components/Icon';
import { Modal, ConfirmModal } from '@/components/Modal';
import { PageHead, Tabs, StatePager } from '@/components/admin/ui';
import { I18nInput } from '@/components/admin/form';
import { autoTranslate, contentLocales } from '@/lib/content-locale';
import { mediaThumb, type MediaItem } from '@/components/admin/MediaPicker';
import { PhotoStudio, FramePreview, type FrameRow, type MediaFull } from '@/components/admin/PhotoStudio';
import { InfoTip } from '@/components/admin/InfoTip';

interface Folder { id: string; name: string; _count?: { media: number } }
interface Paged { items: MediaFull[]; pages: number; total: number }
type Tab = 'library' | 'frames' | 'trash';
const STYLES = ['line', 'passepartout', 'arch', 'polaroid', 'showcase', 'holiday'];

export default function MediaPage() {
  const { t, locale, languages } = useI18n();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>('library');
  const [items, setItems] = useState<MediaFull[]>([]);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [folder, setFolder] = useState('');
  const [unused, setUnused] = useState(false);
  const [sel, setSel] = useState<string[]>([]);
  const [studio, setStudio] = useState<string[] | null>(null);
  const [detail, setDetail] = useState<MediaFull | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [auto, setAuto] = useState(true);
  const [drag, setDrag] = useState(false);
  const [purge, setPurge] = useState<string | null>(null);
  const [newFolder, setNewFolder] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    if (tab === 'frames') return;
    setLoading(true);
    try {
      const r = await api<Paged>('/admin/media', { query: { page, limit: 36, folderId: folder || undefined, trash: tab === 'trash' ? 1 : undefined, unused: unused ? 1 : undefined } });
      setItems(r.items.filter((m) => m.kind !== 'document')); setPages(r.pages); setTotal(r.total);
    } catch (e) { toast.error(errorText(e)); }
    setLoading(false);
  }, [tab, page, folder, unused, toast]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { api<Folder[]>('/admin/media/folders').then(setFolders).catch(() => undefined); }, []);
  useEffect(() => { setPage(1); setSel([]); }, [tab, folder, unused]);
  // Les photos en cours de traitement se rafraîchissent seules.
  useEffect(() => {
    if (!items.some((m) => m.status === 'PENDING' || m.status === 'PROCESSING')) return;
    const id = setTimeout(load, 2200); return () => clearTimeout(id);
  }, [items, load]);

  const upload = async (files: FileList | File[] | null) => {
    const list = Array.from(files || []).filter((f) => f.type.startsWith('image/'));
    if (!list.length) return;
    setBusy(true);
    let ok = 0;
    for (const file of list) {
      try { const form = new FormData(); form.append('file', await compressImage(file)); await api('/admin/media', { method: 'POST', form, query: { auto: auto ? 1 : undefined, folderId: folder || undefined } }); ok++; } catch (e) { toast.error(errorText(e)); }
    }
    setBusy(false);
    if (ok) toast.ok(t('adm.media.uploaded', { n: ok }));
    if (input.current) input.current.value = '';
    setPage(1); void load();
  };

  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const trash = async (ids: string[]) => { try { await Promise.all(ids.map((id) => api(`/admin/media/${id}`, { method: 'DELETE' }))); setSel([]); setDetail(null); toast.ok(t('adm.media.trashed')); void load(); } catch (e) { toast.error(errorText(e)); } };
  const restore = async (ids: string[]) => { try { await Promise.all(ids.map((id) => api(`/admin/media/${id}/restore`, { method: 'POST', body: {} }))); setSel([]); void load(); } catch (e) { toast.error(errorText(e)); } };
  const doPurge = async () => { if (!purge) return; try { await api(`/admin/media/${purge}/purge`, { method: 'DELETE' }); toast.ok(t('adm.deleted')); setPurge(null); void load(); } catch (e) { toast.error(errorText(e)); setPurge(null); } };
  const moveTo = async (ids: string[], folderId: string) => { try { await Promise.all(ids.map((id) => api(`/admin/media/${id}`, { method: 'PATCH', body: { folderId: folderId || null } }))); setSel([]); void load(); } catch (e) { toast.error(errorText(e)); } };

  const folderSelect = (
    <select className="select" style={{ width: 'auto', minWidth: 150 }} value={folder} onChange={(e) => setFolder(e.target.value)} aria-label={t('adm.media.folder')}>
      <option value="">{t('adm.media.allFolders')}</option>
      <option value="root">{t('adm.media.noFolder')}</option>
      {folders.map((f) => <option key={f.id} value={f.id}>{f.name}{f._count ? ` (${f._count.media})` : ''}</option>)}
    </select>
  );

  return (
    <div
      onDragOver={(e) => { if (tab === 'library') { e.preventDefault(); setDrag(true); } }}
      onDragLeave={(e) => { if (e.currentTarget === e.target) setDrag(false); }}
      onDrop={(e) => { e.preventDefault(); setDrag(false); if (tab === 'library') void upload(e.dataTransfer.files); }}
    >
      <PageHead title={t('adm.media.title')} sub={t('adm.media.sub')} actions={tab === 'library' ? <>
        <label className="row small"><span className="switch"><input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} /><span /></span><span title={t('adm.media.autoHint')}>{t('adm.media.auto')}</span><InfoTip topic="mediaAuto" /></label>
        <button className="btn" onClick={() => input.current?.click()} disabled={busy}>{busy ? <span className="spinner" /> : <Icon name="upload" size={18} />}{t('adm.media.upload')}</button>
        <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => void upload(e.target.files)} />
      </> : null} />

      <Tabs value={tab} onChange={setTab} items={[{ key: 'library', label: t('adm.media.library') }, { key: 'frames', label: t('adm.media.frames') }, { key: 'trash', label: t('adm.trash') }]} />

      {tab === 'frames' ? <Frames /> : (
        <div className="stack" style={{ marginTop: 14 }}>
          <div className="row-wrap">
            {folderSelect}
            <button className={`chip ${unused ? 'active' : ''}`} onClick={() => setUnused((v) => !v)}>{t('adm.media.unused')}</button>
            {tab === 'library' && <button className="btn btn-soft btn-sm" onClick={() => setNewFolder(true)}><Icon name="plus" size={16} />{t('adm.media.newFolder')}</button>}
            <span className="muted small" style={{ marginLeft: 'auto' }}>{t('adm.media.count', { n: total })}</span>
          </div>

          {sel.length > 0 && (
            <div className="card row-wrap" style={{ padding: 12, position: 'sticky', top: 8, zIndex: 5, animation: 'fade-up .25s var(--ease) both' }}>
              <b>{t('adm.selected', { n: sel.length })}</b>
              {tab === 'library' ? <>
                <button className="btn btn-sm" onClick={() => setStudio(sel)}><Icon name="sparkles" size={16} />{t('adm.media.retouch')}</button>
                <select className="select" style={{ width: 'auto', minHeight: 40 }} value="" onChange={(e) => { if (e.target.value !== '') void moveTo(sel, e.target.value === '__root' ? '' : e.target.value); }} aria-label={t('adm.media.moveTo')}>
                  <option value="">{t('adm.media.moveTo')}</option><option value="__root">{t('adm.media.noFolder')}</option>{folders.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                </select>
                <button className="btn btn-sm btn-danger" onClick={() => void trash(sel)}><Icon name="trash" size={16} />{t('adm.media.toTrash')}</button>
              </> : <button className="btn btn-sm" onClick={() => void restore(sel)}><Icon name="refresh" size={16} />{t('adm.restore')}</button>}
              <button className="btn btn-sm btn-ghost" onClick={() => setSel([])}>{t('common.cancel')}</button>
            </div>
          )}

          {loading && !items.length ? <div className="adm-gallery big">{Array.from({ length: 12 }).map((_, i) => <div key={i} className="skeleton" style={{ aspectRatio: '1', borderRadius: 16 }} />)}</div>
            : !items.length ? (
              <div className={`empty card ${drag ? 'drop' : ''}`}>
                <Icon name="image" size={54} /><p>{tab === 'trash' ? t('adm.media.trashEmpty') : t('adm.media.empty')}</p>
                {tab === 'library' && <button className="btn" onClick={() => input.current?.click()}><Icon name="upload" size={18} />{t('adm.media.upload')}</button>}
              </div>
            ) : (
              <div className="adm-gallery big">
                {items.map((m) => {
                  const on = sel.includes(m.id); const src = mediaThumb(m, 300); const pending = m.status && m.status !== 'READY';
                  return (
                    <div key={m.id} className={`adm-img ${on ? 'sel' : ''}`} style={{ animation: 'fade-up .3s var(--ease) both' }}>
                      <button type="button" style={{ position: 'absolute', inset: 0 }} aria-label={t('adm.media.open')} onClick={() => (sel.length ? toggle(m.id) : setDetail(m))}>
                        {pending ? <span className="spinner" style={{ position: 'absolute', inset: 0, margin: 'auto' }} /> : src && /* eslint-disable-next-line @next/next/no-img-element */ <img src={src} alt={m.alt?.[locale] || ''} loading="lazy" />}
                        {m.status === 'FAILED' && <span className="badge badge-danger" style={{ position: 'absolute', bottom: 6, right: 6 }}>{t('adm.media.failed')}</span>}
                        {m.quality?.warnings?.length ? <span className="badge badge-warn" style={{ position: 'absolute', top: 6, right: 6 }}><Icon name="alert" size={11} /></span> : null}
                        <span className="adm-cap">{m.width}×{m.height}</span>
                      </button>
                      <button type="button" className="adm-check" onClick={() => toggle(m.id)} aria-pressed={on} aria-label={t('adm.media.select')}>{on && <Icon name="check" size={14} stroke={3} />}</button>
                    </div>
                  );
                })}
              </div>
            )}
          <StatePager page={page} pages={pages} onChange={setPage} />
        </div>
      )}

      {drag && <div className="overlay" style={{ pointerEvents: 'none', display: 'grid', placeItems: 'center' }}><div className="card" style={{ padding: 32, textAlign: 'center' }}><Icon name="upload" size={48} /><h3>{t('adm.media.drop')}</h3></div></div>}

      {detail && <Detail media={detail} folders={folders} languages={languages.map((l) => l.code)} trashTab={tab === 'trash'} onClose={() => setDetail(null)} onStudio={() => { setStudio([detail.id]); setDetail(null); }}
        onTrash={() => void trash([detail.id])} onRestore={() => { void restore([detail.id]); setDetail(null); }} onPurge={() => { setPurge(detail.id); setDetail(null); }} onSaved={() => { setDetail(null); void load(); }} />}
      {studio && <PhotoStudio ids={studio} onClose={() => setStudio(null)} onDone={() => { setStudio(null); setSel([]); void load(); }} />}
      <ConfirmModal open={!!purge} onClose={() => setPurge(null)} onConfirm={doPurge} danger title={t('adm.media.purgeTitle')} text={t('adm.media.purgeText')} confirmLabel={t('adm.delete')} />
      <FolderModal open={newFolder} onClose={() => setNewFolder(false)} onDone={(f) => { setNewFolder(false); setFolders((x) => [...x, f]); }} />
    </div>
  );
}

/** Fiche d'une photo : aperçu, texte alternatif par langue, dossier, usages. */
function Detail({ media, folders, languages, trashTab, onClose, onStudio, onTrash, onRestore, onPurge, onSaved }: {
  media: MediaFull; folders: Folder[]; languages: string[]; trashTab: boolean; onClose: () => void; onStudio: () => void; onTrash: () => void; onRestore: () => void; onPurge: () => void; onSaved: () => void;
}) {
  const { t, languages: langs } = useI18n();
  const toast = useToast();
  const [full, setFull] = useState<(MediaFull & { products?: unknown[] }) | null>(null);
  const [alt, setAlt] = useState<Record<string, string>>(() => Object.fromEntries(languages.map((l) => [l, media.alt?.[l] || ''])));
  const [folderId, setFolderId] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => { api<MediaFull & { products?: unknown[]; folderId?: string | null }>(`/admin/media/${media.id}`).then((m) => { setFull(m); setFolderId(m.folderId || ''); }).catch(() => undefined); }, [media.id]);
  const save = async () => {
    setSaving(true);
    try {
      // Texte alternatif écrit en français, traduit dans les autres langues.
      const { main, others } = contentLocales(langs);
      const tr = (await autoTranslate({ alt: { value: alt, initial: media.alt || {} } }, main, others)).alt;
      await api(`/admin/media/${media.id}`, { method: 'PATCH', body: { alt: Object.fromEntries(Object.entries(tr).filter(([, v]) => v.trim())), folderId: folderId || null } }); toast.ok(t('adm.saved')); onSaved();
    }
    catch (e) { toast.error(errorText(e)); }
    setSaving(false);
  };
  const src = mediaThumb(media, 800);
  const sz = (full as unknown as { size?: number } | null)?.size; const kb = sz ? Math.round(sz / 1024) : null;
  return (
    <Modal open onClose={onClose} wide title={t('adm.media.detail')} footer={trashTab ? <>
      <button className="btn btn-danger" onClick={onPurge}><Icon name="trash" size={16} />{t('adm.delete')}</button>
      <button className="btn" onClick={onRestore}><Icon name="refresh" size={16} />{t('adm.restore')}</button>
    </> : <>
      <button className="btn btn-ghost btn-danger" onClick={onTrash}><Icon name="trash" size={16} />{t('adm.media.toTrash')}</button>
      <button className="btn btn-soft" onClick={onStudio}><Icon name="sparkles" size={16} />{t('adm.media.retouch')}</button>
      <button className="btn" onClick={save} disabled={saving}>{saving ? <span className="spinner" /> : t('common.save')}</button>
    </>}>
      <div className="adm-split">
        <div className="st-canvas" style={{ maxHeight: '60vh' }}>{src && /* eslint-disable-next-line @next/next/no-img-element */ <img className="st-img" src={src} alt="" />}</div>
        <div className="stack">
          <div className="row-wrap small muted"><span className="badge">{media.width}×{media.height}</span>{kb !== null && <span className="badge">{kb} Ko</span>}{(full?.products?.length ?? 0) > 0 && <span className="badge badge-ok">{t('adm.media.usedIn', { n: full?.products?.length ?? 0 })}</span>}</div>
          {media.quality?.warnings?.length ? <div className="row-wrap">{media.quality.warnings.map((w) => <span key={w} className="badge badge-warn"><Icon name="alert" size={12} />{t(`adm.quality.${w}`)}</span>)}</div> : null}
          {!trashTab && <>
            <label className="field"><span>{t('adm.media.folder')}</span>
              <select className="select" value={folderId} onChange={(e) => setFolderId(e.target.value)}><option value="">{t('adm.media.noFolder')}</option>{folders.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select>
            </label>
            <div className="stack" style={{ gap: 8 }}>
              <b className="small">{t('adm.media.alt')}</b>
              <I18nInput value={alt} onChange={setAlt} placeholder={t('adm.media.altHint')} maxLength={140} />
            </div>
          </>}
        </div>
      </div>
    </Modal>
  );
}

function FolderModal({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: (f: Folder) => void }) {
  const { t } = useI18n();
  const toast = useToast();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const go = async () => { if (!name.trim()) return; setBusy(true); try { const f = await api<Folder>('/admin/media/folders', { method: 'POST', body: { name: name.trim() } }); setName(''); onDone(f); } catch (e) { toast.error(errorText(e)); } setBusy(false); };
  return (
    <Modal open={open} onClose={onClose} title={t('adm.media.newFolder')} footer={<><button className="btn btn-ghost" onClick={onClose}>{t('common.cancel')}</button><button className="btn" onClick={go} disabled={busy || !name.trim()}>{busy ? <span className="spinner" /> : t('adm.add')}</button></>}>
      <input className="input" autoFocus maxLength={60} value={name} placeholder={t('adm.media.folderName')} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') void go(); }} />
    </Modal>
  );
}

/** Cadres : modèles intégrés (activables) et cadres personnalisés. */
function Frames() {
  const { t, locale, languages } = useI18n();
  const toast = useToast();
  const [rows, setRows] = useState<FrameRow[] | null>(null);
  const [edit, setEdit] = useState<Partial<FrameRow> | null>(null);
  const [del, setDel] = useState<FrameRow | null>(null);
  const load = useCallback(() => { api<FrameRow[]>('/admin/media/frames').then(setRows).catch((e) => toast.error(errorText(e))); }, [toast]);
  useEffect(() => { load(); }, [load]);
  const nm = (f: FrameRow) => f.name?.[locale] || f.name?.fr || f.name?.en || f.key;
  const toggle = async (f: FrameRow) => { try { await api(`/admin/media/frames/${f.id}`, { method: 'PATCH', body: { isActive: f.isActive === false } }); load(); } catch (e) { toast.error(errorText(e)); } };
  const remove = async () => { if (!del) return; try { await api(`/admin/media/frames/${del.id}`, { method: 'DELETE' }); setDel(null); load(); } catch (e) { toast.error(errorText(e)); setDel(null); } };
  return (
    <div className="stack" style={{ marginTop: 14 }}>
      <div className="spread"><p className="muted small" style={{ margin: 0 }}>{t('adm.frames.sub')}</p><button className="btn btn-sm" onClick={() => setEdit({ style: 'passepartout', config: { color: '#531B24', paper: '#FFFFFF', accent: '#C9A45C' }, name: {} })}><Icon name="plus" size={16} />{t('adm.frames.add')}</button></div>
      {!rows ? <div className="adm-gallery big">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: 190, borderRadius: 18 }} />)}</div> : (
        <div className="adm-gallery big">
          {rows.map((f) => (
            <div key={f.id} className="card" style={{ padding: 12, display: 'grid', gap: 10, opacity: f.isActive === false ? .55 : 1 }}>
              <FramePreview frame={f} />
              <div><b className="small">{nm(f)}</b><div className="muted small">{t(`adm.frames.style.${f.style}`)}</div></div>
              <div className="spread">
                <label className="row small"><span className="switch"><input type="checkbox" checked={f.isActive !== false} onChange={() => void toggle(f)} /><span /></span></label>
                <div className="row">
                  <button className="btn btn-icon btn-sm btn-ghost" onClick={() => setEdit(f)} aria-label={t('common.edit')}><Icon name="pencil" size={16} /></button>
                  {!f.isSystem && <button className="btn btn-icon btn-sm btn-ghost" onClick={() => setDel(f)} aria-label={t('adm.delete')}><Icon name="trash" size={16} /></button>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      {edit && <FrameForm frame={edit} codes={languages.map((l) => l.code)} onClose={() => setEdit(null)} onDone={() => { setEdit(null); load(); }} />}
      <ConfirmModal open={!!del} onClose={() => setDel(null)} onConfirm={remove} danger title={t('adm.deleteTitle')} text={del ? nm(del) : ''} confirmLabel={t('adm.delete')} />
    </div>
  );
}

function FrameForm({ frame, codes, onClose, onDone }: { frame: Partial<FrameRow>; codes: string[]; onClose: () => void; onDone: () => void }) {
  const { t, languages } = useI18n();
  const toast = useToast();
  const [name, setName] = useState<Record<string, string>>(() => Object.fromEntries(codes.map((c) => [c, frame.name?.[c] || ''])));
  const [style, setStyle] = useState(frame.style || 'line');
  const [cfg, setCfg] = useState<Record<string, string>>({ color: '#531B24', paper: '#FFFFFF', accent: '#C9A45C', ...(frame.config || {}) });
  const [busy, setBusy] = useState(false);
  const isNew = !frame.id;
  const preview = useMemo(() => ({ style, config: cfg }), [style, cfg]);
  const save = async () => {
    if (!Object.values(name).some((v) => v.trim())) { toast.error(t('adm.frames.nameRequired')); return; }
    setBusy(true);
    try {
      const { main, others } = contentLocales(languages);
      const tr = (await autoTranslate({ name: { value: name, initial: (frame.name || {}) as Record<string, string> } }, main, others)).name;
      const nm = Object.fromEntries(Object.entries(tr).filter(([, v]) => v.trim()));
      const body = { name: nm, style, config: cfg };
      if (isNew) await api('/admin/media/frames/styled', { method: 'POST', body }); else await api(`/admin/media/frames/${frame.id}`, { method: 'PATCH', body });
      toast.ok(t('adm.saved')); onDone();
    } catch (e) { toast.error(errorText(e)); }
    setBusy(false);
  };
  const colors: [string, string][] = [['color', t('adm.frames.color')], ['paper', t('adm.frames.paper')], ['accent', t('adm.frames.accent')]];
  return (
    <Modal open onClose={onClose} title={isNew ? t('adm.frames.add') : t('adm.frames.edit')} footer={<><button className="btn btn-ghost" onClick={onClose}>{t('common.cancel')}</button><button className="btn" onClick={save} disabled={busy}>{busy ? <span className="spinner" /> : t('common.save')}</button></>}>
      <div className="stack">
        <div style={{ width: 150, margin: '0 auto' }}><FramePreview frame={preview} /></div>
        <I18nInput value={name} onChange={setName} placeholder={t('adm.frames.name')} maxLength={40} />
        <div className="row-wrap">{STYLES.map((s) => <button key={s} className={`chip ${style === s ? 'active' : ''}`} onClick={() => setStyle(s)}>{t(`adm.frames.style.${s}`)}</button>)}</div>
        <div className="row-wrap">{colors.map(([k, label]) => <label key={k} className="row small"><input type="color" className="st-color" value={cfg[k] || '#FFFFFF'} onChange={(e) => setCfg({ ...cfg, [k]: e.target.value.toUpperCase() })} />{label}</label>)}</div>
        {style === 'polaroid' && <input className="input" maxLength={32} value={cfg.caption || ''} placeholder={t('adm.frames.caption')} onChange={(e) => setCfg({ ...cfg, caption: e.target.value })} />}
      </div>
    </Modal>
  );
}
