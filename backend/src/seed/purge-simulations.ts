import '../config/load-env';
import { Prisma, PrismaClient } from '@prisma/client';
import { createPrismaOptions } from '../prisma/prisma.service';

/**
 * Retire les commandes SIMULÉES (paiement « fake ») avant l'ouverture au public, et remet tout ce qu'elles ont touché
 * dans l'état d'avant : stock, lots, réservations, ventes cumulées, points de fidélité, codes promo, cartes cadeaux.
 *
 *   npm run db:purge-simulations              essai à blanc : calcule tout, n'écrit RIEN, affiche le résultat
 *   npm run db:purge-simulations -- --apply   supprime vraiment (faites une sauvegarde de la base avant)
 *
 * Sécurités :
 *  - seules les commandes dont TOUS les paiements sont simulés sont concernées : une commande qui a un vrai paiement
 *    (Stripe, PayPal) n'est jamais touchée, même si elle a aussi une tentative simulée ;
 *  - aucun e-mail ni notification n'est envoyé (le script n'utilise ni la file de tâches ni le service d'e-mails) ;
 *  - chaque commande est traitée dans sa propre transaction : en cas d'erreur, elle est laissée intacte ;
 *  - l'essai à blanc exécute exactement les mêmes opérations puis annule la transaction : le résultat affiché est fidèle.
 */

class DryRun extends Error {}

interface Effects {
  stock: Map<string, number>; // sku -> unités remises en stock
  lots: Map<string, number>; // sku -> unités remises dans les lots
  reserved: Map<string, number>; // sku -> réservations libérées
  sold: number; // ventes cumulées retirées des produits
  loyalty: number; // lignes de points supprimées
  coupons: Map<string, number>;
  gift: Map<string, number>; // code -> centimes rendus
  movements: number;
}

const add = (m: Map<string, number>, k: string, n: number) => m.set(k, (m.get(k) ?? 0) + n);
const money = (c: number) => `${(c / 100).toFixed(2)} $`;

async function purgeOrder(db: PrismaClient, orderId: string, dry: boolean, total: Effects) {
  const effects: Effects = { stock: new Map(), lots: new Map(), reserved: new Map(), sold: 0, loyalty: 0, coupons: new Map(), gift: new Map(), movements: 0 };
  try {
    await db.$transaction(async (tx: Prisma.TransactionClient) => {
      const order = await tx.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: true, refunds: true } });
      const skuOf = new Map<string, string>();
      for (const v of await tx.variant.findMany({ where: { id: { in: order.items.map((i) => i.variantId).filter((x): x is string => !!x) } }, select: { id: true, sku: true, trackStock: true } })) skuOf.set(v.id, v.sku);

      // 1. Stock : on annule le bilan net des mouvements de cette commande (vente, annulation, retour, remboursement)
      const moves = await tx.stockMovement.findMany({ where: { reference: order.number }, orderBy: { createdAt: 'asc' } });
      const net = new Map<string, number>();
      const sold = new Map<string, number>();
      for (const m of moves) {
        net.set(m.variantId, (net.get(m.variantId) ?? 0) + m.delta);
        if (m.reason === 'sale') sold.set(m.variantId, (sold.get(m.variantId) ?? 0) - m.delta);
      }
      for (const [variantId, delta] of net) {
        if (!delta) continue;
        await tx.variant.update({ where: { id: variantId }, data: { stock: { decrement: delta } } });
        add(effects.stock, skuOf.get(variantId) ?? variantId, -delta);
      }
      // le « stock après » des mouvements suivants suivait ces variations : on les recale puis on retire les lignes
      for (const m of moves) await tx.$executeRaw`UPDATE "StockMovement" SET "after" = "after" - ${m.delta} WHERE "variantId" = ${m.variantId} AND "createdAt" > ${m.createdAt} AND "id" <> ${m.id}`;
      effects.movements = (await tx.stockMovement.deleteMany({ where: { id: { in: moves.map((m) => m.id) } } })).count;

      // 2. Lots : la vente avait puisé dans les lots qui expirent en premier ; on rend les unités au premier d'entre eux
      for (const [variantId, qty] of sold) {
        if (qty <= 0) continue;
        const lot = await tx.lot.findFirst({ where: { variantId }, orderBy: [{ expiresAt: { sort: 'asc', nulls: 'last' } }, { receivedAt: 'asc' }] });
        if (lot) {
          await tx.lot.update({ where: { id: lot.id }, data: { quantity: { increment: qty } } });
          add(effects.lots, skuOf.get(variantId) ?? variantId, qty);
        }
      }

      // 3. Réservations encore tenues (commande jamais payée ni annulée)
      if (order.status === 'PENDING_PAYMENT') {
        for (const i of order.items) {
          if (!i.variantId) continue;
          const n = await tx.$executeRaw`UPDATE "Variant" SET reserved = GREATEST(reserved - ${i.quantity}, 0) WHERE id = ${i.variantId} AND "trackStock"`;
          if (n) add(effects.reserved, skuOf.get(i.variantId) ?? i.variantId, i.quantity);
        }
      }

      // 4. Ventes cumulées des produits (ajoutées au paiement)
      if (order.paidAt) {
        for (const i of order.items) {
          if (!i.productId) continue;
          await tx.$executeRaw`UPDATE "Product" SET "salesCount" = GREATEST("salesCount" - ${i.quantity}, 0) WHERE id = ${i.productId}`;
          effects.sold += i.quantity;
        }
      }

      // 5. Points de fidélité
      effects.loyalty = (await tx.loyaltyEntry.deleteMany({ where: { reference: order.id, reason: { in: ['order', 'order_cancelled'] } } })).count;

      // 6. Code promo : il est compté à la création de la commande et rendu seulement à l'annulation
      if (order.couponCode && order.status !== 'CANCELLED') {
        const n = await tx.coupon.updateMany({ where: { code: order.couponCode, usedCount: { gt: 0 } }, data: { usedCount: { decrement: 1 } } });
        if (n.count) add(effects.coupons, order.couponCode, 1);
      }

      // 7. Carte cadeau : débitée à la création ; rendue à l'annulation sans paiement ou par les remboursements « carte cadeau »
      if (order.giftCardCode && order.giftCardCents > 0) {
        const credited = order.status === 'CANCELLED' && !order.paidAt ? order.giftCardCents : order.refunds.filter((r) => r.providerRef === 'gift_card').reduce((n, r) => n + r.amountCents, 0);
        const back = Math.max(0, order.giftCardCents - credited);
        if (back > 0) {
          await tx.giftCard.updateMany({ where: { code: order.giftCardCode }, data: { balanceCents: { increment: back } } });
          add(effects.gift, order.giftCardCode, back);
        }
      }

      // 8. La commande (lignes, paiements, remboursements, envois, retours et historique partent avec elle)
      await tx.order.delete({ where: { id: orderId } });
      if (dry) throw new DryRun();
    }, { timeout: 30_000 });
  } catch (e) {
    if (!(e instanceof DryRun)) throw e;
  }
  for (const k of ['stock', 'lots', 'reserved', 'coupons', 'gift'] as const) for (const [name, n] of effects[k]) add(total[k], name, n);
  total.sold += effects.sold;
  total.loyalty += effects.loyalty;
  total.movements += effects.movements;
}

