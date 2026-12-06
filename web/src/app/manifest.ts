import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'KoLelouShop',
    short_name: 'KoLelouShop',
    description: 'Beauty, kitchen and great finds.',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#531b24',
    icons: [
      { src: '/brand/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/brand/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/brand/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
