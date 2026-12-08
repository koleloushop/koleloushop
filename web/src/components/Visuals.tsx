import Link from 'next/link';
import { Icon } from './Icon';
import { fileUrl } from '@/lib/format';
import type { Category } from '@/lib/types';
import type { TFn } from '@/lib/translate';
import { VISUAL_SLOTS, slotImage } from '@/lib/visual-slots';

/**
 * Photos de la boutique (dossier public/img) : rayons, vitrine et inspiration coiffures.
 * Une image choisie dans l'administration (rayon, ou emplacement photo du bloc) reste toujours prioritaire.
 */
const DEPT_PHOTOS = ['sparkles', 'pot', 'plug', 'home', 'bag', 'baby', 'gift', 'tag', 'hair', 'face'];
const DEPT_ALIAS: Record<string, string> = { utensils: 'pot', lamp: 'home', shirt: 'bag' };

/** Photo d'un rayon : image de l'admin, sinon photo de la boutique liée à l'icône du rayon. */
export function deptPhoto(icon?: string | null, imageUrl?: string | null): string {
  if (imageUrl) return fileUrl(imageUrl) || imageUrl;
  const key = DEPT_ALIAS[icon || ''] || icon || '';
  return `/img/dept/${DEPT_PHOTOS.includes(key) ? key : 'gift'}.webp`;
}

/** Lien vers le premier rayon qui porte l'icône donnée (ex. « pot » = cuisine). */
export function deptLink(categories: Category[], icon: string, fallback: string) {
  const c = categories.find((x) => x.icon === icon);
  return c ? `/c/${c.slug}` : fallback;
}

/** Lien vers le sous-rayon « Cheveux » (quelle que soit la langue), sinon une recherche. */
export function hairLink(categories: Category[], fallback: string) {
  for (const c of categories) {
    const k = c.children.find((x) => ['cheveux', 'hair', 'cabello'].includes(x.slug));
    if (k) return `/c/${k.slug}`;
  }
  return fallback;
}

/** Carte photo d'un rayon (accueil et page « Rayons »). */
export function DeptCard({ c, href, t, i }: { c: Category; href: string; t: TFn; i: number }) {
  return (
    <Link href={href} className="dcard rise" style={{ ['--i' as string]: i }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={deptPhoto(c.icon, c.imageUrl)} alt="" loading={i < 4 ? 'eager' : 'lazy'} decoding="async" />
      <span className="dcard-shade" />
      <span className="dcard-body">
        <span className="dcard-name">{c.name}</span>
        <span className="dcard-n">{t(c.productCount === 1 ? 'dept.product' : 'dept.products', { count: c.productCount })}</span>
      </span>
      <span className="dcard-go" aria-hidden="true"><Icon name="chev" size={18} /></span>
    </Link>
  );
}

/** Vitrine éditoriale : 3 grandes photos (beauté, cuisine, soin), remplaçables dans Admin → Contenu. */
export function Showcase({ title, config, categories, p, t }: { title: string; config?: Record<string, unknown>; categories: Category[]; p: (path: string) => string; t: TFn }) {
  const links: Record<string, string> = {
    beauty: deptLink(categories, 'sparkles', '/departments'),
    kitchen: deptLink(categories, 'pot', '/departments'),
    care: `/search?q=${encodeURIComponent(t('home.show.care.q'))}`,
  };
  const tiles = VISUAL_SLOTS.showcase.map((s) => {
    const own = slotImage(config, s.key);
    return { key: s.key, img: own ? fileUrl(own)! : s.image, focus: own ? '50% 35%' : s.focus, to: links[s.key] };
  });
  return (
    <section className="section">
      <div className="container">
        {title && <div className="section-head"><h2>{title}</h2></div>}
        <div className="showcase">
          {tiles.map((x, i) => (
            <Link key={x.key} href={p(x.to)} className={`show-tile rise ${i === 0 ? 'big' : ''}`} style={{ ['--i' as string]: i, ['--focus' as string]: x.focus }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={x.img} alt="" loading="lazy" decoding="async" />
              <span className="show-shade" />
              <span className="show-body">
                <span className="show-eyebrow">{t(`home.show.${x.key}.eyebrow`)}</span>
                <span className="show-title">{t(`home.show.${x.key}.title`)}</span>
                <span className="show-cta">{t('home.discover')}<Icon name="chev" size={16} /></span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Inspiration coiffures : galerie de looks qui renvoie vers les mèches (photos remplaçables dans Admin → Contenu). */
export function Lookbook({ title, text, config, categories, p, t }: { title: string; text: string; config?: Record<string, unknown>; categories: Category[]; p: (path: string) => string; t: TFn }) {
  const looks = VISUAL_SLOTS.lookbook.map((s) => { const own = slotImage(config, s.key); return { key: s.key, img: own ? fileUrl(own)! : s.image }; });
  return (
    <section className="section">
      <div className="container">
        <div className="look-head">
          <div>
            <span className="eyebrow">{t('home.looks.eyebrow')}</span>
            <h2>{title || t('home.looks.title')}</h2>
            {text && <p className="muted" style={{ maxWidth: 520, marginTop: 6 }}>{text}</p>}
          </div>
          <Link href={p(hairLink(categories, `/search?q=${encodeURIComponent(t('home.looks.q.locs'))}`))} className="btn btn-soft">{t('home.looks.cta')}<Icon name="chev" size={16} /></Link>
        </div>
        <div className="looks">
          {looks.map((l, i) => (
            <Link key={l.key} href={p(`/search?q=${encodeURIComponent(t(`home.looks.q.${l.key}`))}`)} className="look rise" style={{ ['--i' as string]: i }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={l.img} alt={t(`home.looks.${l.key}`)} loading="lazy" decoding="async" />
              <span className="look-tag">{t(`home.looks.${l.key}`)}</span>
              <span className="look-shop" aria-label={t('home.looks.shop')}><Icon name="bag" size={15} /><span className="look-shop-txt">{t('home.looks.shop')}</span></span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
