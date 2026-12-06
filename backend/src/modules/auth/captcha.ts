import { BadRequestException } from '@nestjs/common';
import { env } from '../../config/env';

/** Anti-robots : Cloudflare Turnstile, actif seulement si la cle secrete est configuree. */
export async function verifyHuman(token: string | undefined, ip: string) {
  const secret = env().TURNSTILE_SECRET;
  if (!secret) return;
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: new URLSearchParams({ secret, response: token ?? '', remoteip: ip }),
    signal: AbortSignal.timeout(8000),
  });
  const data = (await res.json()) as { success: boolean };
  if (!data.success) throw new BadRequestException({ code: 'CAPTCHA', message: 'Verification anti-robot echouee' });
}
