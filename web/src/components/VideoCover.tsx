'use client';
import { useEffect, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '@/lib/i18n';
import { parseVideo, type VideoSource } from '@/lib/video';
import { fileUrl } from '@/lib/format';
import { Icon } from './Icon';

/** Lecteur plein écran : iframe YouTube / Vimeo ou balise <video>. Échap ou toucher le fond pour fermer. */
export function VideoPlayer({ video, poster, vertical, label, onClose }: { video: VideoSource; poster?: string | null; vertical?: boolean; label?: string; onClose: () => void }) {
  const { t } = useI18n();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [onClose]);
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div className="vplayer" role="dialog" aria-modal="true" aria-label={label || t('video.watch')} onClick={onClose}>
      <button type="button" className="vplayer-x" aria-label={t('common.close')} onClick={onClose}><Icon name="x" size={22} stroke={2.4} /></button>
      <div className={`vplayer-box ${vertical ? 'vertical' : ''}`} onClick={(e) => e.stopPropagation()}>
        {video.kind === 'file'
          ? <video src={video.src} controls autoPlay playsInline preload="metadata" poster={poster || undefined} />
          : <iframe src={video.embedUrl} title={label || 'Video'} allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />}
      </div>
    </div>,
    document.body,
  );
}

/**
 * Photo + vidéo : avec une vidéo, la photo sert d'affiche et un bouton ▶ animé ouvre le lecteur ;
 * sans photo, 1re image de la vidéo (fichier) ou miniature YouTube ; sans vidéo, simple photo.
 * `className` / `style` portent le cadre (ratio, arrondis).
 */
export function VideoCover({ imageUrl, videoUrl, vertical = false, label, className = '', style, big = false }: { imageUrl?: string | null; videoUrl?: string | null; vertical?: boolean; label?: string; className?: string; style?: CSSProperties; big?: boolean }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const video = parseVideo(videoUrl);
  const poster = fileUrl(imageUrl) || video?.thumb || null;
  if (!poster && !video) return null;
  const visual = poster
    /* eslint-disable-next-line @next/next/no-img-element */
    ? <img src={poster} alt={video ? '' : label || ''} loading="lazy" />
    : video?.kind === 'file' ? <video src={`${video.src}#t=0.5`} muted playsInline preload="metadata" /> : <span className="vcover-fallback" />;
  if (!video) return <div className={`vcover ${className}`} style={style}>{visual}</div>;
  return (
    <>
      <button type="button" className={`vcover vcover-play ${className}`} style={style} onClick={() => setOpen(true)} aria-label={`${t('video.watch')}${label ? ` : ${label}` : ''}`}>
        {visual}
        <span className="vcover-shade" aria-hidden />
        <span className={`vplay ${big ? 'big' : ''}`} aria-hidden><i /><b><Icon name="play" size={big ? 30 : 24} /></b></span>
        <span className="vpill"><Icon name="play" size={12} />{t('video.watch')}</span>
      </button>
      {open && <VideoPlayer video={video} poster={poster} vertical={vertical} label={label} onClose={() => setOpen(false)} />}
    </>
  );
}
