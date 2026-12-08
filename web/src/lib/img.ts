import { fileUrl } from './format';
import type { MediaImage } from './types';

export type Img = MediaImage | string | null | undefined;

/** Adresse affichable d'une image (média du catalogue ou simple URL). Utilisable côté serveur comme côté client. */
export function imgUrl(i: Img): string | null {
  if (!i) return null;
  return fileUrl(typeof i === 'string' ? i : i.url);
}
