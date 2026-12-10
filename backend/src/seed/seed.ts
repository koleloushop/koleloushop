import '../config/load-env';
import { INestApplicationContext } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { slugify } from '../common/i18n';
import { json } from '../common/json';
import { MESSAGE_TEMPLATES } from '../emails/defaults';
import { isUntouchedDefault, templateHash, TemplateText } from '../emails/legacy';
import { hashPassword } from '../modules/auth/auth.service';
import { PERMISSION_LIST, ROLE_DEFAULTS } from '../modules/auth/permissions';
import { FEATURE_DEFAULTS, LEGACY_STORE, SETTING_DEFAULTS } from '../modules/core/settings.defaults';
import { StorageService } from '../modules/core/storage.service';
import { PrismaService } from '../prisma/prisma.service';
import { COLLECTIONS, DEPARTMENTS } from './departments';
import { FAQ, HOME_BLOCKS, PAGES } from './pages';
import { ATTRIBUTE_SETS, CARRIERS, FRAMES, TAXES, THEME, ZONES } from './reference';
import { UI_STRINGS } from './strings';

const LOCALES = ['fr', 'en', 'es'] as const;
const split = (v: string) => { const [fr, en, es] = v.split('|'); return { fr, en, es }; };

/**
 * Donnees de depart. Relancable sans risque : ce que la boutique a deja modifie n'est jamais ecrase.
 */
