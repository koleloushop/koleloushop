import { Injectable, Logger } from '@nestjs/common';
import * as webpush from 'web-push';
import { env } from '../../config/env';
import { PrismaService } from '../../prisma/prisma.service';

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
  icon?: string;
  tag?: string;
  sound?: boolean;
}

/** Web Push (PWA). Sur iPhone, le site doit etre ajoute a l'ecran d'accueil. */
@Injectable()
export class PushService {
  private readonly logger = new Logger('Push');
  constructor(private readonly db: PrismaService) {}

  get configured() {
    return !!(env().VAPID_PUBLIC_KEY && env().VAPID_PRIVATE_KEY);
  }

  async sendToUser(userId: string, payload: PushPayload) {
    if (!this.configured) return 0;
    const subs = await this.db.pushSubscription.findMany({ where: { userId } });
    let sent = 0;
    for (const s of subs) {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload), {
          TTL: 86_400,
          vapidDetails: { subject: env().VAPID_SUBJECT, publicKey: env().VAPID_PUBLIC_KEY!, privateKey: env().VAPID_PRIVATE_KEY! },
        });
        sent++;
      } catch (e) {
        const status = (e as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) await this.db.pushSubscription.delete({ where: { id: s.id } });
        else this.logger.warn(`Envoi impossible (${status ?? (e as Error).message})`);
      }
    }
    return sent;
  }
}
