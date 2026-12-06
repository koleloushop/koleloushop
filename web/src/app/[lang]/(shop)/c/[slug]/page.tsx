import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { apiTry, resolveLocale } from '@/lib/server';
import { makeT } from '@/lib/translate';
import { Listing } from '@/components/Listing';
import { DeptArt } from '@/components/ProductArt';
import { Icon } from '@/components/Icon';

interface Cat { id: string; name: string; slug: string; color: string | null; icon?: string | null; imageUrl: string | null; bannerUrl: string | null; description: string; seoTitle: string; seoDescription: string; breadcrumb: { name: string; slug: string }[]; children: { id: string; name: string; slug: string }[] }

export async function generateMetadata({ params }: { params: Promise<{ lang: string; slug: string }> }): Promise<Metadata> {
  const { lang, slug } = await params;
  const c = await apiTry<Cat>(`/catalog/categories/${slug}`, { lang });
  return c ? { title: c.seoTitle || c.name, description: c.seoDescription || c.description || undefined } : {};
}

export default async function CategoryPage({ params, searchParams }: { params: Promise<{ lang: string; slug: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { lang, slug } = await params;
  const sp = await searchParams;
  const { boot } = await resolveLocale(lang);
  const t = makeT(boot.strings, lang);
  const cat = await apiTry<Cat>(`/catalog/categories/${slug}`, { lang });
  if (!cat) notFound();
  const parent = cat.breadcrumb.length > 1 ? cat.breadcrumb[cat.breadcrumb.length - 2] : null;
  const top = boot.categories.find((c) => c.slug === cat.breadcrumb[0]?.slug);

  return (
    <div className="container">
      <Link href={parent ? `/${lang}/c/${parent.slug}` : `/${lang}/departments`} className="back-link"><Icon name="back" size={20} />{parent ? parent.name : t('nav.departments')}</Link>
      <header className="cat-head" style={{ background: cat.color || undefined }}>
        <span className="ico">{cat.imageUrl ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={cat.imageUrl} alt="" /> : <DeptArt icon={top?.icon} size={46} />}</span>
        <div><h1>{cat.name}</h1>{cat.description && <p className="muted small" style={{ marginTop: 4 }}>{cat.description}</p>}</div>
      </header>
      {cat.children.length > 0 && (
        <div className="chips" style={{ marginBottom: 14 }}>
          {cat.children.map((k) => <Link key={k.id} href={`/${lang}/c/${k.slug}`} className="chip">{k.name}</Link>)}
        </div>
      )}
      <Listing lang={lang} t={t} basePath={`/${lang}/c/${slug}`} fixed={{ category: cat.slug }} searchParams={sp} />
    </div>
  );
}