export async function seed(app: INestApplicationContext, log: (m: string) => void = console.log) {
  const db = app.get(PrismaService);
  const storage = app.get(StorageService);

  await db.store.upsert({ where: { id: 'default' }, create: { id: 'default', name: 'KoLelouShop' }, update: {} });

  for (const [key, group, description] of PERMISSION_LIST) await db.permission.upsert({ where: { key }, create: { key, group, description }, update: { group, description } });
  for (const r of ROLE_DEFAULTS) {
    if (await db.role.findUnique({ where: { key: r.key } })) continue;
    await db.role.create({ data: { key: r.key, name: r.name, description: r.description, isSystem: true, permissions: { create: r.permissions.map((permissionKey) => ({ permissionKey })) } } });
  }

  const email = (process.env.ADMIN_EMAIL || 'admin@kolelou.shop').toLowerCase();
  if (!(await db.user.findUnique({ where: { email } }))) {
    const password = process.env.ADMIN_PASSWORD || `Kl-${randomBytes(9).toString('base64url')}7!`;
    const owner = await db.role.findUniqueOrThrow({ where: { key: 'owner' } });
    await db.user.create({ data: { email, passwordHash: await hashPassword(password), firstName: 'Admin', lastName: 'KoLelouShop', isStaff: true, emailVerifiedAt: new Date(), locale: 'fr', roles: { create: { roleId: owner.id } } } });
    log(`Compte administrateur : ${email}${process.env.ADMIN_PASSWORD ? ' (mot de passe : ADMIN_PASSWORD)' : `\nMot de passe provisoire, a changer des la premiere connexion : ${password}`}`);
  }

  // Le francais est la langue par defaut (saisie des textes) ; modifiable dans Admin > Langues.
  const languages = [{ code: 'fr', name: 'Français', isDefault: true, position: 0 }, { code: 'en', name: 'English', isDefault: false, position: 1 }, { code: 'es', name: 'Español', isDefault: false, position: 2 }];
  for (const l of languages) await db.language.upsert({ where: { code: l.code }, create: l, update: {} });

  // logo de la boutique
  const brand = join(process.cwd(), 'assets', 'brand');
  const publish = async (file: string) => (existsSync(join(brand, file)) ? storage.put(`public/brand/${file}`, readFileSync(join(brand, file)), 'image/png') : '');
  const logos = { logoUrl: await publish('logo-horizontal.png'), logoDarkUrl: await publish('logo-horizontal-dark.png'), iconUrl: await publish('icon-512.png') };
  for (const f of ['logo.png', 'icon-192.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'favicon-32.png', 'share-1200x630.png']) await publish(f);

  for (const [key, def] of Object.entries(SETTING_DEFAULTS)) {
    const value = key === 'store' ? { ...def.value, ...logos } : def.value;
    await db.setting.upsert({ where: { key }, create: { key, value: json(value), isPublic: def.isPublic }, update: {} });
  }
  // Coordonnees de la boutique : remplace uniquement les anciennes valeurs par defaut (pas celles saisies par l'equipe).
  {
    const row = await db.setting.findUnique({ where: { key: 'store' } });
    const cur = (row?.value ?? {}) as Record<string, unknown>;
    const fresh = SETTING_DEFAULTS.store.value;
    const next = { ...cur };
    for (const k of ['email', 'phone', 'postalAddress'] as const) if (cur[k] === undefined || cur[k] === (LEGACY_STORE as Record<string, string>)[k]) next[k] = fresh[k];
    if (row && JSON.stringify(next) !== JSON.stringify(cur)) { await db.setting.update({ where: { key: 'store' }, data: { value: json(next) } }); log('Coordonnees de la boutique mises a jour (e-mail, telephone, adresse).'); }
    const ret = await db.setting.findUnique({ where: { key: 'returns' } });
    const rv = (ret?.value ?? {}) as Record<string, unknown>;
    if (ret && !rv.address) await db.setting.update({ where: { key: 'returns' }, data: { value: json({ ...rv, address: SETTING_DEFAULTS.returns.value.address }) } });
  }
  for (const f of FEATURE_DEFAULTS) await db.featureFlag.upsert({ where: { key: f.key }, create: f, update: { label: f.label, version: f.version } });
  // l'ancienne police par défaut (Inter) est remplacée par Plus Jakarta Sans sur les thèmes existants
  for (const th of await db.theme.findMany()) {
    const tk = (th.tokens ?? {}) as Record<string, unknown>;
    if (tk.font === 'Inter') await db.theme.update({ where: { id: th.id }, data: { tokens: json({ ...tk, font: 'Plus Jakarta Sans' }) } });
  }
  if (!(await db.theme.count())) await db.theme.create({ data: { name: 'Bordeaux', tokens: json(THEME), isPublished: true, publishedAt: new Date() } });

  // Modeles d'e-mails : creation au premier demarrage, puis mise a niveau des textes
  // encore identiques aux anciens textes par defaut (les modeles personnalises restent intacts).
  let upgraded = 0;
  for (const t of MESSAGE_TEMPLATES) {
    const { content, ...rest } = t;
    const existing = await db.messageTemplate.findUnique({ where: { event: t.event }, select: { content: true } });
    if (!existing) {
      await db.messageTemplate.create({ data: { ...rest, content: json(content) } });
      continue;
    }
    const current = (existing.content ?? {}) as Record<string, Record<string, unknown>>;
    const next: Record<string, unknown> = { ...current };
    let changed = false;
    for (const [locale, fresh] of Object.entries(content) as [string, Record<string, unknown>][]) {
      const old = current[locale] as (TemplateText & { pushTitle?: string; pushBody?: string }) | undefined;
      if (isUntouchedDefault(old) && templateHash(old) !== templateHash(fresh as TemplateText)) {
        next[locale] = { ...(old ?? {}), subject: fresh.subject, body: fresh.body, button: fresh.button, pushTitle: old?.pushTitle || fresh.pushTitle, pushBody: old?.pushBody || fresh.pushBody };
        changed = true;
        upgraded++;
      }
    }
    await db.messageTemplate.update({ where: { event: t.event }, data: { variables: t.variables, ...(changed ? { content: json(next) } : {}) } });
  }
  if (upgraded) log(`E-mails : ${upgraded} texte(s) par defaut mis a niveau.`);

  const known = new Set((await db.uiString.findMany({ select: { key: true, locale: true } })).map((x) => `${x.key}:${x.locale}`));
  const strings = UI_STRINGS.flatMap(([key, fr, en, es]) => Object.entries({ fr, en, es }).map(([locale, value]) => ({ key, locale, value }))).filter((s) => !known.has(`${s.key}:${s.locale}`));
  if (strings.length) await db.uiString.createMany({ data: strings });

  for (const [position, c] of CARRIERS.entries()) await db.carrier.upsert({ where: { code: c.code }, create: { ...c, position, isSystem: true }, update: {} });

  if (!(await db.shippingZone.count())) {
    for (const z of ZONES) {
      await db.shippingZone.create({ data: { name: z.name, states: z.states, position: z.position, rates: { create: z.rates.map((r, position) => ({ ...r, name: json(r.name), position })) } } });
    }
  }
  for (const t of TAXES) await db.taxRate.upsert({ where: { country_state: { country: 'US', state: t.state } }, create: { ...t, isActive: false }, update: {} });

  for (const s of ATTRIBUTE_SETS) {
    if (await db.attributeSet.findUnique({ where: { key: s.key } })) continue;
    await db.attributeSet.create({ data: { key: s.key, name: json(s.name), attributes: { create: s.fields.map((f, position) => ({ ...f, label: json(f.label), options: json(f.options ?? []), position })) } } });
  }
  for (const [position, f] of FRAMES.entries()) await db.frame.upsert({ where: { key: f.key }, create: { ...f, name: json(f.name), config: json(f.config), position, isSystem: true }, update: {} });

  if (!(await db.category.count())) {
    const create = async (name: string, position: number, parentId: string | null, extra: { icon?: string; color?: string } = {}) => {
      const names = split(name);
      return db.category.create({ data: { parentId, position, ...extra, translations: { create: LOCALES.map((locale) => ({ locale, name: names[locale], slug: slugify(names[locale]) })) } } });
    };
    for (const [i, d] of DEPARTMENTS.entries()) {
      const parent = await create(d.name, i, null, { icon: d.icon, color: d.color });
      for (const [j, child] of d.children.entries()) await create(child, j, parent.id, { color: d.color });
    }
  }

  for (const [position, c] of COLLECTIONS.entries()) {
    if (await db.collection.findUnique({ where: { key: c.key } })) continue;
    const names = split(c.name);
    await db.collection.create({ data: { key: c.key, type: c.type, rules: json(c.rules), color: c.color, showOnHome: c.showOnHome, position, translations: { create: LOCALES.map((locale) => ({ locale, name: names[locale], slug: slugify(names[locale]) })) } } });
  }

  if (!(await db.page.findUnique({ where: { key: 'home' } }))) {
    await db.page.create({
      data: {
        key: 'home', type: 'home', status: 'published',
        translations: { create: [{ locale: 'fr', title: 'Accueil', slug: 'accueil' }, { locale: 'en', title: 'Home', slug: 'home' }, { locale: 'es', title: 'Inicio', slug: 'inicio' }] },
        blocks: { create: HOME_BLOCKS.map((b, position) => ({ type: b.type, position, config: json(b.config), content: json(b.content) })) },
      },
    });
  }
  for (const p of PAGES) {
    if (await db.page.findUnique({ where: { key: p.key } })) continue;
    await db.page.create({ data: { key: p.key, type: p.type, status: p.status, translations: { create: LOCALES.map((locale) => ({ locale, title: p.content[locale][0], slug: slugify(p.content[locale][0]), body: p.content[locale][1] })) } } });
  }
  if (!(await db.faqEntry.count())) {
    for (const [position, f] of FAQ.entries()) await db.faqEntry.create({ data: { topic: f.topic, position, content: json(Object.fromEntries(LOCALES.map((l) => [l, { question: f[l][0], answer: f[l][1] }]))) } });
  }

  if (!(await db.menu.count())) {
    const roots = await db.category.findMany({ where: { parentId: null }, include: { translations: true }, orderBy: { position: 'asc' } });
    await db.menu.create({ data: { key: 'main', items: json(roots.map((c) => ({ type: 'category', target: c.id, label: Object.fromEntries(c.translations.map((t) => [t.locale, t.name])) }))) } });
    const footer = PAGES.map((p) => ({ type: 'page', target: p.key, label: { fr: p.content.fr[0], en: p.content.en[0], es: p.content.es[0] } }));
    footer.push({ type: 'url', target: '/faq', label: { fr: 'Questions fréquentes', en: 'FAQ', es: 'Preguntas frecuentes' } }, { type: 'url', target: '/contact', label: { fr: 'Nous contacter', en: 'Contact us', es: 'Contáctenos' } });
    await db.menu.create({ data: { key: 'footer', items: json(footer) } });
  }
  log('Donnees de depart en place.');
}

export async function context() {
  process.env.QUEUE_DRIVER = 'inline';
  process.env.RUN_JOBS_IN_API = 'false';
  const { AppModule } = await import('../app.module');
  return NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
}

async function main() {
  const app = await context();
  try { await seed(app); } finally { await app.close(); }
}
if (require.main === module) void main().catch((e) => { console.error(e); process.exit(1); });
