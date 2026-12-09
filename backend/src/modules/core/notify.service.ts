import { localized } from '../../common/i18n';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { layout, fill, Brand } from '../../emails/layout';
import { env } from '../../config/env';
import { asObject } from '../../common/json';
import { PrismaService } from '../../prisma/prisma.service';
import { Mail, MailService } from './mail.service';
import { PushPayload, PushService } from './push.service';
import { QueueService } from './queue.service';
import { RealtimeGateway } from './realtime.gateway';
import { SettingsService } from './settings.service';

export interface NotifyInput {
  userId?: string | null;
  email?: string | null;
  locale?: string | null;
  vars?: Record<string, unknown>;
  /** Chemin sur le site, ex. /account/orders/123 */
  path?: string;
  url?: string;
  attachments?: Mail['attachments'];
  /** Limite les canaux utilises (campagnes). */
  channels?: ('email' | 'push')[];
}

const STAFF_PERMISSION: Record<string, string> = {
  'admin.new_order': 'orders.read', 'admin.low_stock': 'inventory.read', 'admin.dispute': 'orders.refund',
  'admin.new_message': 'messages.manage', 'admin.new_return': 'orders.read', 'admin.unshipped': 'orders.ship',
  'admin.daily_summary': 'reports.read', 'admin.compliance_due': 'catalog.write',
};

/** Point d'entree unique des messages : e-mail, push, centre de notifications et temps reel. */
@Injectable()
export class NotifyService implements OnModuleInit {
  private readonly logger = new Logger('Notify');

  constructor(
    private readonly db: PrismaService,
    private readonly queue: QueueService,
    private readonly mail: MailService,
    private readonly push: PushService,
    private readonly realtime: RealtimeGateway,
    private readonly settings: SettingsService,
  ) {}

  onModuleInit() {
    this.queue.register('email.send', (d: { logId: string; mail: Mail }) => this.deliver(d.logId, d.mail));
    this.queue.register('push.send', (d: { userId: string; payload: PushPayload }) => this.push.sendToUser(d.userId, d.payload));
  }

  private async deliver(logId: string, mail: Mail) {
    try {
      const ref = await this.mail.send(mail);
      await this.db.emailLog.update({ where: { id: logId }, data: { status: 'sent', sentAt: new Date(), providerRef: ref, error: null, attempts: { increment: 1 } } });
    } catch (e) {
      await this.db.emailLog.update({ where: { id: logId }, data: { status: 'failed', error: (e as Error).message.slice(0, 500), attempts: { increment: 1 } } });
      throw e;
    }
  }

  async brand(locale?: string): Promise<Brand> {
    const store = await this.settings.get('store');
    const tokens = asObject(asObject((await this.settings.theme())?.tokens).light);
    const web = env().WEB_URL.replace(/\/$/, '');
    const l = locale || (await this.settings.defaultLocale());
    return {
      name: store.name, logoUrl: await this.emailLogo(store.logoDarkUrl), postalAddress: store.postalAddress,
      primary: tokens.primary ?? '#531B24', tint: tokens.tint ?? '#F8ECEE', gold: '#C9A45C',
      links: { shop: `${web}/${l}`, account: `${web}/${l}/account`, help: `${web}/${l}/faq` },
    };
  }

  private logoCache?: { key: string; url: string; until: number };

  /**
   * Logo des e-mails, posé sur le bandeau couleur : version claire du logo (« logo foncé » des réglages).
   * Les messageries n'affichent ni SVG ni WebP, ni une adresse privée (localhost, disque Render effacé au
   * redéploiement) : on vérifie que l'image répond vraiment, sinon on prend celle hébergée avec le site web.
   */
  private async emailLogo(custom?: string | null) {
    const fallback = `${env().WEB_URL.replace(/\/$/, '')}/brand/logo-horizontal-dark.png`;
    const key = custom || '';
    if (this.logoCache && this.logoCache.key === key && this.logoCache.until > Date.now()) return this.logoCache.url;
    let url = fallback;
    if (custom && /^https:\/\//.test(custom) && !/localhost|127\.0\.0\.1|\.svg(\?|$)|\.webp(\?|$)/i.test(custom)) {
      try {
        const res = await fetch(custom, { method: 'HEAD', signal: AbortSignal.timeout(3000) });
        if (res.ok && /^image\/(png|jpe?g|gif)/i.test(res.headers.get('content-type') ?? '')) url = custom;
      } catch { /* injoignable : logo du site */ }
    }
    this.logoCache = { key, url, until: Date.now() + 30 * 60_000 };
    return url;
  }

  async hasConsent(type: string, userId?: string | null, email?: string | null) {
    if (!userId && !email) return false;
    const last = await this.db.consent.findFirst({
      where: { type, ...(userId ? { userId } : { email: email!.toLowerCase() }) },
      orderBy: { createdAt: 'desc' },
    });
    return last?.granted === true;
  }

