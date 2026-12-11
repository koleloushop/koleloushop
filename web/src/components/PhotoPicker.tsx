'use client';
import { useRef, useState } from 'react';
import { api, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/lib/toast';
import { compressImage } from '@/lib/compress-image';
import { Icon } from './Icon';

interface Item { id: string; preview: string }

/** Ajout de photos (retour, message) : envoi immédiat vers /me/photos, renvoie la liste des identifiants. */
export function PhotoPicker({ kind, max = 5, onChange }: { kind: 'return' | 'review' | 'message'; max?: number; onChange: (ids: string[]) => void }) {
  const { t } = useI18n();
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);

  const push = (next: Item[]) => { setItems(next); onChange(next.map((i) => i.id)); };

  const pick = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    let list = items;
    for (const file of Array.from(files).slice(0, max - items.length)) {
      try {
        const form = new FormData();
        form.append('file', await compressImage(file));
        const res = await api<{ id: string }>('/me/photos', { method: 'POST', form, query: { kind } });
        list = [...list, { id: res.id, preview: URL.createObjectURL(file) }];
        push(list);
      } catch (e) { toast.error(errorText(e)); }
    }
    setBusy(false);
    if (input.current) input.current.value = '';
  };

  return (
    <div className="row-wrap">
      {items.map((p) => (
        <div key={p.id} className="thumb pop-in" style={{ position: 'relative' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.preview} alt="" />
          <button type="button" className="btn btn-icon btn-sm" style={{ position: 'absolute', top: 2, right: 2, width: 24, minHeight: 24 }} onClick={() => push(items.filter((i) => i.id !== p.id))} aria-label={t('common.remove')}><Icon name="x" size={12} stroke={2.6} /></button>
        </div>
      ))}
      {items.length < max && (
        <button type="button" className="thumb" style={{ border: '2px dashed var(--border)', color: 'var(--accent)', cursor: 'pointer' }} onClick={() => input.current?.click()} disabled={busy} aria-label={t('photos.add')}>
          {busy ? <span className="spinner" /> : <Icon name="camera" size={22} />}
        </button>
      )}
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => void pick(e.target.files)} />
    </div>
  );
}
