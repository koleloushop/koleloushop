import { z } from 'zod';

const bool = z
  .enum(['true', 'false', '1', '0', ''])
  .optional()
  .transform((v) => v === 'true' || v === '1');

const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().default(4000),
    DATABASE_URL: z.string().min(1),
    REDIS_URL: z
      .string()
      .trim()
      .default('redis://localhost:6379')
      .refine(
        (v) => {
          if (!/^rediss?:\/\//.test(v) || (v.match(/rediss?:\/\//g) ?? []).length > 1) return false;
          try {
            new URL(v);
            return true;
          } catch {
            return false;
          }
        },
        'REDIS_URL invalide : une seule adresse, ex. redis://localhost:6379 (ou rediss://... chez Render/Upstash)',
      ),
    /// URL publique de l'API et du site web
    API_URL: z.string().default('http://localhost:4000'),
    WEB_URL: z.string().default('http://localhost:3000'),
    CORS_ORIGINS: z.string().default('http://localhost:3000'),
    COOKIE_DOMAIN: z.string().optional(),
    JWT_SECRET: z.string().min(32, 'JWT_SECRET : 32 caracteres minimum'),
    ENCRYPTION_KEY: z.string().min(32, 'ENCRYPTION_KEY : 32 caracteres minimum'),
    ACCESS_TOKEN_TTL: z.coerce.number().default(900),
    REFRESH_TOKEN_DAYS: z.coerce.number().default(30),
    ADMIN_EMAIL: z.string().email().default('admin@kolelou.shop'),
    ADMIN_PASSWORD: z.string().optional(),
    ADMIN_2FA_REQUIRED: bool,
    /// Stockage : local ou s3 (AWS S3, Cloudflare R2...)
    STORAGE_DRIVER: z.enum(['local', 's3']).default('local'),
    STORAGE_LOCAL_DIR: z.string().default('storage'),
    S3_BUCKET: z.string().optional(),
    S3_REGION: z.string().default('auto'),
    S3_ENDPOINT: z.string().optional(),
    S3_ACCESS_KEY_ID: z.string().optional(),
    S3_SECRET_ACCESS_KEY: z.string().optional(),
    S3_PUBLIC_URL: z.string().optional(),
    /// E-mails : console, smtp (SES, Mailpit...), resend ou postmark
    MAIL_DRIVER: z.enum(['console', 'smtp', 'resend', 'postmark']).default('console'),
    MAIL_FROM: z.string().default('KoLelouShop <contact@koleloushop.com>'),
    SMTP_URL: z.string().optional(),
    RESEND_API_KEY: z.string().optional(),
    POSTMARK_TOKEN: z.string().optional(),
    VAPID_PUBLIC_KEY: z.string().optional(),
    VAPID_PRIVATE_KEY: z.string().optional(),
    VAPID_SUBJECT: z.string().default('mailto:contact@koleloushop.com'),
    STRIPE_SECRET_KEY: z.string().optional(),
    STRIPE_WEBHOOK_SECRET: z.string().optional(),
    STRIPE_TAX_ENABLED: bool,
    PAYPAL_CLIENT_ID: z.string().optional(),
    PAYPAL_CLIENT_SECRET: z.string().optional(),
    PAYPAL_WEBHOOK_ID: z.string().optional(),
    PAYPAL_ENV: z.enum(['sandbox', 'live']).default('sandbox'),
    /// Paiement factice pour le developpement et les tests uniquement
    FAKE_PAYMENTS: bool,
    /// Paiement SIMULÉ (démonstration avant l'ouverture de Stripe / PayPal) — aucune somme n'est encaissée.
    /// false : désactivé · team : réservé à l'équipe (comptes admin) · true : tout le monde (phase de démo).
    /// Il disparaît tout seul dès qu'un vrai moyen de paiement (Stripe ou PayPal) est actif.
    PAYMENT_SIMULATION: z.enum(['true', 'false', 'team', '1', '0', '']).optional().transform((v) => (v === 'true' || v === '1' ? 'all' : v === 'team' ? 'team' : 'off') as 'off' | 'team' | 'all'),
    GOOGLE_CLIENT_ID: z.string().optional(),
    APPLE_CLIENT_ID: z.string().optional(),
    /// Passkeys : domaine des cles (par defaut celui de WEB_URL) et origines supplementaires separees par des virgules
    PASSKEY_RP_ID: z.string().optional(),
    PASSKEY_ORIGINS: z.string().optional(),
    REMOVEBG_API_KEY: z.string().optional(),
    PHOTOROOM_API_KEY: z.string().optional(),
    ANTHROPIC_API_KEY: z.string().optional(),
    AI_MODEL: z.string().default('claude-sonnet-5-5'),
    MEILI_HOST: z.string().optional(),
    MEILI_KEY: z.string().optional(),
    TRACKING_WEBHOOK_SECRET: z.string().optional(),
    TURNSTILE_SECRET: z.string().optional(),
    /// true : les taches de fond tournent dans le processus API (pratique en local)
    RUN_JOBS_IN_API: z.enum(['true', 'false']).default('true').transform((v) => v === 'true'),
    /// inline : taches executees immediatement, sans Redis (tests)
    QUEUE_DRIVER: z.enum(['redis', 'inline']).default('redis'),
    SWAGGER_ENABLED: z.enum(['true', 'false']).default('true').transform((v) => v === 'true'),
    TRUST_PROXY: z.coerce.number().default(1),
  })
  .superRefine((e, ctx) => {
    if (e.PASSKEY_RP_ID) {
      let host = '';
      try { host = new URL(e.WEB_URL).hostname; } catch { /* WEB_URL controle ailleurs */ }
      if (host && host !== e.PASSKEY_RP_ID && !host.endsWith(`.${e.PASSKEY_RP_ID}`))
        ctx.addIssue({ code: 'custom', path: ['PASSKEY_RP_ID'], message: `doit etre le domaine de WEB_URL (${host}) ou un domaine parent` });
    }
    if (e.NODE_ENV === 'production' && e.FAKE_PAYMENTS)
      ctx.addIssue({ code: 'custom', path: ['FAKE_PAYMENTS'], message: 'interdit en production' });
    if (e.STORAGE_DRIVER === 's3' && (!e.S3_BUCKET || !e.S3_ACCESS_KEY_ID || !e.S3_SECRET_ACCESS_KEY))
      ctx.addIssue({ code: 'custom', path: ['S3_BUCKET'], message: 'configuration S3 incomplete' });
    if (e.NODE_ENV === 'production' && /change-me/i.test(e.JWT_SECRET + e.ENCRYPTION_KEY))
      ctx.addIssue({ code: 'custom', path: ['JWT_SECRET'], message: 'remplacez les secrets d\'exemple' });
    // Sans secret de webhook, Stripe encaisse mais la boutique ne l'apprend que par la page de retour.
    if (e.NODE_ENV === 'production' && e.STRIPE_SECRET_KEY && !e.STRIPE_WEBHOOK_SECRET)
      ctx.addIssue({ code: 'custom', path: ['STRIPE_WEBHOOK_SECRET'], message: 'obligatoire en production avec Stripe (whsec_... du tableau de bord Stripe > Webhooks)' });
    if (e.STRIPE_SECRET_KEY && !/^(sk|rk)_(test|live)_/.test(e.STRIPE_SECRET_KEY))
      ctx.addIssue({ code: 'custom', path: ['STRIPE_SECRET_KEY'], message: 'cle secrete Stripe attendue (sk_test_... ou sk_live_...), pas la cle publique pk_...' });
    if (e.STRIPE_WEBHOOK_SECRET && !e.STRIPE_WEBHOOK_SECRET.startsWith('whsec_'))
      ctx.addIssue({ code: 'custom', path: ['STRIPE_WEBHOOK_SECRET'], message: 'doit commencer par whsec_' });
  });

