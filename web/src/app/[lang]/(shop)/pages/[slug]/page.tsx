import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { apiTry, resolveLocale } from '@/lib/server';
import { makeT } from '@/lib/translate';
import { Blocks } from '@/components/Blocks';
import type { PageContent } from '@/lib/types';

export async function generateMetadata({ params }: { params: Promise<{ lang: string; slug: string }> }): Promise<Metadata> {
  const { lang, slug } = await params;
  const p = await apiTry<PageContent>(`/pages/${slug}`, { lang });
  return p ? { title: p.seoTitle || p.title, description: p.seoDescription || undefined } : {};
}

export default async function ContentPage({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const { lang, slug } = await params;
  const { boot } = await resolveLocale(lang);
  const t = makeT(boot.strings, lang);
  const page = await apiTry<PageContent>(`/pages/${slug}`, { lang });
  if (!page) notFound();
  return (
    <>
      <div className="container" style={{ maxWidth: 860, paddingTop: 28 }}>
        <h1 style={{ marginBottom: 16 }}>{page.title}</h1>
        {page.body && <div className="rich" dangerouslySetInnerHTML={{ __html: page.body }} />}
      </div>
      {page.blocks.length > 0 && <Blocks blocks={page.blocks} categories={boot.categories} lang={lang} t={t} />}
    </>
  );
}
