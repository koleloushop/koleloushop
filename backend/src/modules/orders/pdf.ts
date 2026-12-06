import { existsSync } from 'fs';
import { join } from 'path';
import PDFDocument from 'pdfkit';
import { formatDate, formatMoney } from '../../common/i18n';
import { asObject } from '../../common/json';

const L: Record<string, Record<string, string>> = {
  en: { invoice: 'Invoice', order: 'Order', date: 'Date', ship: 'Ship to', bill: 'Bill to', item: 'Item', qty: 'Qty', price: 'Price', total: 'Total', subtotal: 'Subtotal', discount: 'Discount', shipping: 'Shipping', tax: 'Sales tax', gift: 'Gift card', paid: 'Amount paid', slip: 'Packing slip', gifted: 'Free gift' },
  es: { invoice: 'Factura', order: 'Pedido', date: 'Fecha', ship: 'Enviar a', bill: 'Facturar a', item: 'Artículo', qty: 'Cant.', price: 'Precio', total: 'Total', subtotal: 'Subtotal', discount: 'Descuento', shipping: 'Envío', tax: 'Impuesto', gift: 'Tarjeta regalo', paid: 'Total pagado', slip: 'Albarán', gifted: 'Regalo' },
  fr: { invoice: 'Facture', order: 'Commande', date: 'Date', ship: 'Livrer à', bill: 'Facturer à', item: 'Article', qty: 'Qté', price: 'Prix', total: 'Total', subtotal: 'Sous-total', discount: 'Remise', shipping: 'Livraison', tax: 'Taxe', gift: 'Carte cadeau', paid: 'Montant payé', slip: 'Bordereau de préparation', gifted: 'Cadeau offert' },
};
const BORDEAUX = '#531B24';
const GREY = '#5A6270';

export interface PdfOrder {
  number: string;
  locale: string;
  createdAt: Date;
  email: string;
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  taxCents: number;
  giftCardCents: number;
  totalCents: number;
  shippingAddress: unknown;
  billingAddress: unknown;
  shippingMethod: unknown;
  customerNote: string | null;
  items: { sku: string; name: string; options: unknown; quantity: number; unitPriceCents: number; discountCents: number; isGift: boolean; flags: unknown }[];
}
export interface PdfStore {
  name: string;
  legalName: string;
  postalAddress: string;
  email: string;
}

const lines = (a: unknown) => {
  const x = asObject(a);
  return [`${x.firstName ?? ''} ${x.lastName ?? ''}`.trim(), x.company, x.line1, x.line2, `${x.city ?? ''}, ${x.state ?? ''} ${x.zip ?? ''}`, x.country, x.phone].filter(Boolean).join('\n');
};
const optionText = (o: unknown) => Object.values(asObject(o)).join(' / ');

function build(draw: (doc: PDFKit.PDFDocument) => void): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'LETTER', margin: 48 });
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    draw(doc);
    doc.end();
  });
}

function header(doc: PDFKit.PDFDocument, store: PdfStore, title: string, o: PdfOrder, locale: string) {
  const t = L[locale] ?? L.en;
  const logo = join(process.cwd(), 'assets', 'brand', 'logo-horizontal.png');
  if (existsSync(logo)) doc.image(logo, 48, 40, { fit: [170, 52] });
  else doc.fillColor(BORDEAUX).font('Helvetica-Bold').fontSize(20).text(store.name, 48, 52);
  doc.fillColor(BORDEAUX).font('Helvetica-Bold').fontSize(18).text(title, 300, 44, { width: 264, align: 'right' });
  doc.fillColor(GREY).font('Helvetica').fontSize(10).text(`${t.order} ${o.number}\n${t.date} : ${formatDate(o.createdAt, locale)}`, 300, 68, { width: 264, align: 'right' });
  doc.moveTo(48, 104).lineTo(564, 104).lineWidth(2).strokeColor(BORDEAUX).stroke();
  doc.fillColor(GREY).fontSize(8).text(`${store.legalName} — ${store.postalAddress} — ${store.email}`, 48, 112, { width: 516 });
}

const block = (doc: PDFKit.PDFDocument, title: string, text: string, x: number, y: number) => {
  doc.fillColor(BORDEAUX).font('Helvetica-Bold').fontSize(10).text(title, x, y, { width: 240 });
  doc.fillColor('#282C34').font('Helvetica').fontSize(10).text(text, x, y + 15, { width: 240 });
  return doc.y;
};

