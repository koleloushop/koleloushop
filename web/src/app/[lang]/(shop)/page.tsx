import { apiGet, apiTry, resolveLocale } from '@/lib/server';
import { makeT } from '@/lib/translate';
import { Blocks, type BlockData } from '@/components/Blocks';
import { HomeShop } from '@/components/HomeShop';
import { HomeWelcome } from '@/components/HomeWelcome';
import { HomeRecent } from '@/components/HomeRecent';
import type { PageContent, ProductList } from '@/lib/types';

interface Collection { key: string; slug: string; name: string }
const SORT: Record<string, string> = { featured: 'featured', best: 'best', new: 'newest', newest: 'newest' };

export const revalidate = 30;

export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const { boot } = await resolveLocale(lang);
  const t = makeT(boot.strings, lang);
  const [page, collections, shop] = await Promise.all([
    apiGet<PageContent>('/home', { lang }),
    apiTry<Collection[]>('/catalog/collections', { lang }),
    apiTry<ProductList>('/products', { lang, query: { sort: 'featured', limit: 12, page: 1 } }),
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

  // Ordre de l'accueil : bannière, engagements (confiance dès l'arrivée), contenus de l'administration,
  // puis la boutique intégrée juste avant la lettre d'information.
  const hero = blocks.filter((b) => b.type === 'hero');
  const promises = blocks.filter((b) => b.type === 'promises');
  const rest = blocks.filter((b) => b.type !== 'hero' && b.type !== 'promises');
  const cut = rest.findIndex((b) => b.type === 'newsletter');
  const before = [...hero, ...promises, ...(cut < 0 ? rest : rest.slice(0, cut))];
  const after = cut < 0 ? [] : rest.slice(cut);

  return (
    <>
      <HomeWelcome mode="top" />
      <Blocks blocks={before} categories={boot.categories} lang={lang} t={t} />
      <HomeRecent />
      {shop && shop.items.length > 0 && <HomeShop initial={shop} categories={boot.categories} />}
      <HomeWelcome mode="join" />
      <Blocks blocks={after} categories={boot.categories} lang={lang} t={t} />
    </>
  );
}
