import Link from 'next/link';
import { resolveLocale } from '@/lib/server';
import { makeT } from '@/lib/translate';
import { DeptCard } from '@/components/Visuals';

export default async function Departments({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const { boot } = await resolveLocale(lang);
  const t = makeT(boot.strings, lang);
  return (
    <div className="container" style={{ paddingTop: 18 }}>
      <h1 style={{ marginBottom: 16 }}>{t('nav.departments')}</h1>
      <div className="dept-grid dept-grid-page" style={{ marginBottom: 28 }}>
        {boot.categories.map((c, i) => <DeptCard key={c.id} c={c} href={`/${lang}/c/${c.slug}`} t={t} i={i} />)}
      </div>
      <div className="grid grid-2">
        {boot.categories.filter((c) => c.children.length).map((c) => (
          <div className="card" key={c.id}>
            <div className="card-title"><Link href={`/${lang}/c/${c.slug}`} style={{ color: 'inherit' }}>{c.name}</Link></div>
            <div className="chips" style={{ flexWrap: 'wrap', overflow: 'visible' }}>
              {c.children.map((k) => <Link key={k.id} href={`/${lang}/c/${k.slug}`} className="chip">{k.name}<span className="n">{k.productCount}</span></Link>)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
