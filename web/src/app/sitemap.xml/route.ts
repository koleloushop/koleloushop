/** Plan du site : généré par le backend (produits, rayons, collections, pages, dans chaque langue active). */
export const dynamic = 'force-dynamic';

export async function GET() {
  const api = (process.env.API_URL || 'http://localhost:4000').replace(/\/$/, '');
  try {
    const r = await fetch(`${api}/v1/seo/sitemap.xml`, { cache: 'no-store' });
    if (!r.ok) throw new Error(String(r.status));
    return new Response(await r.text(), { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
  } catch {
    return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>', { status: 200, headers: { 'content-type': 'application/xml; charset=utf-8' } });
  }
}
