# KoLelouShop — site web (boutique + administration)

Site Next.js 16 (App Router, TypeScript strict) qui consomme l'API du dossier `backend`.
Une seule application : la **boutique publique**, l'**espace client** et l'**administration** (`/fr/admin`).

- Trois langues : français, anglais, espagnol (`/fr`, `/en`, `/es`). Les textes viennent d'abord du backend (modifiables dans l'admin), puis du dictionnaire local `src/lib/dict*.ts`.
- Thème clair par défaut + mode sombre. Couleurs, police et arrondis se règlent dans l'admin (« Apparence ») sans toucher au code.
- Responsive sur tous les écrans (téléphone d'abord), cartes animées, installable (PWA) et notifications push.

## Démarrage

```bash
cp .env.example .env.local     # puis adapter API_URL
npm install
npm run dev                    # http://localhost:3000
```

Le backend doit tourner (par défaut `http://localhost:4000`). Les appels `/v1/*` et `/files/*` sont redirigés vers lui par `next.config.mjs` : aucune configuration CORS à prévoir.

## Variables d'environnement

| Variable | Rôle |
| --- | --- |
| `API_URL` | Adresse du backend NestJS (serveur et redirection `/v1`, `/files`). |
| `NEXT_PUBLIC_SITE_URL` | Adresse publique du site (liens canoniques, robots.txt, partage). |

## Production

```bash
npm run build
npm run start                  # port 3000
```

Déploiement conseillé : Vercel (site) + hébergement du backend avec PostgreSQL et Redis. Sur Vercel, définir `API_URL` et `NEXT_PUBLIC_SITE_URL`.

## Ce qu'il faut renseigner pour la mise en ligne

Tout se fait dans l'admin, rubrique **Réglages** — aucune clé n'est écrite dans le code du site :

- **Paiement par carte** : clé publique Stripe (`pk_live_…`). La clé secrète et le webhook se configurent côté backend.
- **PayPal** : identifiant client PayPal.
- **Notifications push** : la clé publique VAPID est fournie par le backend (`/v1/bootstrap`) ; il suffit de l'avoir générée dans le `.env` du backend.
- **Adresse postale** de la boutique (obligatoire dans les e-mails marketing) et **adresse de retour**.
- **E-mails** : le fournisseur d'envoi se règle côté backend.

L'écran d'accueil de l'admin affiche une liste « Terminez la mise en route » qui reprend ces points.

## Fonctionnalités principales

**Boutique** : accueil à blocs, rayons et filtres, recherche avec suggestions, fiches produit (photos cadrées, déclinaisons, avis), liste d'envies, panier avec barre de livraison offerte, paiement Stripe / PayPal, commande sans compte, suivi de colis (`/track`), FAQ, pages de contenu, contact.

**Espace client** : adresse américaine avec contrôle de l'État, commandes et suivi, retours, messages, avis, points de fidélité, cartes cadeaux, notifications, confidentialité (consentements, export, suppression), thème clair/sombre et langue. Les fiches déjà enregistrées sont en lecture seule jusqu'au bouton « Modifier ».

**Administration** : tableau de bord et objectif mensuel, commandes (colis, numéro de suivi reconnu automatiquement, retards, remboursements, bordereaux, import CSV), produits (ajout express depuis une photo, import CSV/Excel, SEO, déclinaisons), rayons, collections automatiques, marques, fournisseurs, studio photo (détourage, fonds, cadres, avant/après, historique), inventaire (lots, péremption, comptage par code-barres), codes promo, promotions, cartes cadeaux, campagnes e-mail + push, modèles d'e-mails, messagerie, retours, avis, clients et groupes, FAQ, bannières, pages et accueil, langues et traduction automatique, apparence, livraison et taxes par État, rapports et export comptable, équipe et rôles, journal d'activité.

## Outils

- `npm run typecheck` : vérification TypeScript.
- `node scripts/i18n-keys.mjs http://localhost:4000` : liste les clés de traduction utilisées dans le code qui n'ont aucune traduction (backend + dictionnaire local).

## Organisation

```
src/app/[lang]/(shop)   boutique et espace client
src/app/[lang]/admin    administration
src/components          composants partagés (admin/ pour le back-office)
src/lib                 client API, i18n, session, dictionnaires dict*.ts
src/styles              système de design (clair/sombre, responsive)
public                  logos (brand/) et service worker (sw.js)
```
