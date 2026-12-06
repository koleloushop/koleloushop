import '../config/load-env';
import sharp from 'sharp';
import { ProductsService } from '../modules/catalog/products.service';
import { InventoryService } from '../modules/inventory/inventory.service';
import { MediaService } from '../modules/media/media.service';
import { PrismaService } from '../prisma/prisma.service';
import { context } from './seed';

type Shape = 'jar' | 'bottle' | 'tube' | 'pan' | 'blender' | 'fryer' | 'knife' | 'candle' | 'bag' | 'box';

/** Illustrations simples pour les produits de demonstration (aucune photo empruntee). */
const SHAPES: Record<Shape, (c: string) => string> = {
  jar: (c) => `<rect x="300" y="430" width="400" height="330" rx="70" fill="${c}"/><rect x="330" y="340" width="340" height="110" rx="26" fill="#C9A45C"/><rect x="370" y="530" width="260" height="130" rx="18" fill="#fff" opacity=".9"/>`,
  bottle: (c) => `<rect x="455" y="170" width="90" height="120" rx="18" fill="#C9A45C"/><path d="M440 280h120v60c0 30 80 60 80 150v270a40 40 0 0 1-40 40H400a40 40 0 0 1-40-40V490c0-90 80-120 80-150Z" fill="${c}"/><rect x="395" y="540" width="210" height="160" rx="14" fill="#fff" opacity=".9"/>`,
  tube: (c) => `<path d="M370 200h260l-30 520H400Z" fill="${c}"/><rect x="410" y="720" width="180" height="90" rx="20" fill="#C9A45C"/><rect x="420" y="360" width="160" height="180" rx="14" fill="#fff" opacity=".9"/>`,
  pan: (c) => `<ellipse cx="420" cy="560" rx="290" ry="170" fill="${c}"/><ellipse cx="420" cy="530" rx="250" ry="135" fill="#2c2f36"/><rect x="660" y="505" width="270" height="52" rx="26" fill="#C9A45C"/>`,
  blender: (c) => `<path d="M370 220h260l-40 360H410Z" fill="#dfe7ee" opacity=".95"/><rect x="390" y="180" width="220" height="50" rx="20" fill="#2c2f36"/><rect x="360" y="580" width="280" height="230" rx="46" fill="${c}"/><circle cx="500" cy="700" r="44" fill="#C9A45C"/>`,
  fryer: (c) => `<rect x="280" y="250" width="440" height="560" rx="150" fill="${c}"/><rect x="340" y="560" width="320" height="190" rx="40" fill="#2c2f36"/><rect x="430" y="620" width="140" height="46" rx="23" fill="#C9A45C"/><circle cx="500" cy="390" r="66" fill="#fff" opacity=".9"/>`,
  knife: (c) => `<path d="M180 620 640 250c60-30 100 30 60 110L560 600Z" fill="#cfd5dc"/><rect x="520" y="560" width="300" height="100" rx="40" transform="rotate(38 560 600)" fill="${c}"/>`,
  candle: (c) => `<rect x="320" y="430" width="360" height="350" rx="46" fill="${c}"/><ellipse cx="500" cy="440" rx="180" ry="34" fill="#f4e7cf"/><path d="M500 250c60 70 40 150 0 150s-60-80 0-150Z" fill="#e7a93f"/><rect x="492" y="390" width="16" height="50" fill="#5a4630"/>`,
  bag: (c) => `<path d="M390 380c0-190 220-190 220 0" fill="none" stroke="#C9A45C" stroke-width="34"/><path d="M290 370h420l50 420a30 30 0 0 1-30 34H270a30 30 0 0 1-30-34Z" fill="${c}"/>`,
  box: (c) => `<rect x="260" y="420" width="480" height="370" rx="30" fill="${c}"/><rect x="235" y="350" width="530" height="110" rx="26" fill="${c}"/><rect x="468" y="350" width="64" height="440" fill="#C9A45C"/><path d="M500 350c-170-20-150-170 0-30 150-140 170 10 0 30Z" fill="#C9A45C"/>`,
};

