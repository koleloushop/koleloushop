'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/lib/toast';
import { compressImage } from '@/lib/compress-image';
import { fileUrl } from '@/lib/format';
import { Icon } from '../Icon';
import { InfoTip } from './InfoTip';
import { Modal } from '../Modal';
import { StatePager } from '../StatePager';

export interface MediaItem { id: string; url: string; width?: number; height?: number; status?: string; kind?: string; alt?: Record<string, string>; variants?: { format: string; width: number; url?: string; key: string }[]; quality?: { warnings?: string[] } }
export const mediaThumb = (m?: Pick<MediaItem, 'url' | 'variants'> | null, min = 300): string | null => {
  if (!m) return null;
  const v = (m.variants || []).filter((x) => x.format === 'webp').sort((a, b) => a.width - b.width).find((x) => x.width >= min);
  return fileUrl(v?.url || m.url);
};

/** Médiathèque en fenêtre : choisir une ou plusieurs photos, ou en envoyer de nouvelles (traitement automatique possible). */
export function MediaPicker({ open, onClose, onPick, multiple, selected = [] }: { open: boolean; onClose: () => void; onPick: (items: MediaItem[]) => void; multiple?: boolean; selected?: string[] }) {
  const { t } = useI18n();
  const toast = useToast();
  const [items, setItems] = useState<MediaItem[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [pick, setPick] = useState<MediaItem[]>([]);
  const [auto, setAuto] = useState(true);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try { const r = await api<{ items: MediaItem[]; pages: number }>('/admin/media', { query: { page, limit: 24 } }); setItems(r.items.filter((m) => m.kind !== 'document')); setPages(r.pages); } catch (e) { toast.error(errorText(e)); }
  }, [page, toast]);
  useEffect(() => { if (open) { setPick([]); void load(); } }, [open, load]);
  // Les photos en cours de traitement s'actualisent toutes seules.
  useEffect(() => { if (!open || !items.some((m) => m.status === 'PENDING' || m.status === 'PROCESSING')) return; const id = setTimeout(load, 2500); return () => clearTimeout(id); }, [open, items, load]);

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    // 2 envois en parallele ; le traitement se fait ensuite en tache de fond cote serveur.
    const queue = Array.from(files);
    const worker = async () => {
      for (let file = queue.shift(); file; file = queue.shift()) {
        try { const form = new FormData(); form.append('file', await compressImage(file)); await api('/admin/media', { method: 'POST', form, query: { auto: auto ? 1 : undefined } }); setPage(1); void load(); } catch (e) { toast.error(errorText(e)); }
      }
    };
    await Promise.all([worker(), worker()]);
    setBusy(false); setPage(1); void load();
    if (input.current) input.current.value = '';
  };
  const toggle = (m: MediaItem) => { if (m.status && m.status !== 'READY') return; setPick((p) => (multiple ? (p.some((x) => x.id === m.id) ? p.filter((x) => x.id !== m.id) : [...p, m]) : [m])); };

  return (
    <Modal open={open} onClose={onClose} wide title={t('adm.media.library')} footer={<><button className="btn btn-ghost" onClick={onClose}>{t('common.cancel')}</button><button className="btn" disabled={!pick.length} onClick={() => { onPick(pick); onClose(); }}>{t('adm.media.use', { n: pick.length })}</button></>}>
      <div className="stack">
        <div className="row-wrap">
          <button className="btn btn-soft btn-sm" onClick={() => input.current?.click()} disabled={busy}>{busy ? <span className="spinner" /> : <Icon name="upload" size={16} />}{t('adm.media.upload')}</button>
          <label className="row small"><span className="switch"><input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} /><span /></span>{t('adm.media.auto')}<InfoTip topic="mediaAuto" /></label>
          <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => void upload(e.target.files)} />
        </div>
        <div className="adm-gallery">
          {items.map((m) => { const on = pick.some((x) => x.id === m.id) || selected.includes(m.id); const src = mediaThumb(m, 200); return (
            <button key={m.id} type="button" className={`adm-img ${on ? 'sel' : ''}`} onClick={() => toggle(m)} aria-pressed={on}>
              {m.status === 'FAILED' ? <span className="badge badge-danger" style={{ position: 'absolute', inset: 0, margin: 'auto', height: 'fit-content', width: 'fit-content' }}><Icon name="alert" size={12} /> {t('adm.media.failedOne')}</span> : m.status && m.status !== 'READY' ? <span className="spinner" style={{ position: 'absolute', inset: 0, margin: 'auto' }} /> : src && /* eslint-disable-next-line @next/next/no-img-element */ <img src={src} alt="" loading="lazy" />}
              {on && <span className="tick"><Icon name="check" size={14} stroke={3} /></span>}
              {m.quality?.warnings?.length ? <span className="badge badge-warn" style={{ position: 'absolute', bottom: 4, left: 4 }}><Icon name="alert" size={10} /></span> : null}
            </button>
          ); })}
        </div>
        <StatePager page={page} pages={pages} onChange={setPage} />
      </div>
    </Modal>
  );
}
