/**
 * Parcours complet sur une vraie base PostgreSQL (celle de DATABASE_URL, apres db:deploy + db:seed).
 * N'utilisez jamais la base de production.
 */
process.env.NODE_ENV = 'test';
process.env.QUEUE_DRIVER = 'inline';
process.env.FAKE_PAYMENTS = 'true';
process.env.MAIL_DRIVER = 'console';
import '../src/config/load-env';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import sharp from 'sharp';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { setupApp } from '../src/app.setup';
import { JobsService, JOB_NAMES } from '../src/jobs/jobs.service';
import { Mail, MailService } from '../src/modules/core/mail.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { seed } from '../src/seed/seed';

describe('KoLelouShop : de l\'inscription au colis livre', () => {
  let app: NestExpressApplication;
  let db: PrismaService;
  const mails: Mail[] = [];
  const run = Date.now().toString(36);
  const email = `marie.${run}@example.com`;
  const state: Record<string, any> = {};

  const http = () => request(app.getHttpServer());
  const as = (token: string) => ({ Authorization: `Bearer ${token}` });
  const address = { firstName: 'Marie', lastName: 'Diallo', line1: '1200 Main Street', city: 'Houston', state: 'TX', zip: '77002', phone: '(713) 555-0142' };

  async function register(who: string) {
    await http().post('/v1/auth/register').send({ email: who, password: 'Tres-Solide-2026!', firstName: 'Marie', lastName: 'Diallo', locale: 'fr' }).expect(201);
    const code = [...mails].reverse().find((m) => m.to === who)!.text!.match(/\b\d{6}\b/)![0];
    const res = await http().post('/v1/auth/verify-email').send({ email: who, code }).expect(200);
    return res.body.accessToken as string;
  }

  beforeAll(async () => {
    const mod = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(MailService).useValue({ send: async (m: Mail) => { mails.push(m); return 'test'; } })
      .compile();
    app = mod.createNestApplication<NestExpressApplication>({ rawBody: true, logger: ['error'] });
    setupApp(app);
    await app.init();
    db = app.get(PrismaService);
    await seed(app, () => undefined);
  });

  afterAll(async () => { await app?.close(); });

  it('sert la boutique en trois langues sans rien coder en dur', async () => {
    const es = await http().get('/v1/bootstrap?lang=es').expect(200);
    expect(es.body.categories.length).toBeGreaterThanOrEqual(8);
    expect(es.body.strings['cart.title']).toBe('Mi carrito');
    expect(es.body.theme.light.primary).toBe('#531B24');
    expect(es.body.settings.store.logoUrl).toContain('logo-horizontal');
    expect(es.body.settings.tax).toBeUndefined();
    const home = await http().get('/v1/home?lang=fr').expect(200);
    expect(home.body.blocks.length).toBeGreaterThan(3);
    await http().get('/v1/health').expect(200);
    await http().get('/v1/seo/sitemap.xml').expect(200);
    await http().get('/v1/faq?lang=en').expect(200);
  });

  it('prepare un produit publie', async () => {
    const login = await http().post('/v1/auth/login').send({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD }).expect(200);
    state.admin = login.body.accessToken;
    const created = await http().post('/v1/admin/products').set(as(state.admin)).send({
      translations: [{ locale: 'en', name: `Shea Butter ${run}`, description: '<p>Pure</p><script>alert(1)</script>' }, { locale: 'fr', name: `Beurre de karité ${run}` }],
      variants: [{ priceCents: 1500, stock: 5, weightGrams: 300, sku: `T-${run}` }],
    }).expect(201);
    expect(JSON.stringify(created.body)).not.toContain('<script');
    state.productId = created.body.id;
    state.variantId = created.body.variants[0].id;
    await http().put(`/v1/admin/products/${state.productId}/status`).set(as(state.admin)).send({ status: 'PUBLISHED' }).expect((r) => expect(r.status).toBeLessThan(300));
    const found = await http().get(`/v1/products?q=${encodeURIComponent(`karite ${run}`)}&lang=fr`).expect(200);
    expect(JSON.stringify(found.body)).toContain(state.productId);
  });

  it('traite une photo avec cadre bordeaux', async () => {
    const photo = await sharp({ create: { width: 900, height: 900, channels: 3, background: '#d9c4a0' } }).jpeg().toBuffer();
    const up = await http().post('/v1/admin/media').set(as(state.admin)).attach('file', photo, 'photo.jpg');
    expect(up.status).toBe(201);
    const media = Array.isArray(up.body) ? up.body[0] : up.body;
    await http().post('/v1/admin/media/process').set(as(state.admin)).send({ mediaIds: [media.id], recipe: { aspect: '1:1', frameId: (await db.frame.findUniqueOrThrow({ where: { key: 'burgundy-line' } })).id } }).expect((r) => expect(r.status).toBeLessThan(300));
    const done = await db.media.findUniqueOrThrow({ where: { id: media.id }, include: { variants: true } });
    expect(done.error).toBeNull();
    expect(done.status).toBe('READY');
    expect(done.variants.length).toBeGreaterThan(1);
  });

  it('inscrit une cliente avec un code recu par e-mail', async () => {
    state.client = await register(email);
    state.other = await register(`autre.${run}@example.com`);
    await http().get('/v1/me').set(as(state.client)).expect(200);
    await http().get('/v1/admin/orders').set(as(state.client)).expect(403);
    await http().get('/v1/admin/orders').expect(401);
  });

  it('controle l\'adresse americaine complete', async () => {
    await http().post('/v1/me/addresses').set(as(state.client)).send({ ...address, zip: '10001' }).expect(400);
    await http().post('/v1/me/addresses').set(as(state.client)).send(address).expect(201);
  });

  it('remplit le panier et paie une seule fois', async () => {
    await http().post('/v1/cart/items').set(as(state.client)).send({ variantId: state.variantId, quantity: 99 }).expect(400);
    const cart = await http().post('/v1/cart/items?lang=fr').set(as(state.client)).send({ variantId: state.variantId, quantity: 2 }).expect(201);
    expect(cart.body.subtotalCents).toBe(3000);
    const quote = await http().post('/v1/checkout/quote').set(as(state.client)).send({ address }).expect(200);
    expect(JSON.stringify(quote.body)).toContain('priceCents');
    const send = () => http().post('/v1/checkout/sessions').set(as(state.client)).set('idempotency-key', `key-${run}-0001`).send({ address, provider: 'fake' });
    const first = await send();
    expect(first.status).toBe(201);
    const second = await send();
    expect(second.body.orderId).toBe(first.body.orderId);
    state.order = first.body;
    expect((await db.variant.findUniqueOrThrow({ where: { id: state.variantId } })).reserved).toBe(2);
    await http().post(`/v1/checkout/fake/${state.order.orderId}`).send({ accessToken: state.order.accessToken, outcome: 'success' }).expect(200);
    await http().post(`/v1/checkout/fake/${state.order.orderId}`).send({ accessToken: state.order.accessToken, outcome: 'success' });
    const v = await db.variant.findUniqueOrThrow({ where: { id: state.variantId } });
    expect([v.stock, v.reserved]).toEqual([3, 0]);
    expect(mails.some((m) => m.to === email && m.attachments?.length)).toBe(true);
    const after = await http().get('/v1/cart').set(as(state.client)).expect(200);
    expect(after.body.count).toBe(0);
  });

  it('expedie avec un numero de suivi visible par la seule cliente', async () => {
    const list = await http().get('/v1/admin/orders?toShip=true&limit=100').set(as(state.admin)).expect(200);
    expect(JSON.stringify(list.body)).toContain(state.order.number);
    await http().post(`/v1/admin/orders/${state.order.orderId}/shipments`).set(as(state.admin)).send({ trackingNumber: '9400 1118 9922 3857 4123 45' }).expect(201);
    const mine = await http().get(`/v1/me/orders/${state.order.orderId}`).set(as(state.client)).expect(200);
    expect(mine.body.status).toBe('SHIPPED');
    expect(JSON.stringify(mine.body)).toContain('tools.usps.com');
    expect(JSON.stringify(mine.body)).not.toContain('costCents');
    await http().get(`/v1/me/orders/${state.order.orderId}`).set(as(state.other)).expect(404);
    const pdf = await http().get(`/v1/me/orders/${state.order.orderId}/invoice`).set(as(state.client)).buffer(true).expect(200);
    expect(pdf.headers['content-type']).toContain('pdf');
    expect(mails.some((m) => m.to === email && m.html.includes('9400111899223857412345'))).toBe(true);
  });

  it('rembourse sans depasser le montant paye', async () => {
    await http().post(`/v1/admin/orders/${state.order.orderId}/refunds`).set(as(state.admin)).send({ amountCents: 9_999_999 }).expect(400);
    await http().post(`/v1/admin/orders/${state.order.orderId}/refunds`).set(as(state.admin)).send({ amountCents: 500, reason: 'geste commercial' }).expect((r) => expect(r.status).toBeLessThan(300));
  });

  it('donne a la vendeuse son tableau de bord et ses rapports', async () => {
    const d = await http().get('/v1/admin/dashboard').set(as(state.admin)).expect(200);
    expect(d.body.today.orders).toBeGreaterThanOrEqual(1);
    for (const group of ['day', 'product', 'category', 'state']) await http().get(`/v1/admin/reports/sales?group=${group}`).set(as(state.admin)).expect(200);
    await http().get('/v1/admin/reports/taxes').set(as(state.admin)).expect(200);
    const csv = await http().get('/v1/admin/reports/accounting.csv').set(as(state.admin)).expect(200);
    expect(csv.text).toContain(state.order.number);
    await http().get('/v1/admin/customers').set(as(state.admin)).expect(200);
    await http().get(`/v1/admin/search?q=${state.order.number}`).set(as(state.admin)).expect(200);
    await http().get('/v1/admin/setup').set(as(state.admin)).expect(200);
    await http().patch('/v1/admin/settings/shipping').set(as(state.admin)).send({ handlingDays: 'deux' }).expect(400);
    await http().get('/v1/admin/inventory').set(as(state.admin)).expect(200);
    await http().get('/v1/admin/translations/status').set(as(state.admin)).expect(200);
  });

  it('recoit un message et une inscription a la newsletter', async () => {
    await http().post('/v1/contact').send({ name: 'Paul', email: `paul.${run}@example.com`, subject: 'Question', message: 'Livrez-vous a Hawai ?' }).expect((r) => expect(r.status).toBeLessThan(300));
    await http().post('/v1/newsletter').send({ email: `news.${run}@example.com` }).expect((r) => expect(r.status).toBeLessThan(300));
    await http().get('/v1/admin/messages').set(as(state.admin)).expect(200);
  });

  it('execute toutes les taches automatiques', async () => {
    const jobs = app.get(JobsService);
    for (const name of JOB_NAMES) await expect(jobs.run(name)).resolves.toHaveProperty('job', name);
  });
});
