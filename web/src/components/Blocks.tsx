import Link from 'next/link';
import { ProductRow } from './ProductCard';
import { Icon } from './Icon';
import { VideoCover } from './VideoCover';
import { Newsletter } from './Newsletter';
import { HeroSlider, type Slide } from './HeroSlider';
import { DeptCard, Lookbook, Showcase, deptLink, hairLink } from './Visuals';
import { fileUrl } from '@/lib/format';
import { VISUAL_SLOTS, slotImage } from '@/lib/visual-slots';
import type { Category, PageContent, ProductCard } from '@/lib/types';
import type { TFn } from '@/lib/translate';

export type BlockData = PageContent['blocks'][number] & { products?: ProductCard[]; href?: string };

const str = (v: unknown, d = '') => (typeof v === 'string' ? v : d);

export function Blocks({ blocks, categories, lang, t }: { blocks: BlockData[]; categories: Category[]; lang: string; t: TFn }) {
  const p = (path: string) => (/^https?:/.test(path) ? path : `/${lang}${path.startsWith('/') ? path : `/${path}`}`);
  return (
    <>
      {blocks.map((b, idx) => {
        const c = b.content || {};
        const cfg = b.config || {};
        switch (b.type) {
          case 'hero': {
            // 1re diapositive : textes et image de l'administration ; puis cheveux et cuisine,
            // dont les photos se remplacent aussi dans Admin → Contenu (sinon photos de la boutique).
            const custom = str(cfg.imageUrl) ? fileUrl(str(cfg.imageUrl))! : '';
            const [hair, kitchen] = VISUAL_SLOTS.hero;
            const slot = (s: typeof hair) => { const own = slotImage(cfg, s.key); return own ? { image: fileUrl(own)!, mobile: undefined, focus: '50% 35%' } : { image: s.image, mobile: s.mobile, focus: s.focus }; };
            const slides: Slide[] = [
              { eyebrow: str(c.eyebrow), title: str(c.title), text: str(c.text), button: str(c.button, t('common.seeMore')), href: p(str(cfg.url, '/departments')), image: custom || '/img/hero/beaute.webp', mobile: custom ? undefined : '/img/hero/beaute-m.webp', focus: custom ? str(cfg.focus, '50% 35%') : '50% 82%' },
              { eyebrow: t('home.hero.hair.eyebrow'), title: t('home.hero.hair.title'), text: t('home.hero.hair.text'), button: t('home.hero.hair.button'), href: p(hairLink(categories, `/search?q=${encodeURIComponent(t('home.looks.q.locs'))}`)), ...slot(hair) },
              { eyebrow: t('home.hero.kitchen.eyebrow'), title: t('home.hero.kitchen.title'), text: t('home.hero.kitchen.text'), button: t('home.hero.kitchen.button'), href: p(deptLink(categories, 'pot', '/departments')), ...slot(kitchen) },
            ];
            return (
              <div className="container" key={b.id}>
                <HeroSlider slides={slides} labels={{ prev: t('common.previous'), next: t('common.next'), go: t('home.hero.slide') }} />
              </div>
            );
          }
          case 'showcase':
            return <Showcase key={b.id} title={str(c.title)} config={cfg} categories={categories} p={p} t={t} />;
          case 'lookbook':
            return <Lookbook key={b.id} title={str(c.title)} text={str(c.text)} config={cfg} categories={categories} p={p} t={t} />;
          case 'promises':
            return (
              <div className="container" key={b.id}>
                <div className="promises">
                  {((c.items as { icon: string; title: string }[]) || []).map((it, i) => (
                    <div className="promise rise" key={i} style={{ ['--i' as string]: i }}><span className="ico"><Icon name={it.icon} size={20} /></span>{it.title}</div>
                  ))}
                </div>
              </div>
            );
          case 'categories':
            return (
              <section className="section" key={b.id}>
                <div className="container">
                  <div className="section-head"><h2>{str(c.title, t('nav.departments'))}</h2><Link href={p('/departments')} className="link-btn small">{t('common.seeAll')}</Link></div>
                  <div className="dept-grid">
                    {categories.map((cat, i) => <DeptCard key={cat.id} c={cat} href={p(`/c/${cat.slug}`)} t={t} i={i} />)}
                  </div>
                </div>
              </section>
            );
          case 'products':
          case 'collection':
            return b.products && b.products.length > 0 ? (
              <section className="section" key={b.id} style={{ paddingTop: idx === 0 ? undefined : 8 }}>
                <div className="container">
                  <div className="section-head"><h2>{str(c.title)}</h2>{b.href && <Link href={p(b.href)} className="link-btn small">{t('common.seeAll')}</Link>}</div>
                  <ProductRow items={b.products} />
                </div>
              </section>
            ) : null;
          case 'banner':
          case 'image':
            return str(cfg.imageUrl) || str(c.image) ? (
              <section className="section" key={b.id}>
                <div className="container">
                  <Link href={p(str(cfg.url, '/'))}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={fileUrl(str(cfg.imageUrl) || str(c.image))!} alt={str(c.title)} style={{ width: '100%', borderRadius: 'var(--radius-lg)' }} /></Link>
                </div>
              </section>
            ) : null;
          case 'video': {
            if (!str(cfg.videoUrl)) return null;
            const vertical = str(cfg.format, 'horizontal') === 'vertical';
            return (
              <section className="section" key={b.id}>
                <div className="container">
                  <div className={`vsection ${vertical ? 'vertical' : ''}`}>
                    <VideoCover imageUrl={str(cfg.imageUrl)} videoUrl={str(cfg.videoUrl)} vertical={vertical} label={str(c.title)} big />
                    <div className="vtext">
                      {str(c.title) && <h2>{str(c.title)}</h2>}
                      {str(c.text) && <p className="muted">{str(c.text)}</p>}
                      {str(c.button) && <Link href={p(str(cfg.url, '/departments'))} className="btn" style={{ justifySelf: 'start' }}>{str(c.button)}<Icon name="chev" size={16} /></Link>}
                    </div>
                  </div>
                </div>
              </section>
            );
          }
          case 'text':
          case 'richtext':
            return (
              <section className="section" key={b.id}>
                <div className="container" style={{ maxWidth: 820 }}>
                  {str(c.title) && <h2 style={{ marginBottom: 10 }}>{str(c.title)}</h2>}
                  <div className="rich" dangerouslySetInnerHTML={{ __html: str(c.html) || str(c.body) || str(c.text) }} />
                </div>
              </section>
            );
          case 'newsletter':
            return (
              <section className="section" key={b.id}>
                <div className="container">
                  <div className="card-flat center col" style={{ alignItems: 'center', padding: '32px 18px', background: 'var(--tint)' }}>
                    <Icon name="mail" size={34} style={{ color: 'var(--accent)' }} />
                    <h2>{str(c.title, t('footer.newsletter'))}</h2>
                    <p className="muted" style={{ maxWidth: 420 }}>{str(c.text, t('footer.newsletterNote'))}</p>
                    <div style={{ width: 'min(440px,100%)' }}><Newsletter /></div>
                  </div>
                </div>
              </section>
            );
          default:
            return null;
        }
      })}
    </>
  );
}