  async render(event: string, locale: string, vars: Record<string, unknown>, url?: string, unsubscribeUrl?: string) {
    const template = await this.db.messageTemplate.findUnique({ where: { event } });
    if (!template) return null;
    const content = asObject(template.content);
    const c = asObject(localized(content, locale));
    const brand = await this.brand(locale);
    const all = { ...vars, store: brand.name };
    const subject = fill(String(c.subject ?? ''), all);
    const email = layout({ brand, locale, subject, body: String(c.body ?? ''), vars: all, button: c.button, url, unsubscribeUrl, audience: template.audience });
    return {
      template, subject, ...email,
      pushTitle: fill(String(c.pushTitle ?? c.subject ?? ''), all),
      pushBody: fill(String(c.pushBody ?? c.body ?? ''), all).slice(0, 180),
    };
  }

  async send(event: string, input: NotifyInput) {
    try {
      const user = input.userId ? await this.db.user.findUnique({ where: { id: input.userId } }) : null;
      if (user?.status === 'DELETED') return;
      const email = (input.email ?? user?.email)?.toLowerCase();
      const locale = input.locale ?? user?.locale ?? (await this.settings.defaultLocale());
      const url = input.url ?? (input.path ? `${env().WEB_URL}/${locale}${input.path}` : undefined);
      const vars = { name: user?.firstName || '', ...input.vars };

      const base = await this.render(event, locale, vars, url);
      if (!base) return this.logger.warn(`Modele absent : ${event}`);
      const t = base.template;
      const pref = user ? await this.db.notificationPreference.findUnique({ where: { userId_event: { userId: user.id, event } } }) : null;

      let wantsEmail = t.emailEnabled && !!email && (t.isEssential || pref?.email !== false);
      let wantsPush = t.pushEnabled && !!user && (await this.settings.enabled('push')) && pref?.push !== false;
      if (input.channels) {
        wantsEmail &&= input.channels.includes('email');
        wantsPush &&= input.channels.includes('push');
      }
      let unsubscribeUrl: string | undefined;
      if (t.isMarketing) {
        wantsEmail &&= await this.hasConsent('marketing_email', user?.id, email);
        wantsPush &&= await this.hasConsent('marketing_push', user?.id);
        if (wantsEmail && email) {
          const sub = await this.db.newsletterSubscriber.upsert({ where: { email }, create: { email, locale }, update: {} });
          unsubscribeUrl = `${env().API_URL}/v1/unsubscribe?token=${sub.token}`;
        }
      }

      if (user && t.inAppEnabled && !input.channels) {
        const note = await this.db.notification.create({ data: { userId: user.id, event, title: base.pushTitle, body: base.pushBody, url: input.path ?? url } });
        this.realtime.toUser(user.id, 'notification', note);
      }
      if (wantsEmail && email) {
        const out = unsubscribeUrl ? (await this.render(event, locale, vars, url, unsubscribeUrl))! : base;
        const log = await this.db.emailLog.create({ data: { to: email, event, subject: out.subject } });
        await this.queue.add('email.send', {
          logId: log.id,
          mail: {
            to: email, subject: out.subject, html: out.html, text: out.text, attachments: input.attachments,
            headers: unsubscribeUrl ? { 'List-Unsubscribe': `<${unsubscribeUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } : undefined,
          },
        });
      }
      if (wantsPush && user) {
        const icon = (await this.settings.get('store')).iconUrl || undefined;
        await this.queue.add('push.send', { userId: user.id, payload: { title: base.pushTitle, body: base.pushBody, url, icon, tag: event, sound: event === 'admin.new_order' } });
      }
    } catch (e) {
      // un message en echec ne doit jamais annuler une commande ou une inscription
      this.logger.error(`${event} : ${(e as Error).message}`);
    }
  }

  /** Alerte l'equipe autorisee, plus les adresses ajoutees dans les reglages. */
  async staff(event: string, input: Omit<NotifyInput, 'userId' | 'email'>) {
    const permission = STAFF_PERMISSION[event] ?? 'dashboard.read';
    const users = await this.db.user.findMany({
      where: { isStaff: true, status: 'ACTIVE', roles: { some: { role: { permissions: { some: { permissionKey: { in: [permission, '*'] } } } } } } },
    });
    for (const u of users) await this.send(event, { ...input, userId: u.id, locale: u.locale });
    const extra: string[] = (await this.settings.get('notifications')).adminEmails ?? [];
    for (const email of extra) if (!users.some((u) => u.email === email)) await this.send(event, { ...input, email });
    this.realtime.toStaff(event, input.vars ?? {});
  }
}
