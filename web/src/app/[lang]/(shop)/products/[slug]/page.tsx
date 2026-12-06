import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { apiTry, resolveLocale } from '@/lib/server';
import { makeT } from '@/lib/translate';
import { ProductView } from '@/components/ProductView';
import { ProductRow } from '@/components/ProductCard';
import { Icon } from '@/components/Icon';
import { imgUrl } from '@/components/Pic';
import type { ProductDetail } from '@/lib/types';

export async function generateMetadata({ params }: { params: Promise<{ lang: string; slug: string }> }): Promise<Metadata> {
  const { lang, slug } = await params;
  const p = await apiTry<ProductDetail>(`/products/${slug}`, { lang });
  if (!p) return {};
  const img = imgUrl(p.images[0] || p.image);
  return { title: p.seoTitle || p.name, description: p.seoDescription || p.shortDescription || undefined, openGraph: { title: p.name, images: img ? [img] : undefined } };
}

export default async function ProductPage({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const { lang, slug } = await params;
  const { boot } = await resolveLocale(lang);
  const t = makeT(boot.strings, lang);
  const p = await apiTry<ProductDetail>(`/products/${slug}`, { lang });
  if (!p) notFound();
  const cat = boot.categories.find((c) => p.categoryIds.includes(c.id) || c.children.some((k) => p.categoryIds.includes(k.id)));

  return (
    <div className="container">
      <nav className="crumbs" aria-label="breadcrumb">
        <Link href={`/${lang}`}>{t('nav.home')}</Link><Icon name="chev" size={12} />
        {cat && <><Link href={`/${lang}/c/${cat.slug}`}>{cat.name}</Link><Icon name="chev" size={12} /></>}
        <b className="truncate" style={{ maxWidth: 260 }}>{p.name}</b>
      </nav>
      <ProductView p={p} features={boot.features} />
      {p.boughtTogether.length > 0 && boot.features.bought_together && (
        <section className="section"><div className="section-head"><h2>{t('product.boughtTogether')}</h2></div><ProductRow items={p.boughtTogether} /></section>
      )}
      {p.related.length > 0 && (
        <section className="section"><div className="section-head"><h2>{t('product.related')}</h2></div><ProductRow items={p.related} /></section>
      )}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(p.structuredData).replace(/</g, '\\u003c') }} />
    </div>
  );
}
