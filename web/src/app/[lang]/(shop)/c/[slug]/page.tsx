import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { apiTry, resolveLocale } from '@/lib/server';
import { makeT } from '@/lib/translate';
import { Listing } from '@/components/Listing';
import { deptPhoto } from '@/components/Visuals';
import { Icon } from '@/components/Icon';
import { ActiveChip } from '@/components/ActiveChip';

interface Cat { id: string; name: string; slug: string; color: string | null; icon?: string | null; imageUrl: string | null; bannerUrl: string | null; description: string; seoTitle: string; seoDescription: string; breadcrumb: { name: string; slug: string }[]; children: { id: string; name: string; slug: string }[] }

export async function generateMetadata({ params }: { params: Promise<{ lang: string; slug: string }> }): Promise<Metadata> {
  const { lang, slug } = await params;
  const c = await apiTry<Cat>(`/catalog/categories/${slug}`, { lang });
  return c ? { title: c.seoTitle || c.name, description: c.seoDescription || c.description || undefined } : {};
}

/**
 * Page d'un rayon : en-tête sobre (titre, description, vignette photo entière — jamais étirée en bannière),
 * puces des sous-rayons (ou des rayons voisins quand on est dans un sous-rayon), puis la liste filtrable.
 */
export default async function CategoryPage({ params, searchParams }: { params: Promise<{ lang: string; slug: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { lang, slug } = await params;
  const sp = await searchParams;
  const { boot } = await resolveLocale(lang);
  const t = makeT(boot.strings, lang);
  const cat = await apiTry<Cat>(`/catalog/categories/${slug}`, { lang });
  if (!cat) notFound();
  const parent = cat.breadcrumb.length > 1 ? cat.breadcrumb[cat.breadcrumb.length - 2] : null;
  const top = boot.categories.find((c) => c.slug === cat.breadcrumb[0]?.slug);
  const parentNode = parent ? boot.categories.find((c) => c.slug === parent.slug) : null;
  const photo = deptPhoto(['cheveux', 'hair', 'cabello'].includes(cat.slug) ? 'hair' : ['visage', 'face', 'rostro'].includes(cat.slug) ? 'face' : top?.icon, cat.imageUrl || cat.bannerUrl);

  // Sous-rayons du rayon ; dans un sous-rayon : ses voisins, avec « Tout » qui ramène au rayon parent.
  const siblings = cat.children.length ? cat.children : parentNode?.children ?? [];
  const allHref = `/${lang}/c/${cat.children.length || !parent ? cat.slug : parent.slug}`;

  return (
    <div className="container">
      <Link href={parent ? `/${lang}/c/${parent.slug}` : `/${lang}/departments`} className="back-link"><Icon name="back" size={20} />{parent ? parent.name : t('nav.departments')}</Link>
      <header className="cat-hero" style={cat.color ? { ['--cat' as string]: cat.color } : undefined}>
        <div className="cat-hero-text">
          {cat.breadcrumb.length > 1 && <span className="cat-kicker">{cat.breadcrumb.slice(0, -1).map((b) => b.name).join(' · ')}</span>}
          <h1>{cat.name}</h1>
          {cat.description && <p>{cat.description}</p>}
        </div>
        <div className="cat-hero-pic photo" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo} alt="" decoding="async" />
        </div>
      </header>
      {siblings.length > 0 && (
        <nav className="chips cat-chips" aria-label={t('nav.departments')}>
          <Link href={allHref} className={`chip ${cat.children.length ? 'active' : ''}`}>{t('listing.all')}</Link>
          {siblings.map((k) => <Link key={k.id} href={`/${lang}/c/${k.slug}`} className={`chip ${k.slug === cat.slug ? 'active' : ''}`} aria-current={k.slug === cat.slug ? 'page' : undefined}>{k.name}</Link>)}
          <ActiveChip />
        </nav>
      )}
      <Listing lang={lang} t={t} basePath={`/${lang}/c/${slug}`} fixed={{ category: cat.slug }} searchParams={sp} searchLabel={t('listing.searchIn', { name: cat.name })}
        emptyLink={parent ? { href: `/${lang}/c/${parent.slug}`, label: t('listing.seeAll', { name: parent.name }) } : undefined} />
    </div>
  );
}
