import { Prisma } from '@prisma/client';

export const orderInclude = {
  items: true,
  shipments: { include: { carrier: true, items: true, events: { orderBy: { occurredAt: 'desc' as const } } }, orderBy: { shippedAt: 'asc' as const } },
  events: { orderBy: { createdAt: 'asc' as const } },
  refunds: true,
  returns: { include: { items: true } },
  payments: true,
} satisfies Prisma.OrderInclude;

export type FullOrder = Prisma.OrderGetPayload<{ include: typeof orderInclude }>;

export const STEPS = ['PAID', 'PREPARING', 'SHIPPED', 'DELIVERED'] as const;

export function timeline(o: FullOrder) {
  const reached: Record<string, Date | null> = {
    PAID: o.paidAt,
    PREPARING: o.events.find((e) => e.type === 'preparing')?.createdAt ?? o.shipments[0]?.shippedAt ?? null,
    SHIPPED: o.shipments[0]?.shippedAt ?? null,
    DELIVERED: o.deliveredAt,
  };
  return STEPS.map((step) => ({ step, done: !!reached[step], at: reached[step] }));
}

export const shipmentView = (s: FullOrder['shipments'][number]) => ({
  id: s.id, carrier: { code: s.carrier.code, name: s.carrier.name, logoUrl: s.carrier.logoUrl },
  trackingNumber: s.trackingNumber, trackingUrl: s.trackingUrl, status: s.status, shippedAt: s.shippedAt, estimatedAt: s.estimatedAt, deliveredAt: s.deliveredAt,
  items: s.items.map((i) => ({ orderItemId: i.orderItemId, quantity: i.quantity })),
  events: s.events.map((e) => ({ status: e.status, message: e.message, location: e.location, occurredAt: e.occurredAt })),
});

/** Une transaction telle que le client la voit : jamais l'identifiant chez le prestataire. */
export const paymentView = (p: FullOrder['payments'][number]) => ({
  id: p.id, provider: p.provider, method: p.method, status: p.status, amountCents: p.amountCents, at: p.updatedAt, simulated: p.provider === 'fake',
});

/** Paiement simulé (démonstration) : la commande ne doit pas être expédiée. */
export const isSimulated = (o: { payments: { provider: string; status: string }[] }) => o.payments.some((p) => p.provider === 'fake' && p.status === 'SUCCEEDED');

/** Vue client : jamais de couts, de notes internes ni d'identifiants de paiement. */
export function customerOrder(o: FullOrder) {
  return {
    id: o.id, number: o.number, status: o.status, createdAt: o.createdAt, paidAt: o.paidAt, deliveredAt: o.deliveredAt, currency: o.currency,
    subtotalCents: o.subtotalCents, discountCents: o.discountCents, shippingCents: o.shippingCents, taxCents: o.taxCents, giftCardCents: o.giftCardCents, totalCents: o.totalCents, refundedCents: o.refundedCents,
    shippingAddress: o.shippingAddress, billingAddress: o.billingAddress, shippingMethod: o.shippingMethod, promisedShipAt: o.promisedShipAt,
    delay: o.delayNotifiedAt ? { notifiedAt: o.delayNotifiedAt, response: o.delayResponse } : null,
    canCancel: ['PENDING_PAYMENT', 'PAID'].includes(o.status) && !o.shipments.length,
    items: o.items.map((i) => ({ id: i.id, productId: i.productId, variantId: i.variantId, sku: i.sku, name: i.name, options: i.options, imageUrl: i.imageUrl, quantity: i.quantity, unitPriceCents: i.unitPriceCents, discountCents: i.discountCents, isGift: i.isGift })),
    timeline: timeline(o),
    shipments: o.shipments.map(shipmentView),
    history: o.events.filter((e) => e.isPublic).map((e) => ({ type: e.type, message: e.message, at: e.createdAt })),
    refunds: o.refunds.map((r) => ({ amountCents: r.amountCents, at: r.createdAt })),
    payments: o.payments.filter((p) => p.status !== 'PENDING' || o.status === 'PENDING_PAYMENT').map(paymentView),
    simulated: isSimulated(o),
    returns: o.returns.map((r) => ({ id: r.id, status: r.status, reason: r.reason, createdAt: r.createdAt, returnAddress: r.status === 'APPROVED' ? r.returnAddress : null })),
  };
}
