import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { parse } from 'csv-parse/sync';
import { createHmac } from 'crypto';
import { safeEqual } from '../../common/crypto';
import { asObject, json } from '../../common/json';
import { env } from '../../config/env';
import { PrismaService } from '../../prisma/prisma.service';
import { cleanTracking, detectCarrier, trackingLink } from '../shipping/shipping.rules';
import { LifecycleService, orderPath } from './lifecycle.service';
import { FullOrder } from './order.view';

export interface NewShipment {
  carrierId?: string;
  trackingNumber: string;
  items?: { orderItemId: string; quantity: number }[];
  estimatedAt?: string;
  costCents?: number;
  notify?: boolean;
}

export const remaining = (order: Pick<FullOrder, 'items' | 'shipments'>) => {
  const shipped = new Map<string, number>();
  for (const s of order.shipments) for (const i of s.items) shipped.set(i.orderItemId, (shipped.get(i.orderItemId) ?? 0) + i.quantity);
  return order.items.map((i) => ({ orderItemId: i.id, quantity: i.quantity - (shipped.get(i.id) ?? 0) })).filter((i) => i.quantity > 0);
};

@Injectable()
export class ShipmentsService {
  constructor(private readonly db: PrismaService, private readonly orders: LifecycleService) {}

  private async carrier(idOrCode: string | undefined, number: string) {
    const list = await this.db.carrier.findMany({ where: { isActive: true } });
    const found = idOrCode ? list.find((c) => c.id === idOrCode || c.code === idOrCode.toLowerCase() || c.name.toLowerCase() === idOrCode.toLowerCase()) : detectCarrier(list, number);
    if (!found) throw new BadRequestException({ code: 'CARRIER', message: idOrCode ? 'Transporteur inconnu' : 'Choisissez le transporteur' });
    return found;
  }

  /** Statut de la commande deduit des quantites reellement expediees et livrees. */
  private async syncStatus(orderId: string) {
    const order = await this.orders.get(orderId);
    if (['CANCELLED', 'REFUNDED', 'PENDING_PAYMENT'].includes(order.status)) return order;
    const left = remaining(order);
    const allDelivered = !left.length && order.shipments.length > 0 && order.shipments.every((s) => s.status === 'delivered');
    const status = allDelivered ? 'DELIVERED' : !order.shipments.length ? 'PREPARING' : left.length ? 'PARTIALLY_SHIPPED' : 'SHIPPED';
    const first = status === 'DELIVERED' && order.status !== 'DELIVERED';
    await this.db.order.update({ where: { id: orderId }, data: { status, deliveredAt: status === 'DELIVERED' ? (order.deliveredAt ?? new Date()) : null } });
    if (first) {
      await this.orders.event(orderId, 'delivered');
      await this.orders.notifyCustomer(order, 'order.delivered');
    }
    return this.orders.get(orderId);
  }

  async create(orderId: string, d: NewShipment, userId: string) {
    const order = await this.orders.get(orderId);
    if (!['PAID', 'PREPARING', 'PARTIALLY_SHIPPED'].includes(order.status)) throw new BadRequestException({ code: 'NOT_SHIPPABLE', message: 'Cette commande n\'attend pas d\'expedition' });
    const number = cleanTracking(d.trackingNumber);
    if (number.length < 5) throw new BadRequestException('Numero de suivi trop court');
    const carrier = await this.carrier(d.carrierId, number);
    const left = remaining(order);
    const items = d.items?.length ? d.items : left;
    for (const i of items) {
      const max = left.find((l) => l.orderItemId === i.orderItemId)?.quantity ?? 0;
      if (i.quantity < 1 || i.quantity > max) throw new BadRequestException('Quantite a expedier invalide');
    }
    if (new Set(items.map((i) => i.orderItemId)).size !== items.length) throw new BadRequestException('Article en double');
    if (order.shipments.some((s) => s.carrierId === carrier.id && s.trackingNumber === number)) throw new BadRequestException('Ce numero est deja saisi pour cette commande');

    const shipment = await this.db.shipment.create({
      data: {
        orderId, carrierId: carrier.id, trackingNumber: number, trackingUrl: trackingLink(carrier.trackingUrl, number), createdById: userId, costCents: d.costCents,
        estimatedAt: d.estimatedAt ? new Date(d.estimatedAt) : null,
        items: { create: items.map((i) => ({ orderItemId: i.orderItemId, quantity: i.quantity })) },
        events: { create: { status: 'shipped' } },
      },
    });
    await this.orders.event(orderId, 'shipped', `${carrier.name} ${number}`, { userId, data: { shipmentId: shipment.id } });
    const updated = await this.syncStatus(orderId);
    if (d.notify !== false) await this.orders.notifyCustomer(order, 'order.shipped', { carrier: carrier.name, tracking: number }, { path: `${orderPath(order)}?tracking=1` });
    return updated;
  }

  private async find(id: string) {
    const s = await this.db.shipment.findUnique({ where: { id }, include: { carrier: true, order: true } });
    if (!s) throw new NotFoundException('Colis introuvable');
    return s;
  }

