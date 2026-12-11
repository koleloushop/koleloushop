import '../config/load-env';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { slugify } from '../common/i18n';
import { json } from '../common/json';
import { ProductsService } from '../modules/catalog/products.service';
import { SearchService } from '../modules/catalog/search.service';
import { applyFiches } from './fiches';
import { InventoryService } from '../modules/inventory/inventory.service';
import { MediaService } from '../modules/media/media.service';
import { PrismaService } from '../prisma/prisma.service';
import { HOME_EXTRA_BLOCKS } from './pages';
import { context } from './seed';

/**
 * Catalogue de demonstration illustre par de vraies photos (dossier assets/demo).
 * Les visuels « render-* » sont des mises en scene studio a la marque KoLelouShop.
 *
 *   npm run db:demo              ajoute les produits (si absents) et habille l'accueil
 *   npm run db:demo -- --fresh   remplace les anciens produits de demonstration par ceux-ci
 *   npm run db:demo -- --reset   retire les produits de demonstration
 */
const PHOTOS = join(process.cwd(), 'assets', 'demo');

type Tr = [string, string, string];
interface Demo {
  names: Tr; short: Tr; long?: Tr; dept: string[]; photos: string[]; brand?: string;
  price: number; compare?: number; stock: number; set?: string; attributes?: Record<string, unknown>; collections?: string[]; featured?: boolean; options?: string[]; flags?: { flammable?: boolean; fragile?: boolean };
}

