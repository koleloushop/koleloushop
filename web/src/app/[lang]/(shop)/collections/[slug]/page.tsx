import Link from 'next/link';
import { notFound } from 'next/navigation';
import { apiTry, resolveLocale } from '@/lib/server';
import { makeT } from '@/lib/translate';
import { Listing } from '@/components/Listing';
import { Icon } from '@/components/Icon';

interface Col { key: string; slug: string; name: string; description: string; color: string | null }

export default async function CollectionPage({ params, searchParams }: { params: Promise<{ lang: string; slug: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { lang, slug } = await params;
  const sp = await searchParams;
  const { boot } = await resolveLocale(lang);
  const t = makeT(boot.strings, lang);
  const cols = (await apiTry<Col[]>('/catalog/collections', { lang })) || [];
  const col = cols.find((c) => c.slug === slug || c.key === slug);
  if (!col) notFound();
  return (
    <div className="container">
      <Link href={`/${lang}`} className="back-link"><Icon name="back" size={20} />{t('nav.home')}</Link>
      <header className="cat-head" style={{ background: 'var(--tint)' }}>
        <span className="ico"><Icon name="spark" size={30} /></span>
        <div><h1>{col.name}</h1>{col.description && <p className="muted small" style={{ marginTop: 4 }}>{col.description}</p>}</div>
      </header>
      <div className="chips" style={{ marginBottom: 14 }}>
        {cols.map((c) => <Link key={c.key} href={`/${lang}/collections/${c.slug}`} className={`chip ${c.key === col.key ? 'active' : ''}`}>{c.name}</Link>)}
      </div>
      <Listing lang={lang} t={t} basePath={`/${lang}/collections/${col.slug}`} fixed={{ collection: col.slug }} searchParams={sp} />
    </div>
  );
}
