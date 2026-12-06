import { apiGet, apiTry, resolveLocale } from '@/lib/server';
import { makeT } from '@/lib/translate';
import { Blocks, type BlockData } from '@/components/Blocks';
import type { PageContent, ProductList } from '@/lib/types';

interface Collection { key: string; slug: string; name: string }
const SORT: Record<string, string> = { featured: 'featured', best: 'best', new: 'newest', newest: 'newest' };

export const revalidate = 30;

export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const { boot } = await resolveLocale(lang);
  const t = makeT(boot.strings, lang);
  const [page, collections] = await Promise.all([
    apiGet<PageContent>('/home', { lang }),
    apiTry<Collection[]>('/catalog/collections', { lang }),
  ]);

  const blocks: BlockData[] = await Promise.all(page.blocks.map(async (b) => {
    if (b.type === 'products') {
      const source = String(b.config?.source || 'featured');
      const list = await apiTry<ProductList>('/products', { lang, query: { sort: SORT[source] || 'featured', limit: Number(b.config?.limit) || 8 } });
      return { ...b, products: list?.items || [], href: `/search?sort=${SORT[source] || 'featured'}` };
    }
    if (b.type === 'collection') {
      const col = (collections || []).find((c) => c.key === b.config?.collectionKey);
      if (!col) return { ...b, products: [] };
      const list = await apiTry<ProductList>('/products', { lang, query: { collection: col.slug, limit: Number(b.config?.limit) || 8 } });
      return { ...b, products: list?.items || [], href: `/collections/${col.slug}` };
    }
    return b;
  }));

  return <Blocks blocks={blocks} categories={boot.categories} lang={lang} t={t} />;
}