const DEMO: Demo[] = [
  // ───── Beauté : visage ─────
  { names: ['Crème hydratante visage', 'Moisturizing Face Cream', 'Crema hidratante facial'], short: ['Peau douce, éclatante et hydratée 24 h', 'Soft, glowing skin, hydrated for 24 h', 'Piel suave, luminosa e hidratada 24 h'],
    long: ['Une texture fondante qui pénètre en quelques secondes. Idéale matin et soir, sous le maquillage comme en soin de nuit.', 'A melting texture that absorbs in seconds. Perfect morning and night, under makeup or as a night cream.', 'Una textura fundente que se absorbe en segundos. Ideal mañana y noche, bajo el maquillaje o como crema de noche.'],
    dept: ['face'], photos: ['beauty-grey', 'beauty-pink'], price: 2490, compare: 2990, stock: 30, set: 'cosmetic', featured: true, attributes: { skinType: 'all' } },
  { names: ['Masque visage à l’argile', 'Clay Face Mask', 'Mascarilla facial de arcilla'], short: ['Purifie et affine le grain de peau', 'Purifies and refines skin texture', 'Purifica y afina la textura de la piel'],
    long: ['Le rituel « institut » à la maison : appliquez au pinceau, laissez poser 10 minutes, rincez. Peau nette et lumineuse.', 'The spa ritual at home: brush it on, leave for 10 minutes, rinse. Clear, radiant skin.', 'El ritual de spa en casa: aplíquela con pincel, deje actuar 10 minutos y enjuague. Piel limpia y luminosa.'],
    dept: ['face'], photos: ['soin-visage-pinceau', 'soin-visage-masque'], price: 1890, stock: 26, set: 'cosmetic', featured: true, attributes: { skinType: 'oily' } },
  { names: ['Coffret hydratation en profondeur', 'Deep Hydration Gift Set', 'Estuche de hidratación profunda'], short: ['3 soins pour peaux sèches, prêt à offrir', '3 treatments for dry skin, ready to give', '3 cuidados para piel seca, listo para regalar'],
    dept: ['gift-sets', 'face'], brand: 'Maison Velicia', photos: ['coffret-velicia'], price: 5900, compare: 6900, stock: 12, set: 'cosmetic', featured: true, attributes: { skinType: 'dry' } },

  // ───── Beauté : corps et parfums ─────
  { names: ['Beurre de karité pur', 'Pure Shea Butter', 'Manteca de karité pura'], short: ['Nourrit peau et cheveux', 'Nourishes skin and hair', 'Nutre piel y cabello'],
    dept: ['body'], photos: ['render-karite'], price: 1299, compare: 1599, stock: 40, set: 'cosmetic', collections: ['african-corner'], featured: true, options: ['8 oz', '16 oz'] },
  { names: ['Eau de parfum Ambre', 'Amber Eau de Parfum', 'Eau de parfum Ámbar'], short: ['Notes chaudes et enveloppantes', 'Warm, enveloping notes', 'Notas cálidas y envolventes'],
    dept: ['fragrances'], photos: ['render-parfum'], price: 3499, stock: 18, set: 'cosmetic', flags: { flammable: true, fragile: true } },

  // ───── Beauté : cheveux ─────
  { names: ['Huile capillaire au romarin', 'Rosemary Hair Oil', 'Aceite capilar de romero'], short: ['Fortifie et stimule le cuir chevelu', 'Strengthens and stimulates the scalp', 'Fortalece y estimula el cuero cabelludo'],
    dept: ['hair'], photos: ['render-huile'], price: 999, stock: 35, set: 'cosmetic', featured: true },
  { names: ['Leave-in démêlant & douceur', 'Detangling Leave-In Conditioner', 'Leave-in desenredante y suavidad'], short: ['Hydrate et facilite le coiffage', 'Hydrates and makes styling easy', 'Hidrata y facilita el peinado'],
    dept: ['hair'], brand: 'Les Soins Dasma', photos: ['dasma-leave-in'], price: 1690, stock: 28, set: 'cosmetic', featured: true },
  { names: ['Masque nourrissant & réparateur', 'Nourishing Repair Hair Mask', 'Mascarilla nutritiva y reparadora'], short: ['Nourrit, répare et fortifie', 'Nourishes, repairs and strengthens', 'Nutre, repara y fortalece'],
    dept: ['hair'], brand: 'Les Soins Dasma', photos: ['dasma-masque'], price: 2290, stock: 22, set: 'cosmetic', featured: true },
  { names: ['Baume réparateur à l’hibiscus', 'Hibiscus Repair Balm', 'Bálsamo reparador de hibisco'], short: ['Répare, fortifie et sublime', 'Repairs, strengthens and adds shine', 'Repara, fortalece y da brillo'],
    dept: ['hair'], brand: 'Les Soins Dasma', photos: ['dasma-baume'], price: 1990, stock: 24, set: 'cosmetic' },
  { names: ['Mèches faux locs 18"', 'Faux Locs Crochet Hair 18"', 'Extensiones faux locs 18"'], short: ['Pose crochet, rendu naturel et léger', 'Crochet install, natural and lightweight', 'Instalación crochet, natural y ligera'],
    dept: ['hair'], photos: ['locs-tropical', 'locs-chignon', 'locs-sourire'], price: 1599, compare: 1899, stock: 45, collections: ['african-corner'], featured: true, options: ['18"', '24"'] },
  { names: ['Mèches box braids pré-étirées', 'Pre-Stretched Box Braids Hair', 'Extensiones box braids pre-estiradas'], short: ['Prêtes à tresser, sans démangeaisons', 'Ready to braid, itch-free', 'Listas para trenzar, sin picor'],
    dept: ['hair', 'low-prices'], photos: ['box-braids', 'tresses-feed-in'], price: 899, stock: 60, collections: ['african-corner'] },
  { names: ['Mèches à tresses châtain naturel', 'Natural Chestnut Braiding Hair', 'Extensiones para trenzas castaño natural'], short: ['Pour tresses collées et nattes', 'For cornrows and Dutch braids', 'Para trenzas pegadas y holandesas'],
    dept: ['hair', 'low-prices'], photos: ['tresses-collees'], price: 799, stock: 40 },

  // ───── Cuisine ─────
  { names: ['Set de 9 ustensiles en inox', 'Stainless Steel Utensil Set (9 pcs)', 'Juego de 9 utensilios de acero inoxidable'], short: ['Robustes, élégants, passent au lave-vaisselle', 'Sturdy, elegant, dishwasher safe', 'Resistentes, elegantes, aptos para lavavajillas'],
    dept: ['tableware'], photos: ['ustensiles-inox'], price: 3990, compare: 4990, stock: 20, set: 'kitchen', attributes: { material: 'stainless' }, featured: true },
  { names: ['Set cuisine 19 pièces avec couteaux', '19-Piece Kitchen Set with Knives', 'Set de cocina de 19 piezas con cuchillos'], short: ['Ustensiles, couteaux, ciseaux et support', 'Utensils, knives, scissors and holder', 'Utensilios, cuchillos, tijeras y soporte'],
    dept: ['knives', 'bundles'], photos: ['set-cuisine-couteaux'], price: 6490, compare: 7990, stock: 14, set: 'kitchen', attributes: { material: 'stainless' }, featured: true },
  { names: ['Ustensiles silicone rose & bois (12 pièces)', 'Pink Silicone & Wood Utensils (12 pcs)', 'Utensilios de silicona rosa y madera (12 piezas)'], short: ['Ne raye pas vos poêles', 'Won’t scratch your pans', 'No raya sus sartenes'],
    dept: ['baking', 'bundles'], photos: ['ustensiles-roses'], price: 2490, compare: 2990, stock: 25, set: 'kitchen', attributes: { material: 'silicone' } },
  { names: ['Poêle antiadhésive 28 cm', 'Nonstick Skillet 11 in', 'Sartén antiadherente 28 cm'], short: ['Compatible induction', 'Induction ready', 'Apta para inducción'],
    dept: ['pots-and-pans', 'pots-pans'], photos: ['render-poele'], price: 2999, compare: 3999, stock: 22, set: 'kitchen', attributes: { material: 'aluminum', induction: true } },
  { names: ['Bouteille isotherme 1 L', 'Insulated Bottle 1 L', 'Termo 1 L'], short: ['Chaud 24 h, froid 30 h — maté, thé, café', 'Hot 24 h, cold 30 h — mate, tea, coffee', 'Caliente 24 h, frío 30 h — mate, té, café'],
    dept: ['kitchen-storage'], brand: 'Tempera', photos: ['thermos'], price: 3290, stock: 18, collections: ['latino-corner'], featured: true },

  // ───── Électroménager ─────
  { names: ['Micro-ondes 20 L', 'Microwave Oven 0.7 cu ft', 'Microondas 20 L'], short: ['Simple, compact, 5 niveaux de puissance', 'Simple, compact, 5 power levels', 'Simple, compacto, 5 niveles de potencia'],
    dept: ['appliances'], brand: 'Kenwood', photos: ['micro-ondes'], price: 8990, compare: 9990, stock: 8, flags: { fragile: true }, featured: true },

  // ───── Maison, mode, bébé, cadeaux ─────
  { names: ['Bougie parfumée vanille', 'Vanilla Scented Candle', 'Vela aromática de vainilla'], short: ['Ambiance cosy, 40 h de combustion', 'Cozy mood, 40 h burn time', 'Ambiente acogedor, 40 h de duración'],
    dept: ['decor', 'low-prices'], photos: ['render-bougie'], price: 899, stock: 50 },
  { names: ['Cabas en tissu wax', 'Wax Print Tote Bag', 'Bolso de tela wax'], short: ['Coloré et solide', 'Colorful and sturdy', 'Colorido y resistente'],
    dept: ['bags'], photos: ['render-cabas'], price: 2199, stock: 16, collections: ['african-corner'] },
  { names: ['Lait doux bébé', 'Gentle Baby Lotion', 'Leche suave para bebé'], short: ['Peaux sensibles, sans parfum', 'Sensitive skin, fragrance free', 'Piel sensible, sin perfume'],
    dept: ['baby-care'], photos: ['render-bebe'], price: 1290, stock: 30, set: 'cosmetic', attributes: { skinType: 'sensitive' } },
  { names: ['Coffret cadeau douceur', 'Self-Care Gift Set', 'Estuche de cuidado personal'], short: ['Prêt à offrir', 'Ready to give', 'Listo para regalar'],
    dept: ['gift-sets'], photos: ['render-coffret'], price: 3999, stock: 3 },
];

