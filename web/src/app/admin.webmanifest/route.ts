/** Manifeste de l'application d'administration : installable séparément de la boutique (nom, couleur et page de départ propres). */
export function GET() {
  const body = {
    name: 'KoLelouShop Admin',
    short_name: 'KoLelou Admin',
    description: 'Administration de la boutique KoLelouShop',
    id: '/admin',
    start_url: '/admin',
    scope: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#531b24',
    icons: [
      { src: '/brand/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/brand/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/brand/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
  return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/manifest+json', 'Cache-Control': 'public, max-age=3600' } });
}
