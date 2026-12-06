import { resolveLocale } from '@/lib/server';
import { makeT } from '@/lib/translate';
import { Listing } from '@/components/Listing';

export default async function SearchPage({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { lang } = await params;
  const sp = await searchParams;
  const { boot } = await resolveLocale(lang);
  const t = makeT(boot.strings, lang);
  return (
    <div className="container" style={{ paddingTop: 18 }}>
      <h1 style={{ marginBottom: 14 }}>{sp.q ? t('search.resultsFor', { query: sp.q }) : t('search.all')}</h1>
      <Listing lang={lang} t={t} basePath={`/${lang}/search`} fixed={{}} searchParams={sp} isSearch />
    </div>
  );
}