export async function resetDemo(db: PrismaService) {
  const rows = await db.product.findMany({ where: { isDemo: true }, include: { media: true, variants: { include: { orderItems: { take: 1 } } } } });
  for (const p of rows) {
    if (p.variants.some((v) => v.orderItems.length)) await db.product.update({ where: { id: p.id }, data: { deletedAt: new Date(), status: 'ARCHIVED', isDemo: false } });
    else {
      await db.product.delete({ where: { id: p.id } });
      await db.media.updateMany({ where: { id: { in: p.media.map((m) => m.mediaId) } }, data: { deletedAt: new Date() } });
    }
  }
  return rows.length;
}

/**
 * Met l'accueil en forme : ajoute les blocs « vitrine » et « inspiration coiffures » s'ils manquent
 * (juste après les rayons) et descend les 4 promesses (livraison, paiement, retours, écoute)
 * en bas de page, juste avant la lettre d'information. Renvoie le nombre de blocs ajoutés.
 */
export async function dressHome(db: PrismaService) {
  const load = () => db.page.findUnique({ where: { key: 'home' }, include: { blocks: { orderBy: { position: 'asc' } } } });
  let page = await load();
  if (!page) return 0;
  const missing = HOME_EXTRA_BLOCKS.filter((b) => !page!.blocks.some((x) => x.type === b.type));
  if (missing.length) {
    const anchor = page.blocks.find((b) => b.type === 'categories') ?? page.blocks[0];
    const at = anchor ? anchor.position + 1 : 0;
    await db.$transaction([
      ...page.blocks.filter((b) => b.position >= at).map((b) => db.block.update({ where: { id: b.id }, data: { position: b.position + missing.length } })),
      ...missing.map((b, i) => db.block.create({ data: { pageId: page!.id, type: b.type, position: at + i, config: json(b.config), content: json(b.content) } })),
    ]);
    page = await load();
    if (!page) return missing.length;
  }
  // Promesses en haut de page (ancienne mise en page) : on les descend une seule fois, avant la newsletter.
  const blocks = page.blocks;
  const promises = blocks.find((b) => b.type === 'promises');
  if (promises && blocks.indexOf(promises) <= 2) {
    const rest = blocks.filter((b) => b.id !== promises.id);
    const news = rest.findIndex((b) => b.type === 'newsletter');
    rest.splice(news === -1 ? rest.length : news, 0, promises);
    await db.$transaction(rest.map((b, i) => db.block.update({ where: { id: b.id }, data: { position: i } })));
  }
  return missing.length;
}

