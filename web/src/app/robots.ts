import type { MetadataRoute } from 'next';

const site = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');

/** Les moteurs de recherche explorent la boutique, jamais l’administration, le compte, le panier ni le paiement. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/*/admin', '/*/account', '/*/cart', '/*/checkout', '/*/orders/', '/*/messages/', '/v1/'] }],
    sitemap: `${site}/sitemap.xml`,
  };
}
