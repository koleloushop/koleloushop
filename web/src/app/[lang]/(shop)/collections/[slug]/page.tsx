import Link from 'next/link';
import { notFound } from 'next/navigation';
import { apiTry, resolveLocale } from '@/lib/server';
import { makeT } from '@/lib/translate';
import { Listing } from '@/components/Listing';
import { Icon } from '@/components/Icon';
import { ActiveChip } from '@/components/ActiveChip';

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
      <header className="cat-hero" style={col.color ? { ['--cat' as string]: col.color } : undefined}>
        <div className="cat-hero-text">
          <h1>{col.name}</h1>
          {col.description && <p>{col.description}</p>}
        </div>
        <div className="cat-hero-pic is-icon" aria-hidden="true"><Icon name="spark" size={40} /></div>
      </header>
      <nav className="chips cat-chips">
        {cols.map((c) => <Link key={c.key} href={`/${lang}/collections/${c.slug}`} className={`chip ${c.key === col.key ? 'active' : ''}`} aria-current={c.key === col.key ? 'page' : undefined}>{c.name}</Link>)}
        <ActiveChip />
      </nav>
      <Listing lang={lang} t={t} basePath={`/${lang}/collections/${col.slug}`} fixed={{ collection: col.slug }} searchParams={sp} searchLabel={t('listing.searchIn', { name: col.name })} />
    </div>
  );
}