  /** Correction d'un numero errone : l'ancien reste dans l'historique et le client est prevenu. */
  async correct(id: string, d: { carrierId?: string; trackingNumber?: string; estimatedAt?: string; costCents?: number; notify?: boolean }, userId: string) {
    const s = await this.find(id);
    const number = d.trackingNumber ? cleanTracking(d.trackingNumber) : s.trackingNumber;
    const carrier = d.carrierId ? await this.carrier(d.carrierId, number) : s.carrier;
    const changed = number !== s.trackingNumber || carrier.id !== s.carrierId;
    const history = Array.isArray(s.history) ? s.history : [];
    await this.db.shipment.update({
      where: { id },
      data: {
        carrierId: carrier.id, trackingNumber: number, trackingUrl: trackingLink(carrier.trackingUrl, number), costCents: d.costCents,
        estimatedAt: d.estimatedAt ? new Date(d.estimatedAt) : undefined,
        history: changed ? json([...history, { carrier: s.carrier.name, trackingNumber: s.trackingNumber, replacedAt: new Date(), by: userId }]) : undefined,
      },
    });
    if (changed) {
      await this.orders.event(s.orderId, 'tracking_updated', `${carrier.name} ${number}`, { userId });
      if (d.notify !== false) await this.orders.notifyCustomer(s.order, 'order.tracking_updated', { carrier: carrier.name, tracking: number });
    }
    return this.orders.get(s.orderId);
  }

  async remove(id: string, userId: string) {
    const s = await this.find(id);
    if (s.status === 'delivered') throw new BadRequestException('Un colis livre ne peut pas etre supprime');
    await this.db.shipment.delete({ where: { id } });
    await this.orders.event(s.orderId, 'shipment_removed', `${s.carrier.name} ${s.trackingNumber}`, { userId, isPublic: false });
    return this.syncStatus(s.orderId);
  }

  async track(id: string, d: { status: string; message?: string; location?: string; occurredAt?: string }) {
    const s = await this.find(id);
    const occurredAt = d.occurredAt ? new Date(d.occurredAt) : new Date();
    await this.db.trackingEvent.create({ data: { shipmentId: id, status: d.status, message: d.message ?? '', location: d.location, occurredAt } });
    if (s.status !== 'delivered') await this.db.shipment.update({ where: { id }, data: { status: d.status, deliveredAt: d.status === 'delivered' ? occurredAt : undefined } });
    return this.syncStatus(s.orderId);
  }

  /** « Marquer livree » : tous les colis de la commande. */
  async delivered(orderId: string) {
    const order = await this.orders.get(orderId);
    if (!order.shipments.length) throw new BadRequestException('Aucun colis expedie');
    for (const s of order.shipments) if (s.status !== 'delivered') await this.track(s.id, { status: 'delivered' });
    return this.orders.get(orderId);
  }

  /** Fichier CSV : order_number, carrier, tracking_number (carrier facultatif si reconnu). */
  async import(file: Express.Multer.File | undefined, userId: string) {
    if (!file) throw new BadRequestException('Fichier manquant');
    const text = file.buffer.toString('utf8');
    let rows: Record<string, string>[];
    try {
      rows = parse(text, { columns: (h: string[]) => h.map((c) => c.trim().toLowerCase()), bom: true, trim: true, skip_empty_lines: true, delimiter: (text.split('\n')[0] ?? '').includes(';') ? ';' : ',' }) as Record<string, string>[];
    } catch (e) { throw new BadRequestException(`Fichier illisible : ${(e as Error).message}`); }
    const report = { total: rows.length, shipped: 0, errors: [] as { line: number; message: string }[] };
    for (const [i, row] of rows.slice(0, 1000).entries()) {
      try {
        const order = await this.db.order.findUnique({ where: { number: (row.order_number ?? '').toUpperCase() } });
        if (!order) throw new Error('Commande introuvable');
        await this.create(order.id, { carrierId: row.carrier || undefined, trackingNumber: row.tracking_number ?? '' }, userId);
        report.shipped++;
      } catch (e) {
        const response = (e as BadRequestException).getResponse?.();
        report.errors.push({ line: i + 2, message: String(asObject(response).message ?? (e as Error).message) });
      }
    }
    return report;
  }

  /** Mises a jour automatiques envoyees par un service de suivi, signees avec le secret partage. */
  async webhook(raw: Buffer | undefined, signature: string, body: { trackingNumber?: string; status?: string; message?: string; location?: string; occurredAt?: string }) {
    const secret = env().TRACKING_WEBHOOK_SECRET;
    if (!secret) throw new NotFoundException();
    const expected = createHmac('sha256', secret).update(raw ?? Buffer.alloc(0)).digest('hex');
    if (!safeEqual(expected, signature)) throw new BadRequestException('Signature invalide');
    if (!body.trackingNumber || !['in_transit', 'out_for_delivery', 'delivered', 'exception'].includes(body.status ?? '')) throw new BadRequestException('Donnees invalides');
    const list = await this.db.shipment.findMany({ where: { trackingNumber: cleanTracking(body.trackingNumber) } });
    for (const s of list) await this.track(s.id, body as { status: string });
    return { updated: list.length };
  }
}
