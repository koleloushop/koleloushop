import Link from 'next/link';
import { ProductRow } from './ProductCard';
import { Icon } from './Icon';
import { DeptArt, ART_FOR_HERO } from './ProductArt';
import { Newsletter } from './Newsletter';
import { fileUrl } from '@/lib/format';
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
          case 'hero':
            return (
              <div className="container" key={b.id}>
                <section className="hero rise">
                  <span className="blob" style={{ width: 220, height: 220, right: '8%', top: '-60px' }} />
                  <span className="blob" style={{ width: 120, height: 120, right: '40%', bottom: '-30px', animationDelay: '-3s' }} />
                  {str(cfg.imageUrl) && /* eslint-disable-next-line @next/next/no-img-element */ <img src={fileUrl(str(cfg.imageUrl))!} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: .35 }} />}
                  <span className="eyebrow">{str(c.eyebrow)}</span>
                  <h1>{str(c.title)}</h1>
                  <p>{str(c.text)}</p>
                  <Link href={p(str(cfg.url, '/departments'))} className="btn btn-lg">{str(c.button, t('common.seeMore'))}<Icon name="chev" size={18} /></Link>
                  <div className="art float" aria-hidden="true"><ART_FOR_HERO /></div>
                </section>
              </div>
            );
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
                    {categories.map((cat, i) => (
                      <Link key={cat.id} href={p(`/c/${cat.slug}`)} className="dept rise" style={{ ['--dept' as string]: cat.color || undefined, ['--i' as string]: i }}>
                        <span className="ico">{cat.imageUrl ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={fileUrl(cat.imageUrl)!} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <DeptArt icon={cat.icon} />}</span>
                        <span className="name">{cat.name}</span>
                        <span className="n">{t('dept.products', { count: cat.productCount })}</span>
                      </Link>
                    ))}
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
