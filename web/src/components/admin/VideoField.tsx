'use client';
import { useRef, useState } from 'react';
import { errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/lib/toast';
import { parseVideo } from '@/lib/video';
import { uploadVideo, VIDEO_ACCEPT, VIDEO_MAX_BYTES } from '@/lib/video-upload';
import { Icon } from '../Icon';
import { VideoCover } from '../VideoCover';

/**
 * Champ vidéo de l'administration : téléverser un fichier (MP4 conseillé, 100 Mo max, envoyé par morceaux
 * avec barre de progression) ou coller un lien YouTube / Vimeo. Aperçu cliquable une fois la vidéo en place.
 */
export function VideoField({ value, onChange, poster }: { value: string; onChange: (v: string) => void; poster?: string | null }) {
  const { t } = useI18n();
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const abort = useRef<AbortController | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const video = parseVideo(value);

  const send = async (file?: File | null) => {
    if (!file) return;
    abort.current = new AbortController();
    setProgress(0);
    try {
      const done = await uploadVideo(file, setProgress, abort.current.signal);
      onChange(done.url);
      toast.ok(t('video.uploaded'));
    } catch (e) {
      if ((e as Error).name !== 'AbortError') toast.error(errorText(e));
    }
    setProgress(null);
    if (input.current) input.current.value = '';
  };

  return (
    <div className="vfield">
      {progress !== null ? (
        <div className="vfield-progress" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
          <div className="row spread small"><b>{t('video.sending', { n: progress })}</b><button type="button" className="btn btn-ghost btn-sm" onClick={() => abort.current?.abort()}>{t('common.cancel')}</button></div>
          <div className="vfield-bar"><i style={{ width: `${progress}%` }} /></div>
        </div>
      ) : (
        <>
          {video && <VideoCover videoUrl={value} imageUrl={poster} className="vfield-prev" label={t('video.preview')} />}
          <div className="row-wrap">
            <button type="button" className="btn btn-soft btn-sm" onClick={() => input.current?.click()}><Icon name="upload" size={16} />{t(video ? 'video.replace' : 'video.upload')}</button>
            {value && <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange('')}>{t('common.remove')}</button>}
          </div>
          <input className="input" type="url" value={value} onChange={(e) => onChange(e.target.value.trim())} placeholder={t('video.linkPh')} aria-label={t('video.link')} />
          {value && !video && <span className="small" style={{ color: 'var(--danger, #c0392b)' }}>{t('video.badLink')}</span>}
          <span className="muted xs">{t('video.hint', { n: Math.round(VIDEO_MAX_BYTES / 1024 / 1024) })}</span>
        </>
      )}
      <input ref={input} type="file" accept={VIDEO_ACCEPT} hidden onChange={(e) => void send(e.target.files?.[0])} />
    </div>
  );
}
