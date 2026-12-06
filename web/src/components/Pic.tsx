import { fileUrl } from '@/lib/format';
import type { MediaImage } from '@/lib/types';

type Img = MediaImage | string | null | undefined;

export function imgUrl(i: Img): string | null {
  if (!i) return null;
  return fileUrl(typeof i === 'string' ? i : i.url);
}

/** Image responsive (AVIF → WebP → original) : le backend fournit déjà toutes les tailles. */
export function Pic({ image, alt = '', sizes = '(min-width: 900px) 25vw, 50vw', eager, className }: { image: Img; alt?: string; sizes?: string; eager?: boolean; className?: string }) {
  if (!image) return null;
  const url = imgUrl(image);
  if (!url) return null;
  const sources = typeof image === 'string' ? [] : image.sources || [];
  const set = (format: string) => sources.filter((s) => s.format === format).sort((a, b) => a.width - b.width).map((s) => `${fileUrl(s.url)} ${s.width}w`).join(', ');
  const avif = set('avif');
  const webp = set('webp');
  const w = typeof image === 'string' ? undefined : image.width;
  const h = typeof image === 'string' ? undefined : image.height;
  return (
    <picture>
      {avif && <source type="image/avif" srcSet={avif} sizes={sizes} />}
      {webp && <source type="image/webp" srcSet={webp} sizes={sizes} />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt={alt} width={w} height={h} loading={eager ? 'eager' : 'lazy'} decoding="async" className={className} />
    </picture>
  );
}
