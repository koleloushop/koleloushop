'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { fileUrl } from '@/lib/format';
import { imgUrl, type Img } from '@/lib/img';

export { imgUrl };

/**
 * Image responsive (AVIF → WebP → original) : le backend fournit déjà toutes les tailles.
 * Si l'image manque ou ne se charge pas (photo encore en traitement, fichier absent),
 * on affiche `fallback` au lieu de l'icône cassée et du texte alternatif posé sur la carte.
 */
export function Pic({ image, alt = '', sizes = '(min-width: 900px) 25vw, 50vw', eager, className, fallback = null, backdrop = false }: {
  image: Img; alt?: string; sizes?: string; eager?: boolean; className?: string; fallback?: ReactNode;
  /** Photo entière (jamais rognée) posée sur un fond flou tiré d'elle-même : pas de bande vide, quel que soit le format. */
  backdrop?: boolean;
}) {
  const url = imgUrl(image);
  const [broken, setBroken] = useState(false);
  const ref = useRef<HTMLImageElement>(null);

  // Nouvelle image : on retente. Une erreur survenue avant l'hydratation n'appelle pas onError, on la détecte ici.
  useEffect(() => {
    setBroken(false);
    const el = ref.current;
    if (el && el.complete && el.naturalWidth === 0) setBroken(true);
  }, [url]);

  if (!image || !url || broken) return <>{fallback}</>;
  const sources = typeof image === 'string' ? [] : image.sources || [];
  const set = (format: string) => sources.filter((s) => s.format === format).sort((a, b) => a.width - b.width).map((s) => `${fileUrl(s.url)} ${s.width}w`).join(', ');
  const avif = set('avif');
  const webp = set('webp');
  const w = typeof image === 'string' ? undefined : image.width;
  const h = typeof image === 'string' ? undefined : image.height;
  // le fond flou utilise la plus petite version : quelques Ko suffisent
  const tiny = sources.filter((s) => s.format === 'webp').sort((a, b) => a.width - b.width)[0];
  const pic = (
    <picture>
      {avif && <source type="image/avif" srcSet={avif} sizes={sizes} />}
      {webp && <source type="image/webp" srcSet={webp} sizes={sizes} />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={ref} src={url} alt={alt} width={w} height={h} loading={eager ? 'eager' : 'lazy'} decoding="async" className={className} onError={() => setBroken(true)} />
    </picture>
  );
  if (!backdrop) return pic;
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="pic-bg" src={tiny ? fileUrl(tiny.url) || url : url} alt="" aria-hidden="true" loading="lazy" decoding="async" />
      {pic}
    </>
  );
}
