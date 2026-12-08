/**
 * Emplacements photo des blocs « éditoriaux » de l'accueil. Chaque photo est remplaçable dans
 * Admin → Contenu (config.images[slot] du bloc) ; sans choix, la photo d'origine de la boutique s'affiche.
 * Les textes associés se modifient dans Admin → Langues (clés indiquées en commentaire).
 */
export interface VisualSlot { key: string; label: string; image: string; mobile?: string; focus: string }

export const VISUAL_SLOTS: Record<'hero' | 'showcase' | 'lookbook', VisualSlot[]> = {
  // Diapositive 1 : image du champ « Image » du bloc (config.imageUrl). Diapositives 2 et 3 : home.hero.hair.*, home.hero.kitchen.*
  hero: [
    { key: 'hair', label: 'adm.slot.hero.hair', image: '/img/hero/cheveux.webp', mobile: '/img/hero/cheveux-m.webp', focus: '50% 28%' },
    { key: 'kitchen', label: 'adm.slot.hero.kitchen', image: '/img/hero/cuisine.webp', mobile: '/img/hero/cuisine-m.webp', focus: '50% 45%' },
  ],
  // Textes : home.show.<key>.eyebrow / .title
  showcase: [
    { key: 'beauty', label: 'adm.slot.show.beauty', image: '/img/showcase/beaute.webp', focus: '30% 30%' },
    { key: 'kitchen', label: 'adm.slot.show.kitchen', image: '/img/showcase/cuisine.webp', focus: '50% 40%' },
    { key: 'care', label: 'adm.slot.show.care', image: '/img/showcase/soin.webp', focus: '50% 35%' },
  ],
  // Textes : home.looks.<key> ; recherche : home.looks.q.<key>
  lookbook: [
    { key: 'locs', label: 'home.looks.locs', image: '/img/looks/locs-tropical.webp', focus: '50% 30%' },
    { key: 'box', label: 'home.looks.box', image: '/img/looks/box-braids.webp', focus: '50% 30%' },
    { key: 'feedin', label: 'home.looks.feedin', image: '/img/looks/tresses-feed-in.webp', focus: '50% 30%' },
    { key: 'locs2', label: 'home.looks.locs2', image: '/img/looks/locs-sourire.webp', focus: '50% 30%' },
    { key: 'cornrows', label: 'home.looks.cornrows', image: '/img/looks/tresses-collees.webp', focus: '50% 30%' },
    { key: 'updo', label: 'home.looks.updo', image: '/img/looks/locs-chignon.webp', focus: '50% 30%' },
  ],
};

/** Photo choisie par l'admin pour un emplacement (adresse brute, à passer dans fileUrl). */
export function slotImage(config: Record<string, unknown> | undefined, key: string): string {
  const images = config?.images;
  if (!images || typeof images !== 'object') return '';
  const v = (images as Record<string, unknown>)[key];
  return typeof v === 'string' ? v : '';
}
