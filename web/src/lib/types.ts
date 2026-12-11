/** Types des réponses du backend KoLelouShop (uniquement ce que le site utilise). */

export type Id = string;

export interface ThemeTokens {
  bg: string; surface: string; text: string; textMuted: string; border: string;
  primary: string; onPrimary: string; accent: string; tint: string; gold: string;
}
export interface Theme { light: ThemeTokens; dark: ThemeTokens; font: string; radius: number }

export interface Language { code: string; name: string; isDefault: boolean; isActive: boolean; position: number }

export interface MenuItem { label: string; href: string; children: MenuItem[] }

export interface Category {
  id: Id; name: string; slug: string; description: string; color: string | null; icon: string | null;
  imageUrl: string | null; bannerUrl: string | null; productCount: number; children: Category[];
}

export interface StoreSettings {
  store: { name: string; legalName: string; email: string; phone: string; postalAddress: string; logoUrl: string; logoDarkUrl: string; iconUrl: string; currency: string; socials: Record<string, string> };
  checkout: { guestEnabled: boolean; reservationMinutes: number; minOrderCents: number; countries: string[]; requireVerifiedEmail: boolean };
  shipping: { handlingDays: number; freeShippingBarCents: number; originState: string; vacation: { enabled: boolean; until: string | null; message: Record<string, string>; extraDays: number } };
  payments: { stripeEnabled: boolean; paypalEnabled: boolean; stripePublishableKey: string; paypalClientId: string };
  returns: { windowDays: number; address: string; allowOpenedCosmetics: boolean };
  loyalty: { pointsPerDollar: number };
}

export interface Bootstrap {
  locale: string;
  settings: StoreSettings;
  languages: Language[];
  theme: Theme;
  features: Record<string, boolean>;
  strings: Record<string, string>;
  menus: { main: MenuItem[]; footer: MenuItem[]; [k: string]: MenuItem[] };
  categories: Category[];
  paymentProviders: string[];
  pushPublicKey: string | null;
  /** connexions Google / Apple configurées (identifiants publics) */
  auth?: { google: string | null; apple: string | null; passkeys: boolean };
}

export interface MediaImage { id?: Id; url: string; width?: number; height?: number; alt?: string | null; sources?: { format: string; width: number; url: string }[] }

export interface ProductCard {
  id: Id; name: string; slug: string; shortDescription: string; brand: string | null;
  priceCents: number; compareAtCents: number | null; percentOff: number;
  isNew: boolean; isFeatured: boolean; inStock: boolean; variantCount: number;
  defaultVariantId: Id; image: MediaImage | null; rating: { average: number; count: number } | null; prop65: boolean;
}

export interface Variant {
  id: Id; sku: string; options: Record<string, string>; imageUrl: string | null;
  priceCents: number; compareAtCents: number | null; percentOff: number;
  available: number; lowStock: boolean; weightGrams: number;
}

export interface ProductDetail extends ProductCard {
  description: string; sections: { title: string; body: string; kind?: string }[]; warning: string | null; videoUrl: string | null;
  seoTitle: string; seoDescription: string; alternates: Record<string, string>;
  images: MediaImage[]; categoryIds: Id[];
  variants: Variant[];
  attributes: { key: string; label: string; value: string; unit?: string | null }[];
  shipping: { handlingDays: number; flammable: boolean; lithiumBattery: boolean; fragile: boolean; vacationMessage: string | null };
  related: ProductCard[]; boughtTogether: ProductCard[]; reviewsEnabled: boolean;
  share: { url: string; whatsapp: string; email: string };
  structuredData: Record<string, unknown>;
}

export interface ProductList {
  items: ProductCard[]; total: number; page: number; limit: number; pages: number;
  facets?: { price: { min: number; max: number }; brands: { name: string; slug?: string; count?: number }[]; attributes: { key: string; label: string; unit?: string | null; values: string[] }[] };
}

export interface CartItem {
  key: string; variantId: Id; productId: Id; name: string; slug: string; sku: string; options: Record<string, string>;
  image: MediaImage | string | null; quantity: number; requested: number; available: number;
  unitCents: number; compareAtCents: number | null; lineCents: number; discountCents: number;
  promotion: string | null; warning: string | null; prop65: boolean;
}
export interface Cart {
  id: Id | null; token: string | null; currency: string; items: CartItem[]; count: number;
  subtotalCents: number; bundleCents: number; discountCents: number; goodsCents: number;
  coupon: { code: string; description?: string; discountCents?: number } | null;
  giftCard: { code: string; balanceCents: number } | null;
  gift: { variantId: Id; name: string } | null;
  freeShipping: boolean;
  freeShippingBar: { thresholdCents: number; remainingCents: number; reached: boolean };
  weightGrams: number; warnings: string[];
}

export interface Address {
  id?: Id; label?: string | null; firstName: string; lastName: string; company?: string | null;
  line1: string; line2?: string | null; city: string; state: string; zip: string; country?: string;
  phone: string; instructions?: string | null; isDefaultShipping?: boolean; isDefaultBilling?: boolean;
}

