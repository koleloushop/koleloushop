/** Anciennes valeurs par defaut : un reglage encore egal a l'une d'elles est remplace au demarrage par la nouvelle (jamais un reglage modifie a la main). */
export const LEGACY_STORE = { email: 'bonjour@kolelou.shop', phone: '', postalAddress: 'Adresse postale a completer (obligatoire dans les e-mails marketing)' };

/** Valeurs initiales de tous les reglages. Chacun est modifiable dans l'administration. */
export const SETTING_DEFAULTS: Record<string, { isPublic: boolean; value: Record<string, any> }> = {
  store: {
    isPublic: true,
    value: {
      name: 'KoLelouShop', legalName: 'KoLelouShop', email: 'contact@koleloushop.com', phone: '+1 347 286 9132',
      postalAddress: '122 N Main St, Woonsocket, RI 02895, USA',
      logoUrl: '', logoDarkUrl: '', iconUrl: '', currency: 'USD',
      socials: { instagram: '', facebook: '', tiktok: '', whatsapp: '' },
    },
  },
  checkout: { isPublic: true, value: { guestEnabled: false, reservationMinutes: 30, minOrderCents: 0, countries: ['US'], requireVerifiedEmail: true } },
  shipping: {
    isPublic: true,
    value: { handlingDays: 2, freeShippingBarCents: 7500, originState: 'TX', vacation: { enabled: false, until: null, extraDays: 0, message: {} } },
  },
  tax: { isPublic: false, value: { provider: 'table' } },
  payments: { isPublic: true, value: { stripeEnabled: true, paypalEnabled: false, stripePublishableKey: '', paypalClientId: '' } },
  returns: { isPublic: true, value: { windowDays: 30, address: 'KoLelouShop — 122 N Main St, Woonsocket, RI 02895, USA', allowOpenedCosmetics: false } },
  inventory: { isPublic: false, value: { clearanceEnabled: true, clearanceRules: [{ days: 90, pct: 40 }, { days: 45, pct: 50 }] } },
  notifications: { isPublic: false, value: { adminEmails: [], weeklySummaryDay: 1, weeklySummaryHour: 8, abandonedCartHours: 24, unshippedAlertHours: 24 } },
  dashboard: { isPublic: false, value: { monthlyGoalCents: 500000 } },
  loyalty: { isPublic: true, value: { pointsPerDollar: 1 } },
  media: { isPublic: false, value: { watermarkText: '', sizes: [320, 640, 1200, 1600] } },
};

export const FEATURE_DEFAULTS: { key: string; enabled: boolean; label: string; version: string }[] = [
  { key: 'wishlist', enabled: true, label: 'Favoris', version: 'V1' },
  { key: 'push', enabled: true, label: 'Notifications push', version: 'V1' },
  { key: 'express_add', enabled: true, label: 'Ajout express assiste par IA', version: 'V1' },
  { key: 'bought_together', enabled: true, label: 'Souvent achetes ensemble', version: 'V1' },
  { key: 'stock_alerts', enabled: true, label: 'Retour en stock et baisse de prix', version: 'V1' },
  { key: 'cart_sharing', enabled: true, label: 'Partage du panier', version: 'V1' },
  { key: 'auto_clearance', enabled: true, label: 'Destockage des dates courtes', version: 'V1' },
  { key: 'abandoned_cart', enabled: false, label: 'Relance de panier abandonne', version: 'V1.5' },
  { key: 'reviews', enabled: false, label: 'Avis verifies', version: 'V1.5' },
  { key: 'questions', enabled: true, label: 'Questions et reponses sur les fiches', version: 'V1' },
  { key: 'loyalty', enabled: false, label: 'Fidelite et parrainage', version: 'V1.5' },
  { key: 'gift_cards', enabled: false, label: 'Cartes cadeaux', version: 'V1.5' },
  { key: 'merchant_feed', enabled: false, label: 'Flux Google, Meta et TikTok', version: 'V1.5' },
];
