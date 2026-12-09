import { BadRequestException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import Stripe from 'stripe';
import { env } from '../../config/env';
import { SettingsService } from '../core/settings.service';

export type Provider = 'stripe' | 'paypal' | 'fake';

export interface Started {
  provider: Provider;
  providerRef: string;
  clientSecret?: string;
  approveUrl?: string;
}

const money = (cents: number) => (cents / 100).toFixed(2);

/** Marque posée sur les remboursements faits par la boutique : les autres viennent du tableau de bord Stripe. */
export const REFUND_SOURCE = 'koleloushop';

/** Les numeros de carte ne passent jamais par ce serveur : Stripe et PayPal les recoivent directement. */
@Injectable()
export class PaymentsService {
  private client?: Stripe;
  private paypalToken?: { value: string; expires: number };

  constructor(private readonly settings: SettingsService) {}

  stripe(): Stripe {
    if (!env().STRIPE_SECRET_KEY) throw new ServiceUnavailableException('Stripe n\'est pas configure');
    return (this.client ??= new Stripe(env().STRIPE_SECRET_KEY!));
  }

  /**
   * Moyens de paiement proposés. `viewer` : la personne qui paie (le mode « team » ne simule que pour l'équipe).
   * Le paiement simulé (« fake ») :
   *  - en développement avec FAKE_PAYMENTS=true ;
   *  - en production avec PAYMENT_SIMULATION=true|team, SEULEMENT tant qu'aucun vrai moyen n'est actif
   *    (impossible d'oublier la simulation ouverte le jour où Stripe/PayPal sont branchés).
   */
  async available(viewer?: { isStaff?: boolean } | null): Promise<Provider[]> {
    const s = await this.settings.get('payments');
    const e = env();
    const out: Provider[] = [];
    if (s.stripeEnabled && e.STRIPE_SECRET_KEY) out.push('stripe');
    if (s.paypalEnabled && e.PAYPAL_CLIENT_ID && e.PAYPAL_CLIENT_SECRET) out.push('paypal');
    if (this.simulationFor(viewer, out.length > 0)) out.push('fake');
    return out;
  }

  /** La simulation est-elle permise pour cette personne ? (`realActive` : Stripe ou PayPal déjà proposés) */
  simulationFor(viewer?: { isStaff?: boolean } | null, realActive = false) {
    const e = env();
    if (e.NODE_ENV !== 'production' && e.FAKE_PAYMENTS) return true;
    if (realActive) return false;
    if (e.PAYMENT_SIMULATION === 'all') return true;
    return e.PAYMENT_SIMULATION === 'team' && !!viewer?.isStaff;
  }

  async paypal(path: string, method: 'GET' | 'POST', body?: unknown, requestId?: string): Promise<any> {
    const e = env();
    const base = e.PAYPAL_ENV === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';
    if (!this.paypalToken || this.paypalToken.expires < Date.now()) {
      const res = await fetch(`${base}/v1/oauth2/token`, {
        method: 'POST',
        headers: { Authorization: `Basic ${Buffer.from(`${e.PAYPAL_CLIENT_ID}:${e.PAYPAL_CLIENT_SECRET}`).toString('base64')}` },
        body: new URLSearchParams({ grant_type: 'client_credentials' }),
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) throw new ServiceUnavailableException('PayPal indisponible');
      const data = (await res.json()) as { access_token: string; expires_in: number };
      this.paypalToken = { value: data.access_token, expires: Date.now() + (data.expires_in - 60) * 1000 };
    }
    const res = await fetch(`${base}${path}`, {
      method,
      headers: { Authorization: `Bearer ${this.paypalToken.value}`, 'Content-Type': 'application/json', ...(requestId ? { 'PayPal-Request-Id': requestId } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) throw new BadRequestException({ code: 'PAYPAL', message: `PayPal ${res.status}` });
    return res.json();
  }

  async start(provider: Provider, order: { id: string; number: string; totalCents: number; email: string; accessToken: string; locale: string }, viewer?: { isStaff?: boolean } | null): Promise<Started> {
    if (!(await this.available(viewer)).includes(provider)) throw new BadRequestException({ code: 'PAYMENT_UNAVAILABLE', message: 'Moyen de paiement indisponible' });
    if (provider === 'fake') return { provider, providerRef: `fake_${order.id}` };
    if (provider === 'stripe') {
      const intent = await this.stripe().paymentIntents.create(
        { amount: order.totalCents, currency: 'usd', automatic_payment_methods: { enabled: true }, receipt_email: order.email, metadata: { orderId: order.id, number: order.number } },
        { idempotencyKey: `pi_${order.id}` },
      );
      return { provider, providerRef: intent.id, clientSecret: intent.client_secret ?? undefined };
    }
    const back = `${env().WEB_URL}/${order.locale}/checkout/paypal?order=${order.id}&token_access=${order.accessToken}`;
    const out = await this.paypal('/v2/checkout/orders', 'POST', {
      intent: 'CAPTURE',
      purchase_units: [{ reference_id: order.id, custom_id: order.id, invoice_id: order.number, amount: { currency_code: 'USD', value: money(order.totalCents) } }],
      application_context: { return_url: back, cancel_url: `${back}&cancelled=1`, shipping_preference: 'NO_SHIPPING', user_action: 'PAY_NOW' },
    }, `order_${order.id}`);
    return { provider, providerRef: out.id, approveUrl: out.links?.find((l: { rel: string }) => l.rel === 'approve')?.href };
  }

  async capturePaypal(providerRef: string) {
    const out = await this.paypal(`/v2/checkout/orders/${encodeURIComponent(providerRef)}/capture`, 'POST', {}, `capture_${providerRef}`);
    const capture = out.purchase_units?.[0]?.payments?.captures?.[0];
    return { completed: capture?.status === 'COMPLETED', amountCents: Math.round(Number(capture?.amount?.value ?? 0) * 100) };
  }

  /** État réel d'un paiement Stripe (filet de sécurité si un webhook tarde ou n'arrive pas). */
  async stripeIntent(providerRef: string) {
    return this.stripe().paymentIntents.retrieve(providerRef);
  }

  /** Remboursements Stripe faits hors de la boutique (tableau de bord Stripe), réussis ou en cours. */
  async stripeExternalRefunds(paymentIntent: string): Promise<{ id: string; amountCents: number }[]> {
    const out: { id: string; amountCents: number }[] = [];
    for await (const r of this.stripe().refunds.list({ payment_intent: paymentIntent, limit: 100 })) {
      if (r.metadata?.source === REFUND_SOURCE) continue;
      if (r.status === 'succeeded' || r.status === 'pending') out.push({ id: r.id, amountCents: r.amount });
    }
    return out;
  }

  async refund(provider: string, providerRef: string, amountCents: number, key: string, orderId?: string): Promise<string> {
    // paiement simulé : aucun argent n'a bougé, le « remboursement » est seulement noté
    if (provider === 'fake') return `fake_refund_${key}`;
    if (provider === 'stripe') return (await this.stripe().refunds.create({ payment_intent: providerRef, amount: amountCents, metadata: { source: REFUND_SOURCE, ...(orderId ? { orderId } : {}) } }, { idempotencyKey: key })).id;
    const order = await this.paypal(`/v2/checkout/orders/${encodeURIComponent(providerRef)}`, 'GET');
    const capture = order.purchase_units?.[0]?.payments?.captures?.[0];
    if (!capture) throw new BadRequestException('Capture PayPal introuvable');
    return (await this.paypal(`/v2/payments/captures/${capture.id}/refund`, 'POST', { amount: { currency_code: 'USD', value: money(amountCents) } }, key)).id;
  }

  async cancel(provider: string, providerRef: string) {
    if (provider === 'stripe') await this.stripe().paymentIntents.cancel(providerRef).catch(() => undefined);
  }
}