/**
 * Traite les photos restées « en attente » (file d'attente sans Redis ni worker au moment de l'envoi)
 * ou en échec : sans cela elles n'ont pas d'adresse et s'affichent cassées dans la boutique.
 */
export async function repairMedia(db: PrismaService, media: MediaService) {
  const stuck = await db.media.findMany({ where: { deletedAt: null, kind: 'image', OR: [{ status: { in: ['PENDING', 'PROCESSING', 'FAILED'] } }, { url: '' }] }, select: { id: true } });
  let fixed = 0;
  for (const m of stuck) {
    await media.process(m.id); // ne lève pas d'erreur : un échec passe le média en FAILED avec le motif
    const after = await db.media.findUnique({ where: { id: m.id }, select: { status: true, error: true } });
    if (after?.status === 'READY') fixed++;
    else console.warn(`  ! photo ${m.id} non traitee : ${after?.error ?? 'raison inconnue'}`);
  }
  return fixed;
}

/** Rayons du produit (slugs anglais) : tous ceux qui existent dans la boutique. */
async function categoryIds(db: PrismaService, slugs: string[]) {
  const rows = await db.categoryTranslation.findMany({ where: { locale: 'en', slug: { in: slugs } } });
  return [...new Set(rows.map((r) => r.categoryId))];
}