const show = (title: string, m: Map<string, number>, fmt: (n: number) => string = String) => {
  if (!m.size) return;
  console.log(`  ${title} :`);
  for (const [k, n] of [...m].sort()) console.log(`    - ${k} : ${fmt(n)}`);
};

async function main() {
  const apply = process.argv.includes('--apply');
  const db = new PrismaClient(createPrismaOptions());
  try {
    const orders = await db.order.findMany({
      where: { payments: { some: { provider: 'fake' }, none: { provider: { not: 'fake' } } } },
      select: { id: true, number: true, status: true, totalCents: true, createdAt: true },
      orderBy: { createdAt: 'asc' },
    });
    const real = await db.order.count({ where: { payments: { some: { provider: { not: 'fake' } } } } });
    const mixedOrders = await db.order.count({ where: { AND: [{ payments: { some: { provider: 'fake' } } }, { payments: { some: { provider: { not: 'fake' } } } }] } });

    console.log(apply ? 'MODE RÉEL : les commandes simulées vont être supprimées.' : 'ESSAI À BLANC : rien ne sera écrit (ajoutez --apply pour supprimer).');
    console.log(`${orders.length} commande(s) simulée(s) trouvée(s) · ${real} commande(s) avec un vrai paiement (jamais touchées)${mixedOrders ? ` · ${mixedOrders} mixte(s) ignorée(s)` : ''}.`);
    if (!orders.length) return;
    for (const o of orders) console.log(`  ${o.number}  ${o.status.padEnd(18)} ${money(o.totalCents).padStart(10)}  ${o.createdAt.toISOString().slice(0, 16).replace('T', ' ')}`);

    const total: Effects = { stock: new Map(), lots: new Map(), reserved: new Map(), sold: 0, loyalty: 0, coupons: new Map(), gift: new Map(), movements: 0 };
    let done = 0;
    for (const o of orders) {
      try {
        await purgeOrder(db, o.id, !apply, total);
        done++;
      } catch (e) {
        console.error(`Commande ${o.number} laissée intacte : ${(e as Error).message}`);
      }
    }

    console.log(`\n${apply ? 'Supprimées' : 'À supprimer'} : ${done}/${orders.length} commande(s).`);
    show('Stock remis', total.stock);
    show('Unités rendues aux lots', total.lots);
    show('Réservations libérées', total.reserved);
    show('Codes promo décomptés (utilisations en moins)', total.coupons);
    show('Cartes cadeaux recréditées', total.gift, money);
    console.log(`  Ventes cumulées retirées : ${total.sold} · points de fidélité supprimés : ${total.loyalty} · mouvements de stock retirés : ${total.movements}`);

    // Vérification : plus aucune simulation, et aucun stock/réservation négatif
    if (apply) {
      const left = await db.order.count({ where: { payments: { some: { provider: 'fake' }, none: { provider: { not: 'fake' } } } } });
      const bad = await db.$queryRaw<{ sku: string }[]>`SELECT sku FROM "Variant" WHERE stock < 0 OR reserved < 0 OR reserved > GREATEST(stock, 0)`;
      console.log(`\nContrôle : ${left} commande(s) simulée(s) restante(s) · ${bad.length} référence(s) avec un stock ou une réservation incohérent(e)${bad.length ? ` (${bad.map((b) => b.sku).join(', ')}) : vérifiez-les dans Stock` : ''}.`);
    }
    console.log('\nÀ faire à la main : comptes clients de test, avis de test (Avis → modérer) et messages de test, s\'il y en a.');
  } finally {
    await db.$disconnect();
  }
}

void main().catch((e) => { console.error(e); process.exit(1); });
