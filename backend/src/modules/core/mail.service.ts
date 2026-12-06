import { Injectable, Logger } from '@nestjs/common';
import { createTransport, Transporter } from 'nodemailer';
import { env } from '../../config/env';

export interface Mail {
  to: string;
  subject: string;
  html: string;
  text: string;
  headers?: Record<string, string>;
  attachments?: { filename: string; content: string; contentType: string }[]; // contenu en base64
}

@Injectable()
export class MailService {
  private readonly logger = new Logger('Mail');
  private smtp?: Transporter;
  /** Derniers messages en mode console (developpement et tests). */
  readonly outbox: Mail[] = [];

  async send(mail: Mail): Promise<string> {
    const e = env();
    if (e.MAIL_DRIVER === 'console') {
      this.outbox.push(mail);
      if (this.outbox.length > 100) this.outbox.shift();
      this.logger.log(`[console] a ${mail.to} : ${mail.subject}`);
      if (e.NODE_ENV === 'development') this.logger.debug(mail.text);
      return 'console';
    }
    if (e.MAIL_DRIVER === 'smtp') {
      this.smtp ??= createTransport(e.SMTP_URL);
      const info = await this.smtp.sendMail({
        from: e.MAIL_FROM, to: mail.to, subject: mail.subject, html: mail.html, text: mail.text, headers: mail.headers,
        attachments: mail.attachments?.map((a) => ({ ...a, encoding: 'base64' as const })),
      });
      return String(info.messageId);
    }
    if (e.MAIL_DRIVER === 'resend') {
      const out = await this.post('https://api.resend.com/emails', { Authorization: `Bearer ${e.RESEND_API_KEY}` }, {
        from: e.MAIL_FROM, to: [mail.to], subject: mail.subject, html: mail.html, text: mail.text, headers: mail.headers,
        attachments: mail.attachments?.map((a) => ({ filename: a.filename, content: a.content })),
      });
      return String(out.id);
    }
    const out = await this.post('https://api.postmarkapp.com/email', { 'X-Postmark-Server-Token': e.POSTMARK_TOKEN ?? '' }, {
      From: e.MAIL_FROM, To: mail.to, Subject: mail.subject, HtmlBody: mail.html, TextBody: mail.text,
      Headers: Object.entries(mail.headers ?? {}).map(([Name, Value]) => ({ Name, Value })),
      Attachments: mail.attachments?.map((a) => ({ Name: a.filename, Content: a.content, ContentType: a.contentType })),
    });
    return String(out.MessageID);
  }

  private async post(url: string, headers: Record<string, string>, body: unknown): Promise<any> {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) throw new Error(`Service e-mail ${res.status} : ${(await res.text()).slice(0, 300)}`);
    return res.json();
  }
}