export type Env = z.infer<typeof schema>;

let cache: Env | null = null;

export function env(): Env {
  if (cache) return cache;
  const cleaned = Object.fromEntries(Object.entries(process.env).filter(([, v]) => v !== ''));
  const parsed = schema.safeParse(cleaned);
  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => `  - ${i.path.join('.')} : ${i.message}`);
    throw new Error(`Configuration invalide (.env) :\n${lines.join('\n')}`);
  }
  cache = parsed.data;
  // Documentation de l'API : fermée par défaut en production (sauf SWAGGER_ENABLED=true explicite).
  if (cache.NODE_ENV === 'production' && cleaned.SWAGGER_ENABLED === undefined) cache.SWAGGER_ENABLED = false;
  return cache;
}

/** Réglages acceptés mais risqués en production : listés au démarrage pour ne pas être oubliés. */
export function productionWarnings(e: Env = env()): string[] {
  if (e.NODE_ENV !== 'production') return [];
  const out: string[] = [];
  if (e.MAIL_DRIVER === 'console') out.push('MAIL_DRIVER=console : aucun e-mail client (confirmation, remboursement) ne part reellement.');
  if (e.STORAGE_DRIVER === 'local') out.push('STORAGE_DRIVER=local : les photos sont perdues a chaque redeploiement sans disque persistant (preferez s3 / Cloudflare R2).');
  if (e.STRIPE_SECRET_KEY?.includes('_test_')) out.push('Stripe en mode TEST : aucun vrai paiement ne sera encaisse.');
  if (e.PAYPAL_CLIENT_ID && e.PAYPAL_ENV !== 'live') out.push('PayPal en mode sandbox.');
  if (e.PAYMENT_SIMULATION === 'all') out.push('PAYMENT_SIMULATION=true : tout visiteur peut « payer » en simulation tant que Stripe/PayPal ne sont pas actifs (commandes marquées SIMULATION, à ne pas expédier).');
  if (!e.ADMIN_2FA_REQUIRED) out.push('ADMIN_2FA_REQUIRED=false : la double authentification de l\'equipe est conseillee.');
  if (!e.TURNSTILE_SECRET) out.push('TURNSTILE_SECRET absent : pas de captcha sur les formulaires publics.');
  if (/localhost/.test(e.WEB_URL + e.API_URL)) out.push('WEB_URL / API_URL pointent encore vers localhost (liens des e-mails faux).');
  return out;
}