export interface User {
  id: Id; email: string; firstName: string; lastName: string; phone: string | null; locale: string;
  theme: string; unitSystem: string; isStaff: boolean; emailVerified: boolean; twoFactorEnabled: boolean;
  hasPassword: boolean; referralCode: string | null; createdAt: string;
  permissions?: string[]; unreadNotifications?: number;
  /** nombre de passkeys (renvoyé par /me) */
  passkeys?: number;
}

export interface ShippingOption {
  id: Id; name: string; type: string; priceCents: number; handlingDays: number; estimatedFrom: string; estimatedTo: string;
}
export interface Quote {
  cart: Cart; shippingOptions: ShippingOption[]; blocked: unknown[]; selectedRateId: Id | null;
  totals: { subtotalCents: number; discountCents: number; shippingCents: number; taxCents: number; giftCardCents: number; totalCents: number };
  paymentProviders: string[];
}

export interface OrderItem {
  id: Id; variantId: Id; productId: Id; sku: string; name: string; options: Record<string, string>;
  imageUrl: string | null; quantity: number; unitPriceCents: number; discountCents: number; isGift: boolean;
}
export interface Shipment {
  id: Id; carrierId: Id | null; trackingNumber: string; trackingUrl: string | null; status: string;
  shippedAt: string | null; estimatedAt: string | null; deliveredAt: string | null;
  carrier?: { id: Id; code: string; name: string; logoUrl: string | null } | null;
  history?: { status?: string; label?: string; at?: string; message?: string }[];
}
export interface Order {
  id: Id; number: string; email: string; locale: string; status: string; currency: string;
  subtotalCents: number; discountCents: number; shippingCents: number; taxCents: number; giftCardCents: number;
  totalCents: number; refundedCents: number;
  shippingAddress: Address; billingAddress: Address;
  shippingMethod: { id: Id; name: string; priceCents: number; estimatedFrom?: string; estimatedTo?: string } | null;
  couponCode: string | null; customerNote: string | null; promisedShipAt: string | null;
  delayNotifiedAt: string | null; delayResponse: string | null;
  paidAt: string | null; deliveredAt: string | null; cancelledAt: string | null; createdAt: string;
  accessToken?: string;
  items: OrderItem[]; shipments: Shipment[];
  events?: { id: Id; type: string; message: string; isPublic: boolean; createdAt: string; data?: Record<string, unknown> }[];
  refunds?: { id: Id; amountCents: number; reason?: string | null; createdAt: string }[];
  returns?: unknown[];
  payments?: { id: Id; provider: string; amountCents: number; status?: string }[];
  customer?: string; toShip?: boolean; marginCents?: number;
}

export interface Paged<T> { items: T[]; total: number; page: number; limit: number; pages: number }

export interface PageContent {
  key: string; type: string; title: string; slug: string; body: string; seoTitle: string; seoDescription: string;
  alternates: Record<string, string>; updatedAt: string;
  blocks: { id: Id; type: string; config: Record<string, unknown>; content: Record<string, unknown> }[];
}

/* ---- Vue client d'une commande (route /me/orders, /orders/access, /orders/track) ---- */
export interface TimelineStep { step: 'PAID' | 'PREPARING' | 'SHIPPED' | 'DELIVERED'; done: boolean; at: string | null }
export interface CustomerShipment {
  id: Id; carrier: { code: string; name: string; logoUrl: string | null }; trackingNumber: string; trackingUrl: string | null; status: string;
  shippedAt: string | null; estimatedAt: string | null; deliveredAt: string | null;
  items: { orderItemId: Id; quantity: number }[];
  events: { status: string; message: string; location: string | null; occurredAt: string }[];
}
export interface CustomerOrder {
  id: Id; number: string; status: string; createdAt: string; paidAt: string | null; deliveredAt: string | null; currency: string;
  subtotalCents: number; discountCents: number; shippingCents: number; taxCents: number; giftCardCents: number; totalCents: number; refundedCents: number;
  shippingAddress: Address; billingAddress: Address; shippingMethod: { name: string; priceCents: number; estimatedFrom?: string; estimatedTo?: string } | null;
  promisedShipAt: string | null; delay: { notifiedAt: string; response: string | null } | null; canCancel: boolean;
  items: OrderItem[]; timeline: TimelineStep[]; shipments: CustomerShipment[];
  history: { type: string; message: string; at: string }[]; refunds: { amountCents: number; at: string }[];
  returns: { id: Id; status: string; reason: string; createdAt: string; returnAddress: Address | null }[];
  /** transactions de la commande (sans identifiant chez le prestataire) */
  payments?: Payment[];
  /** payée en simulation (démonstration) */
  simulated?: boolean;
}
export interface Payment { id: Id; provider: string; method: string | null; status: 'PENDING' | 'SUCCEEDED' | 'FAILED' | 'DISPUTED' | string; amountCents: number; at: string; simulated?: boolean }
export interface Transaction extends Payment { kind: 'payment' | 'refund'; orderId: Id; orderNumber: string }
export interface Transactions { items: Transaction[]; totals: { paidCents: number; refundedCents: number; count: number; failed: number } }
export interface TrackResult { number: string; status: string; timeline: TimelineStep[]; shipments: CustomerShipment[]; promisedShipAt: string | null }