export function invoicePdf(o: PdfOrder, store: PdfStore) {
  const locale = o.locale;
  const t = L[locale] ?? L.en;
  const money = (c: number) => formatMoney(c, locale);
  return build((doc) => {
    header(doc, store, t.invoice, o, locale);
    const y1 = block(doc, t.bill, `${lines(o.billingAddress)}\n${o.email}`, 48, 140);
    const y2 = block(doc, t.ship, lines(o.shippingAddress), 324, 140);
    let y = Math.max(y1, y2) + 22;
    const row = (cells: string[], bold = false) => {
      doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(10).fillColor(bold ? BORDEAUX : '#282C34');
      const h = Math.max(16, doc.heightOfString(cells[0], { width: 280 }) + 6);
      if (y + h > 700) { doc.addPage(); y = 56; }
      doc.text(cells[0], 48, y, { width: 280 });
      doc.text(cells[1], 336, y, { width: 40, align: 'right' });
      doc.text(cells[2], 390, y, { width: 80, align: 'right' });
      doc.text(cells[3], 480, y, { width: 84, align: 'right' });
      y += h;
      doc.moveTo(48, y - 3).lineTo(564, y - 3).lineWidth(0.5).strokeColor('#E8E9ED').stroke();
    };
    row([t.item, t.qty, t.price, t.total], true);
    for (const i of o.items)
      row([`${i.name}${optionText(i.options) ? ` (${optionText(i.options)})` : ''}${i.isGift ? ` — ${t.gifted}` : ''}\n${i.sku}`, String(i.quantity), money(i.unitPriceCents), money(i.unitPriceCents * i.quantity - i.discountCents)]);
    y += 10;
    const sum = (label: string, value: number, bold = false) => {
      if (y > 720) { doc.addPage(); y = 56; }
      doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(bold ? 12 : 10).fillColor(bold ? BORDEAUX : GREY);
      doc.text(label, 320, y, { width: 150, align: 'right' }).text(money(value), 480, y, { width: 84, align: 'right' });
      y += bold ? 20 : 16;
    };
    sum(t.subtotal, o.subtotalCents);
    if (o.discountCents) sum(t.discount, -o.discountCents);
    sum(t.shipping, o.shippingCents);
    sum(t.tax, o.taxCents);
    if (o.giftCardCents) sum(t.gift, -o.giftCardCents);
    sum(t.paid, o.totalCents, true);
  });
}

/** Bordereaux : une page par commande, avec les matieres a signaler au transporteur. */
export function packingSlips(orders: PdfOrder[], store: PdfStore) {
  const t = L.fr;
  return build((doc) => {
    orders.forEach((o, index) => {
      if (index) doc.addPage();
      header(doc, store, t.slip, o, 'fr');
      const bottom = block(doc, t.ship, lines(o.shippingAddress), 48, 140);
      block(doc, t.shipping, String(asObject(o.shippingMethod).name ?? ''), 324, 140);
      let y = bottom + 20;
      const alerts = new Set<string>();
      for (const i of o.items) {
        const f = asObject(i.flags);
        if (f.flammable) alerts.add('INFLAMMABLE : expédition terrestre uniquement');
        if (f.lithiumBattery) alerts.add('BATTERIE AU LITHIUM : étiquetage obligatoire');
        if (f.fragile) alerts.add('FRAGILE : protéger le colis');
        if (y > 680) { doc.addPage(); y = 56; }
        doc.rect(48, y + 2, 11, 11).lineWidth(1).strokeColor(BORDEAUX).stroke();
        doc.fillColor('#282C34').font('Helvetica-Bold').fontSize(12).text(`${i.quantity} ×`, 68, y);
        doc.font('Helvetica').text(`${i.name}${optionText(i.options) ? ` (${optionText(i.options)})` : ''}`, 104, y, { width: 340 });
        const next = doc.y;
        doc.fillColor(GREY).fontSize(9).text(i.sku, 450, y + 2, { width: 114, align: 'right' });
        y = Math.max(next, y + 18) + 6;
      }
      for (const a of alerts) { doc.fillColor(BORDEAUX).font('Helvetica-Bold').fontSize(11).text(a, 48, y + 8); y = doc.y; }
      if (o.customerNote) block(doc, 'Note du client', o.customerNote, 48, y + 16);
    });
  });
}
