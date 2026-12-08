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
    MAIL_FROM: z.string().default('KoLelouShop <bonjour@kolelou.shop>'),
    SMTP_URL: z.string().optional(),
    RESEND_API_KEY: z.string().optional(),
    POSTMARK_TOKEN: z.string().optional(),
    VAPID_PUBLIC_KEY: z.string().optional(),
    VAPID_PRIVATE_KEY: z.string().optional(),
    VAPID_SUBJECT: z.string().default('mailto:bonjour@kolelou.shop'),
    STRIPE_SECRET_KEY: z.string().optional(),
    STRIPE_WEBHOOK_SECRET: z.string().optional(),
    STRIPE_TAX_ENABLED: bool,
    PAYPAL_CLIENT_ID: z.string().optional(),
    PAYPAL_CLIENT_SECRET: z.string().optional(),
    PAYPAL_WEBHOOK_ID: z.string().optional(),
    PAYPAL_ENV: z.enum(['sandbox', 'live']).default('sandbox'),
    /// Paiement factice pour le developpement et les tests uniquement
    FAKE_PAYMENTS: bool,
    GOOGLE_CLIENT_ID: z.string().optional(),
    APPLE_CLIENT_ID: z.string().optional(),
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
    if (e.NODE_ENV === 'production' && e.FAKE_PAYMENTS)
      ctx.addIssue({ code: 'custom', path: ['FAKE_PAYMENTS'], message: 'interdit en production' });
    if (e.STORAGE_DRIVER === 's3' && (!e.S3_BUCKET || !e.S3_ACCESS_KEY_ID || !e.S3_SECRET_ACCESS_KEY))
      ctx.addIssue({ code: 'custom', path: ['S3_BUCKET'], message: 'configuration S3 incomplete' });
    if (e.NODE_ENV === 'production' && /change-me/i.test(e.JWT_SECRET + e.ENCRYPTION_KEY))
      ctx.addIssue({ code: 'custom', path: ['JWT_SECRET'], message: 'remplacez les secrets d\'exemple' });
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
  return cache;
}