const image = (shape: Shape, color: string, tint: string) =>
  sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="1400" viewBox="0 0 1000 1000"><defs><radialGradient id="b" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="${tint}"/></radialGradient></defs><rect width="1000" height="1000" fill="url(#b)"/><ellipse cx="500" cy="830" rx="300" ry="34" fill="#000" opacity=".12"/>${SHAPES[shape](color)}</svg>`)).jpeg({ quality: 90 }).toBuffer();

interface Demo {
  names: [string, string, string]; short: [string, string, string]; dept: string; shape: Shape; color: string; tint: string;
  price: number; compare?: number; stock: number; set?: string; attributes?: Record<string, unknown>; collections?: string[]; featured?: boolean; options?: string[]; flags?: { flammable?: boolean; fragile?: boolean };
}

const DEMO: Demo[] = [
  { names: ['Beurre de karité pur', 'Pure Shea Butter', 'Manteca de karité pura'], short: ['Nourrit peau et cheveux', 'Nourishes skin and hair', 'Nutre piel y cabello'], dept: 'body', shape: 'jar', color: '#7A4A12', tint: '#F6EBD9', price: 1299, compare: 1599, stock: 40, set: 'cosmetic', collections: ['african-corner'], featured: true, options: ['8 oz', '16 oz'] },
  { names: ['Savon noir africain', 'African Black Soap', 'Jabón negro africano'], short: ['Nettoie en douceur', 'Gentle cleansing', 'Limpieza suave'], dept: 'face', shape: 'box', color: '#3b2a1e', tint: '#EFE6DC', price: 749, stock: 60, set: 'cosmetic', collections: ['african-corner'] },
  { names: ['Huile capillaire au romarin', 'Rosemary Hair Oil', 'Aceite capilar de romero'], short: ['Soin du cuir chevelu', 'Scalp care', 'Cuidado del cuero cabelludo'], dept: 'hair', shape: 'bottle', color: '#2F5D43', tint: '#E6F0E8', price: 999, stock: 35, set: 'cosmetic', featured: true },
  { names: ['Eau de parfum Ambre', 'Amber Eau de Parfum', 'Eau de parfum Ámbar'], short: ['Notes chaudes', 'Warm notes', 'Notas cálidas'], dept: 'fragrances', shape: 'bottle', color: '#8E3141', tint: '#F8ECEE', price: 3499, stock: 18, set: 'cosmetic', flags: { flammable: true, fragile: true }, featured: true },
  { names: ['Poêle antiadhésive 28 cm', 'Nonstick Skillet 11 in', 'Sartén antiadherente 28 cm'], short: ['Compatible induction', 'Induction ready', 'Apta para inducción'], dept: 'pots-pans', shape: 'pan', color: '#531B24', tint: '#F4EDE8', price: 2999, compare: 3999, stock: 22, set: 'kitchen', attributes: { material: 'aluminum', induction: true }, featured: true },
  { names: ['Couteau de chef 8"', '8" Chef Knife', 'Cuchillo de chef 8"'], short: ['Lame en acier inoxydable', 'Stainless steel blade', 'Hoja de acero inoxidable'], dept: 'knives', shape: 'knife', color: '#3E2723', tint: '#EAEEF2', price: 1899, stock: 25, set: 'kitchen', attributes: { material: 'stainless' } },
  { names: ['Presse à tortillas en fonte', 'Cast Iron Tortilla Press', 'Prensa para tortillas de hierro'], short: ['Tortillas maison', 'Homemade tortillas', 'Tortillas caseras'], dept: 'baking', shape: 'pan', color: '#33373f', tint: '#EAF3F3', price: 2499, stock: 12, set: 'kitchen', attributes: { material: 'cast-iron' }, collections: ['latino-corner'] },
  { names: ['Blender puissant 1000 W', '1000 W Power Blender', 'Licuadora potente 1000 W'], short: ['Smoothies et sauces', 'Smoothies and sauces', 'Batidos y salsas'], dept: 'blenders', shape: 'blender', color: '#531B24', tint: '#EAF1F6', price: 4999, compare: 6499, stock: 14, set: 'appliance', attributes: { power: 1000, voltage: '110-120 V', certification: 'ETL' }, featured: true },
  { names: ['Friteuse à air 5 L', '5.3 qt Air Fryer', 'Freidora de aire 5 L'], short: ['Croustillant sans excès d\'huile', 'Crispy with less oil', 'Crujiente con menos aceite'], dept: 'air-fryers', shape: 'fryer', color: '#22252B', tint: '#EEF0F4', price: 7999, stock: 9, set: 'appliance', attributes: { power: 1500, voltage: '110-120 V', certification: 'UL' }, featured: true },
  { names: ['Bougie parfumée vanille', 'Vanilla Scented Candle', 'Vela aromática de vainilla'], short: ['Ambiance cosy', 'Cozy mood', 'Ambiente acogedor'], dept: 'decor', shape: 'candle', color: '#B9834F', tint: '#FBF1E4', price: 899, stock: 50 },
  { names: ['Cabas en tissu wax', 'Wax Print Tote Bag', 'Bolso de tela wax'], short: ['Coloré et solide', 'Colorful and sturdy', 'Colorido y resistente'], dept: 'bags', shape: 'bag', color: '#C2561E', tint: '#FDF0E4', price: 2199, stock: 16, collections: ['african-corner'] },
  { names: ['Coffret cadeau douceur', 'Self-Care Gift Set', 'Estuche de cuidado personal'], short: ['Prêt à offrir', 'Ready to give', 'Listo para regalar'], dept: 'gift-sets', shape: 'box', color: '#6B1F30', tint: '#FDEEF0', price: 3999, stock: 3 },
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

async function main() {
  const app = await context();
  try {
    const db = app.get(PrismaService);
    if (process.argv.includes('--reset')) return console.log(`${await resetDemo(db)} produit(s) de demonstration retire(s).`);
    if (await db.product.count({ where: { isDemo: true } })) return console.log('Les produits de demonstration sont deja la (npm run db:demo -- --reset pour les retirer).');
    const admin = await db.user.findFirst({ where: { isStaff: true } });
    if (!admin) throw new Error('Lancez d\'abord : npm run db:seed');
    const products = app.get(ProductsService);
    const media = app.get(MediaService);
    const inventory = app.get(InventoryService);

    for (const [i, d] of DEMO.entries()) {
      const category = await db.categoryTranslation.findFirst({ where: { locale: 'en', slug: d.dept } });
      const set = d.set ? await db.attributeSet.findUnique({ where: { key: d.set } }) : null;
      const buffer = await image(d.shape, d.color, d.tint);
      const m = await media.upload({ buffer, size: buffer.length, originalname: 'demo.jpg', mimetype: 'image/jpeg' } as Express.Multer.File, admin.id);
      const p = await products.create({
        translations: (['fr', 'en', 'es'] as const).map((locale, k) => ({ locale, name: d.names[k], shortDescription: d.short[k], description: `<p>${d.short[k]}.</p>` })),
        variants: (d.options ?? ['']).map((o, k) => ({ sku: `DEMO-${String(i + 1).padStart(3, '0')}${o ? `-${k + 1}` : ''}`, priceCents: d.price + k * 700, compareAtCents: d.compare ? d.compare + k * 700 : undefined, costCents: Math.round(d.price * 0.45), stock: d.stock, weightGrams: 350, options: (o ? { size: o } : {}) as Record<string, string> })),
        categoryIds: category ? [category.categoryId] : [], mediaIds: [m.id], attributeSetId: set?.id, attributes: d.attributes, isFeatured: d.featured, ...d.flags,
      });
      await db.product.update({ where: { id: p.id }, data: { isDemo: true } });
      await products.setStatus(p.id, { status: 'PUBLISHED' });
      for (const key of d.collections ?? []) {
        const c = await db.collection.findUnique({ where: { key } });
        if (c) await db.collectionProduct.create({ data: { collectionId: c.id, productId: p.id } });
      }
      if (d.set === 'cosmetic' && i === 1) await inventory.receive({ variantId: p.variants[0].id, code: 'LOT-DEMO', quantity: 6, expiresAt: new Date(Date.now() + 60 * 86_400_000).toISOString() }, admin.id);
    }
    console.log(`${DEMO.length} produits de demonstration publies.`);
  } finally {
    await app.close();
  }
}
if (require.main === module) void main().catch((e) => { console.error(e); process.exit(1); });
