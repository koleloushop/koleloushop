import { BadRequestException, Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { readableCode } from '../../common/crypto';
import { formatMoney, localized } from '../../common/i18n';
import { asObject, json } from '../../common/json';
import { PrismaService } from '../../prisma/prisma.service';
import { MailService } from '../core/mail.service';
import { NotifyService } from '../core/notify.service';
import { QueueService } from '../core/queue.service';

@Injectable()
export class MarketingService implements OnModuleInit {
  constructor(private readonly db: PrismaService, private readonly notify: NotifyService, private readonly queue: QueueService, private readonly mail: MailService) {}

  onModuleInit() {
    this.queue.register('campaign.send', (d: { id: string }) => this.deliver(d.id));
  }

  async subscribe(email: string, locale: string, source: string, ip: string) {
    const address = email.trim().toLowerCase();
    const before = await this.db.newsletterSubscriber.findUnique({ where: { email: address } });
    await this.db.newsletterSubscriber.upsert({ where: { email: address }, create: { email: address, locale }, update: { unsubscribedAt: null, locale } });
    const user = await this.db.user.findUnique({ where: { email: address } });
    await this.db.consent.create({ data: { email: address, userId: user?.id, type: 'marketing_email', granted: true, source, ip } });
    // e-mail de bienvenue seulement a la premiere inscription (ou a une reinscription), jamais en double
    if (!before || before.unsubscribedAt) await this.notify.send('newsletter.welcome', { userId: user?.id, email: address, locale, path: '/' });
    return { ok: true };
  }

  async unsubscribe(token: string, ip: string) {
    const sub = await this.db.newsletterSubscriber.findUnique({ where: { token } });
    if (!sub) throw new NotFoundException('Lien invalide');
    await this.db.newsletterSubscriber.update({ where: { id: sub.id }, data: { unsubscribedAt: new Date() } });
    const user = await this.db.user.findUnique({ where: { email: sub.email } });
    await this.db.consent.create({ data: { email: sub.email, userId: user?.id, type: 'marketing_email', granted: false, source: 'unsubscribe_link', ip } });
    return sub.locale;
  }

  async issueGiftCard(d: { amountCents: number; recipient?: string; expiresAt?: string; locale?: string; code?: string }) {
    const code = d.code?.toUpperCase().replace(/[\s-]/g, '') || readableCode(16);
    const card = await this.db.giftCard.create({ data: { code, initialCents: d.amountCents, balanceCents: d.amountCents, recipient: d.recipient?.toLowerCase(), expiresAt: d.expiresAt ? new Date(d.expiresAt) : null } });
    if (card.recipient) await this.notify.send('giftcard.issued', { email: card.recipient, locale: d.locale, path: '/', vars: { code, amount: formatMoney(d.amountCents, d.locale) } });
    return card;
  }

  async send(id: string, scheduledAt?: string) {
    const campaign = await this.db.campaign.findUnique({ where: { id } });
    if (!campaign) throw new NotFoundException();
    if (campaign.status === 'sent' || campaign.status === 'sending') throw new BadRequestException('Campagne deja envoyee');
    if (!Object.values(asObject(campaign.content)).some((c) => asObject(c).title)) throw new BadRequestException('Le titre et le message de la campagne sont requis');
    if (scheduledAt && new Date(scheduledAt) > new Date()) return this.db.campaign.update({ where: { id }, data: { status: 'scheduled', scheduledAt: new Date(scheduledAt) } });
    const claimed = await this.db.campaign.updateMany({ where: { id, status: { in: ['draft', 'scheduled'] } }, data: { status: 'sending' } });
    if (claimed.count) await this.queue.add('campaign.send', { id }, { attempts: 1 });
    return this.db.campaign.findUnique({ where: { id } });
  }

  /** Destinataires : uniquement les personnes ayant donne leur accord. */
  async audience(groupId: string | null) {
    const users = await this.db.user.findMany({
      where: { status: 'ACTIVE', isStaff: false, groups: groupId ? { some: { groupId } } : undefined },
      select: { id: true, email: true, locale: true },
    });
    const subscribers = groupId ? [] : await this.db.newsletterSubscriber.findMany({ where: { unsubscribedAt: null, email: { notIn: users.map((u) => u.email) } } });
    return [...users.map((u) => ({ userId: u.id, email: u.email, locale: u.locale })), ...subscribers.map((s) => ({ userId: null, email: s.email, locale: s.locale }))];
  }

  private async deliver(id: string) {
    const c = await this.db.campaign.findUnique({ where: { id } });
    if (!c || c.status !== 'sending') return;
    let count = 0;
    for (const person of await this.audience(c.groupId)) {
      const byEmail = c.channels.includes('email') && (await this.notify.hasConsent('marketing_email', person.userId, person.email));
      const byPush = c.channels.includes('push') && !!person.userId && (await this.notify.hasConsent('marketing_push', person.userId));
      if (!byEmail && !byPush) continue;
      const text = asObject(localized(c.content, person.locale));
      await this.notify.send('campaign.promo', { userId: person.userId, email: person.email, locale: person.locale, url: c.url ?? undefined, path: '/', channels: c.channels as ('email' | 'push')[], vars: { title: text.title, message: text.message, button: text.button } });
      count++;
    }
    await this.db.campaign.update({ where: { id }, data: { status: 'sent', sentAt: new Date(), recipients: count } });
  }

  sample(variables: string[]) {
    const values: Record<string, string> = { name: 'Maria', code: '482913', number: 'KLS4829173', total: '$54.90', shipBy: 'Dec 9, 2026', carrier: 'USPS', tracking: '9400111899223857412345', newDate: 'Dec 15, 2026', amount: '$20.00', status: 'approved', note: '', subject: 'Question', message: 'Hello!', items: 'Shea butter', product: 'Shea butter', price: '$12.00', title: 'Holiday sale', button: 'Shop now', stock: '2', customer: 'Maria Lopez', from: 'Maria', reason: 'damaged', count: '3', numbers: 'KL-1001, KL-1002', date: 'Dec 6, 2026', orders: '5', sales: '$312.00', toShip: '2', products: 'Hair dryer', device: 'Chrome' };
    return Object.fromEntries(variables.map((v) => [v, values[v] ?? v]));
  }

  async preview(event: string, locale: string) {
    const t = await this.db.messageTemplate.findUnique({ where: { event } });
    if (!t) throw new NotFoundException();
    const out = await this.notify.render(event, locale, this.sample(t.variables), 'https://example.com', t.isMarketing ? 'https://example.com/unsubscribe' : undefined);
    return { subject: out!.subject, html: out!.html, text: out!.text, pushTitle: out!.pushTitle, pushBody: out!.pushBody };
  }

  async test(event: string, locale: string, to: string) {
    const p = await this.preview(event, locale);
    await this.mail.send({ to, subject: `[test] ${p.subject}`, html: p.html, text: p.text });
    return { sentTo: to };
  }

  async saveTemplate(event: string, d: { content?: Record<string, Record<string, string>>; emailEnabled?: boolean; pushEnabled?: boolean; inAppEnabled?: boolean }) {
    const t = await this.db.messageTemplate.findUnique({ where: { event } });
    if (!t) throw new NotFoundException();
    if (t.isEssential && d.emailEnabled === false) throw new BadRequestException('Ce message est indispensable au fonctionnement');
    const content = d.content ? { ...asObject(t.content), ...d.content } : undefined;
    return this.db.messageTemplate.update({ where: { event }, data: { content: content ? json(content) : undefined, emailEnabled: d.emailEnabled, pushEnabled: d.pushEnabled, inAppEnabled: d.inAppEnabled } });
  }
}
