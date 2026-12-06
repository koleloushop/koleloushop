import { resolveLocale, apiGet } from '@/lib/server';
import { makeT } from '@/lib/translate';
import { FaqList } from '@/components/FaqList';

interface Faq { id: string; topic: string; question: string; answer: string }

export default async function FaqPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const { boot } = await resolveLocale(lang);
  const t = makeT(boot.strings, lang);
  const items = await apiGet<Faq[]>('/faq', { lang });
  return (
    <div className="container" style={{ maxWidth: 820, paddingTop: 28 }}>
      <h1 style={{ marginBottom: 6 }}>{t('nav.faq')}</h1>
      <p className="muted" style={{ marginBottom: 18 }}>{t('faq.intro')}</p>
      <FaqList items={items} />
    </div>
  );
}