async function main() {
  const app = await context();
  try {
    const db = app.get(PrismaService);
    if (process.argv.includes('--reset')) return console.log(`${await resetDemo(db)} produit(s) de demonstration retire(s).`);
    if (process.argv.includes('--fresh')) console.log(`${await resetDemo(db)} ancien(s) produit(s) de demonstration retire(s).`);
    const added = await dressHome(db);
    if (added) console.log(`${added} bloc(s) ajoute(s) a l'accueil (vitrine, inspiration coiffures).`);
    const media = app.get(MediaService);
    const fixed = await repairMedia(db, media);
    if (fixed) console.log(`${fixed} photo(s) en attente traitee(s) : elles s'affichent maintenant dans la boutique.`);
    if (await db.product.count({ where: { isDemo: true } })) return console.log('Les produits de demonstration sont deja la (npm run db:demo -- --fresh pour les remplacer par la version avec photos).');
    const admin = await db.user.findFirst({ where: { isStaff: true } });
    if (!admin) throw new Error('Lancez d\'abord : npm run db:seed');
    const products = app.get(ProductsService);
    const inventory = app.get(InventoryService);
    const uploaded = new Map<string, string>();

    const photo = async (name: string) => {
      if (uploaded.has(name)) return uploaded.get(name)!;
      const file = join(PHOTOS, `${name}.jpg`);
      if (!existsSync(file)) throw new Error(`Photo manquante : assets/demo/${name}.jpg`);
      const buffer = readFileSync(file);
      const m = await media.upload({ buffer, size: buffer.length, originalname: `${name}.jpg`, mimetype: 'image/jpeg' } as Express.Multer.File, admin.id);
      // Traitement immédiat : la boutique n'attend pas un worker Redis pour afficher la photo.
      const saved = await db.media.findUnique({ where: { id: m.id }, select: { status: true, url: true } });
      if (saved?.status !== 'READY' || !saved.url) await media.process(m.id);
      uploaded.set(name, m.id);
      return m.id;
    };

    for (const [i, d] of DEMO.entries()) {
      const categories = await categoryIds(db, d.dept);
      const set = d.set ? await db.attributeSet.findUnique({ where: { key: d.set } }) : null;
      const brand = d.brand ? await db.brand.upsert({ where: { name: d.brand }, create: { name: d.brand, slug: slugify(d.brand) }, update: {} }) : null;
      const mediaIds: string[] = [];
      for (const ph of d.photos) mediaIds.push(await photo(ph));
      const long = d.long ?? d.short;
      const p = await products.create({
        translations: (['fr', 'en', 'es'] as const).map((locale, k) => ({ locale, name: d.names[k], shortDescription: d.short[k], description: `<p>${long[k]}</p>` })),
        variants: (d.options ?? ['']).map((o, k) => ({ sku: `DEMO-${String(i + 1).padStart(3, '0')}${o ? `-${k + 1}` : ''}`, priceCents: d.price + k * 700, compareAtCents: d.compare ? d.compare + k * 700 : undefined, costCents: Math.round(d.price * 0.45), stock: d.stock, weightGrams: 350, options: (o ? { size: o } : {}) as Record<string, string> })),
        categoryIds: categories, mediaIds, brandId: brand?.id, attributeSetId: set?.id, attributes: d.attributes, isFeatured: d.featured, ...d.flags,
      });
      await db.product.update({ where: { id: p.id }, data: { isDemo: true } });
      await products.setStatus(p.id, { status: 'PUBLISHED' });
      for (const key of d.collections ?? []) {
        const c = await db.collection.findUnique({ where: { key } });
        if (c) await db.collectionProduct.create({ data: { collectionId: c.id, productId: p.id } });
      }
      // Un lot qui se périme bientôt : montre le déstockage automatique sur un seul produit.
      if (d.photos[0] === 'dasma-baume') await inventory.receive({ variantId: p.variants[0].id, code: 'LOT-DEMO', quantity: 6, expiresAt: new Date(Date.now() + 60 * 86_400_000).toISOString() }, admin.id);
      console.log(`  ✓ ${d.names[0]}`);
    }
    const fiches = await applyFiches(db, app.get(SearchService));
    console.log(`${fiches.updated} fiche(s) produit completee(s) (description, points forts, utilisation, SEO).`);
    console.log(`${DEMO.length} produits de demonstration publies, avec photos.`);
  } finally {
    await app.close();
  }
}
if (require.main === module) void main().catch((e) => { console.error(e); process.exit(1); });
