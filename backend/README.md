# KoLelouShop — Backend

API de la boutique en ligne (NestJS 11, Prisma 6, PostgreSQL 16, Redis 7). Tout ce que voit le client — textes, couleurs, logo, menus, rayons, transporteurs, frais de port, taxes, e-mails — est enregistré en base et modifiable depuis l'administration. Rien n'est codé en dur.

## Démarrage rapide

```bash
cp .env.example .env            # puis changez JWT_SECRET, ENCRYPTION_KEY, ADMIN_PASSWORD
docker compose up -d            # PostgreSQL, Redis, Mailpit (boîte mail de test : http://localhost:8025)
npm install
npm run setup                   # migrations + données de départ (rayons, langues, thème, e-mails…)
npm run db:demo                 # (facultatif) 12 produits de démonstration avec photos
npm run start:dev               # API : http://localhost:4000/v1 — documentation : http://localhost:4000/docs
```

Connexion administrateur : `ADMIN_EMAIL` / `ADMIN_PASSWORD` (créé au premier `db:seed`, qui peut être relancé sans risque : il n'écrase jamais ce que la boutique a modifié). Retirer la démo : `npm run db:demo -- --reset`.

Sans Docker : mettez `QUEUE_DRIVER=inline` pour tout essayer sans Redis, et `MAIL_DRIVER=console` pour lire les e-mails dans le terminal.

## Ce que fait l'API

| Domaine | Points clés |
| --- | --- |
| Comptes | Inscription avec code par e-mail, connexion, Google/Apple, lien magique, 2FA, sessions révocables, adresse américaine complète contrôlée (État ↔ ZIP, téléphone) |
| Catalogue | Rayons illimités FR/EN/ES, collections manuelles ou automatiques, variantes, modèles d'attributs (cosmétique, électroménager, cuisine), vérifications avant publication, import/export CSV et Excel |
| Studio photo | Détourage, fond, lumière, cadrage, cadres bordeaux, contrôle qualité, historique, variantes WebP/AVIF |
| Stock | Mouvements, lots avec dates limites (premier périmé, premier sorti), déstockage automatique, alertes |
| Panier et paiement | Panier anonyme puis fusion, promotions, codes, cartes cadeaux, barre de livraison offerte, Stripe, PayPal, réservation de stock, double clic sans double commande |
| Expéditions | La cliente expédie elle-même et saisit le numéro de suivi : le transporteur est deviné, le lien de suivi construit, le client prévenu par e-mail et notification |
| Après-vente | Remboursements partiels, retours avec photos, retard d'expédition (acceptation ou remboursement), litiges |
| Pilotage | Tableau de bord, rapports par jour/produit/rayon/État, taxes par État avec seuils, export comptable, recherche globale, liste de mise en service |
| Contenu | Pages et accueil par blocs, menus, bannières, FAQ, textes d'interface, langues, thèmes avec brouillon et publication |
| Relation client | Messagerie, e-mails modifiables dans les 3 langues, notifications push, campagnes, newsletter |
| Tâches automatiques | Libération des réservations, publications programmées, relances de panier, retours en stock, baisses de prix, résumé du soir, déstockage |

## Brancher le site web

- Toutes les routes sont sous `/v1`. La langue se choisit avec `?lang=fr|en|es` ou l'en-tête `Accept-Language`.
- Au démarrage, une seule requête suffit : `GET /v1/bootstrap?lang=fr` (réglages publics, langues, thème clair/sombre, textes, menus, rayons, modes de paiement).
- Authentification : `Authorization: Bearer <accessToken>` ; le renouvellement (`POST /v1/auth/refresh`) utilise un cookie `httpOnly` et exige l'en-tête `X-Requested-With`. Prévoyez `credentials: 'include'`.
- Panier d'un visiteur : l'en-tête `x-cart-token` ; après connexion, `POST /v1/cart/merge`.
- Création de commande : `POST /v1/checkout/sessions` avec l'en-tête `Idempotency-Key` (une valeur aléatoire par tentative).
- Photos de produits : `GET /files/...` (public). Documents et originaux restent privés.

## Production

1. `NODE_ENV=production`, secrets longs et uniques, `FAKE_PAYMENTS=false`, `TRUST_PROXY=1` derrière un proxy, `CORS_ORIGINS` sur le domaine du site, `SWAGGER_ENABLED=false`.
2. Fichiers : `STORAGE_DRIVER=s3` (S3, Cloudflare R2…) — le disque local ne survit pas à un redéploiement.
3. E-mails : `MAIL_DRIVER=resend`, `postmark` ou `smtp`. Pensez au SPF/DKIM du domaine.
4. Paiements : clés Stripe (et webhook `POST /v1/webhooks/stripe`), PayPal si souhaité.
5. Notifications push : `npm run vapid`, puis renseigner `VAPID_*`.
6. Image Docker fournie (`Dockerfile`) ; pour séparer les tâches de fond : `RUN_JOBS_IN_API=false` sur l'API et un second service `node dist/worker.js`.
7. Dans l'administration, l'écran « Mise en service » (`GET /v1/admin/setup`) liste ce qu'il reste à régler : adresse postale, taxe de vente de votre État, pages légales à relire, retrait de la démo, 2FA.

## Clés externes facultatives

Détourage poussé (remove.bg ou Photoroom — sans clé, un détourage local simple est utilisé), assistant de fiches et de traduction (`ANTHROPIC_API_KEY`), recherche Meilisearch, flux Google/Meta/TikTok (module à activer), connexion Google/Apple, anti-robot Turnstile.

## Qualité

```bash
npm run typecheck && npm run lint
npm test                 # règles de prix, livraison, taxes, adresses, déstockage
npm run test:e2e         # parcours complet sur PostgreSQL : DATABASE_URL doit viser une base de TEST
```

Le test de bout en bout crée des comptes et des produits : ne le lancez jamais sur la base de production.

## Notes

- Les taux de taxe de vente livrés sont indicatifs et **désactivés** : vérifiez-les (taux locaux, seuils) puis activez ceux de votre État.
- Les pages légales livrées sont des modèles en brouillon : à faire relire avant publication.
- Le logo fourni est dans `assets/brand/` (SVG et PNG) ; le seed le publie comme logo de la boutique, des e-mails et des factures. Remplaçable depuis l'administration.
- Ne faites jamais de modification directe en base sur `Order`, `Payment` ou `Refund` : passez par l'API pour garder stock et comptabilité cohérents.
