import { BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { Passkey } from '@prisma/client';
import {
  AuthenticationResponseJSON, AuthenticatorTransportFuture, generateAuthenticationOptions, generateRegistrationOptions,
  RegistrationResponseJSON, verifyAuthenticationResponse, verifyRegistrationResponse,
} from '@simplewebauthn/server';
import { Response } from 'express';
import { Client } from '../../common/decorators';
import { formatDate } from '../../common/i18n';
import { env } from '../../config/env';
import { PrismaService } from '../../prisma/prisma.service';
import { NotifyService } from '../core/notify.service';
import { SettingsService } from '../core/settings.service';
import { SessionsService } from './sessions.service';

const CHALLENGE_MINUTES = 5;
const MAX_PASSKEYS = 10;

/** Gestionnaires de passkeys les plus courants (identifiant AAGUID publie par chaque fournisseur). */
const PROVIDERS: Record<string, string> = {
  'fbfc3007-154e-4ecc-8c0b-6e020557d7bd': 'iCloud Keychain',
  'dd4ec289-e01d-41c9-bb89-70fa845d4bf2': 'iCloud Keychain',
  'ea9b8d66-4d01-1d21-3ce4-b6b48cb575d4': 'Google Password Manager',
  '08987058-cadc-4b81-b6e1-30de50dcbe96': 'Windows Hello',
  '9ddd1817-af5a-4672-a2b9-3e3dd95000a9': 'Windows Hello',
  '6028b017-b1d4-4c02-b4b3-afcdafc96bb2': 'Windows Hello',
  'bada5566-a7aa-401f-bd96-45619a55120d': '1Password',
  'd548826e-79b4-db40-a3d8-11116f7e8349': 'Bitwarden',
  '531126d6-e717-415c-9320-3d9aa6981239': 'Dashlane',
};

/** Nom lisible de l'appareil a partir du navigateur : « iPhone · Safari ». */
export function deviceName(ua: string): string {
  const os = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android'
    : /CrOS/.test(ua) ? 'Chromebook' : /Mac OS X|Macintosh/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : '';
  const browser = /Edg\//.test(ua) ? 'Edge' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Firefox|FxiOS/.test(ua) ? 'Firefox'
    : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : '';
  return [os, browser].filter(Boolean).join(' · ') || 'Passkey';
}

export function passkeyView(p: Passkey) {
  return { id: p.id, name: p.name, synced: p.backedUp, createdAt: p.createdAt, lastUsedAt: p.lastUsedAt };
}

/**
 * Passkeys (WebAuthn) : connexion par Face ID, Touch ID, empreinte, Windows Hello ou cle de securite.
 * La verification de l'utilisateur (biometrie ou code de l'appareil) est exigee : une passkey vaut donc
 * deux facteurs (l'appareil + la personne) et remplace le mot de passe ET le code de double authentification.
 */
@Injectable()
export class PasskeysService {
  constructor(
    private readonly db: PrismaService,
    private readonly sessions: SessionsService,
    private readonly notify: NotifyService,
    private readonly settings: SettingsService,
  ) {}

  /** Domaine et origines acceptes : ceux du site (WEB_URL), sauf reglage PASSKEY_RP_ID (ex. domaine racine). */
  private rp() {
    const web = new URL(env().WEB_URL);
    const extra = (env().PASSKEY_ORIGINS ?? '').split(',').map((o) => o.trim().replace(/\/$/, '')).filter(Boolean);
    // Avec ou sans « www. » : les deux adresses d'un meme site sont acceptees (hors localhost et adresses IP).
    const twin = /^(localhost|\d+\.\d+\.\d+\.\d+)$/.test(web.hostname) ? [] : [web.hostname.startsWith('www.') ? `${web.protocol}//${web.hostname.slice(4)}${web.port ? `:${web.port}` : ''}` : `${web.protocol}//www.${web.hostname}${web.port ? `:${web.port}` : ''}`];
    return { id: env().PASSKEY_RP_ID || web.hostname, origins: [...new Set([web.origin, ...twin, ...extra])] };
  }

  private readonly log = new Logger('Passkeys');

  /**
   * Explique pourquoi une verification a echoue (journal du serveur) et, si la cause est l'adresse du site,
   * renvoie un message precis : c'est de loin la cause la plus frequente en production.
   */
  private explain(response: { response?: { clientDataJSON?: string } }, err: unknown, rp: { id: string; origins: string[] }): BadRequestException | null {
    let origin = '';
    try { origin = String(JSON.parse(Buffer.from(String(response?.response?.clientDataJSON ?? ''), 'base64url').toString('utf8')).origin ?? ''); } catch { /* defi illisible */ }
    this.log.warn(`Verification refusee : ${err instanceof Error ? err.message : String(err)} | adresse du navigateur=${origin || '?'} | adresses acceptees=${rp.origins.join(', ')} | rpID=${rp.id}`);
    if (origin && !rp.origins.includes(origin))
      return new BadRequestException({ code: 'PASSKEY_ORIGIN', message: `Adresse du site non autorisee pour les passkeys : ${origin}. Utilisez ${rp.origins[0]} ou ajoutez cette adresse dans PASSKEY_ORIGINS.` });
    if (origin) {
      let host = ''; try { host = new URL(origin).hostname; } catch { /* ignore */ }
      if (host && host !== rp.id && !host.endsWith(`.${rp.id}`))
        return new BadRequestException({ code: 'PASSKEY_RPID', message: `PASSKEY_RP_ID (${rp.id}) ne correspond pas au domaine ${host}.` });
    }
    return null;
  }

  private async saveChallenge(challenge: string, purpose: 'register' | 'login', userId?: string) {
    await this.db.passkeyChallenge.deleteMany({ where: { expiresAt: { lt: new Date() } } });
    const row = await this.db.passkeyChallenge.create({
      data: { challenge, purpose, userId, expiresAt: new Date(Date.now() + CHALLENGE_MINUTES * 60_000) },
    });
    return row.id;
  }

  /** Un defi ne sert qu'une fois : il est supprime avant toute verification (pas de rejeu possible). */
  private async takeChallenge(id: string, purpose: 'register' | 'login', userId?: string) {
    const expired = () => new BadRequestException({ code: 'PASSKEY_EXPIRED', message: 'Demande expiree : reessayez' });
    const row = await this.db.passkeyChallenge.findUnique({ where: { id } });
    if (!row || row.purpose !== purpose || (userId && row.userId !== userId)) throw expired();
    const claimed = await this.db.passkeyChallenge.deleteMany({ where: { id } });
    if (!claimed.count || row.expiresAt < new Date()) throw expired();
    return row.challenge;
  }

  // ── ajout depuis « Mon compte > Securite » ──
  async registerOptions(userId: string) {
    const user = await this.db.user.findUniqueOrThrow({ where: { id: userId }, include: { passkeys: true } });
    if (user.passkeys.length >= MAX_PASSKEYS) throw new BadRequestException({ code: 'PASSKEY_LIMIT', message: `${MAX_PASSKEYS} passkeys maximum` });
    const store = await this.settings.get('store');
    const options = await generateRegistrationOptions({
      rpName: String(store.name || 'KoLelouShop'),
      rpID: this.rp().id,
      userName: user.email,
      userDisplayName: `${user.firstName} ${user.lastName}`.trim() || user.email,
      userID: new TextEncoder().encode(user.id),
      attestationType: 'none',
      timeout: CHALLENGE_MINUTES * 60_000,
      excludeCredentials: user.passkeys.map((p) => ({ id: p.credentialId, transports: p.transports as AuthenticatorTransportFuture[] })),
      authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
    });
    return { challengeId: await this.saveChallenge(options.challenge, 'register', userId), options };
  }

  async register(userId: string, challengeId: string, response: RegistrationResponseJSON, name: string | undefined, client: Client) {
    const expectedChallenge = await this.takeChallenge(challengeId, 'register', userId);
    const rp = this.rp();
    const failed = () => new BadRequestException({ code: 'PASSKEY_FAILED', message: 'La passkey n\'a pas pu etre enregistree' });
    let result: Awaited<ReturnType<typeof verifyRegistrationResponse>>;
    try {
      result = await verifyRegistrationResponse({ response, expectedChallenge, expectedOrigin: rp.origins, expectedRPID: rp.id, requireUserVerification: true });
    } catch (err) {
      throw this.explain(response, err, rp) ?? failed();
    }
    if (!result.verified || !result.registrationInfo) throw failed();
    const { credential, credentialDeviceType, credentialBackedUp, aaguid } = result.registrationInfo;
    if (await this.db.passkey.findUnique({ where: { credentialId: credential.id } }))
      throw new ConflictException({ code: 'PASSKEY_EXISTS', message: 'Cette passkey est deja enregistree' });
    const device = deviceName(client.userAgent);
    const provider = PROVIDERS[aaguid];
    const row = await this.db.passkey.create({
      data: {
        userId, credentialId: credential.id, publicKey: new Uint8Array(credential.publicKey), counter: credential.counter,
        transports: credential.transports ?? [], deviceType: credentialDeviceType, backedUp: credentialBackedUp,
        name: (name?.trim() || (provider ? `${provider} · ${device}` : device)).slice(0, 60),
      },
    });
    const user = await this.db.user.findUniqueOrThrow({ where: { id: userId } });
    await this.notify.send('security.passkey_added', {
      userId, path: '/account/security', vars: { device: row.name, date: formatDate(new Date(), user.locale) },
    });
    return passkeyView(row);
  }

  async list(userId: string) {
    const rows = await this.db.passkey.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
    return rows.map(passkeyView);
  }

  async rename(userId: string, id: string, name: string) {
    const found = await this.db.passkey.updateMany({ where: { id, userId }, data: { name: name.trim().slice(0, 60) } });
    if (!found.count) throw new NotFoundException();
    return passkeyView(await this.db.passkey.findUniqueOrThrow({ where: { id } }));
  }

  async remove(userId: string, id: string) {
    const removed = await this.db.passkey.deleteMany({ where: { id, userId } });
    if (!removed.count) throw new NotFoundException();
    return { message: 'Passkey supprimee' };
  }

  // ── connexion ──
  /** Pas d'e-mail demande : le telephone propose lui-meme les passkeys enregistrees pour ce site. */
  async loginOptions() {
    const options = await generateAuthenticationOptions({ rpID: this.rp().id, userVerification: 'required', allowCredentials: [], timeout: CHALLENGE_MINUTES * 60_000 });
    return { challengeId: await this.saveChallenge(options.challenge, 'login'), options };
  }

  async login(challengeId: string, response: AuthenticationResponseJSON, client: Client, res: Response) {
    const expectedChallenge = await this.takeChallenge(challengeId, 'login');
    const refused = () => new UnauthorizedException({ code: 'PASSKEY_FAILED', message: 'Passkey non reconnue' });
    const key = await this.db.passkey.findUnique({ where: { credentialId: String(response?.id ?? '') }, include: { user: true } });
    if (!key) throw new UnauthorizedException({ code: 'PASSKEY_UNKNOWN', message: 'Cette passkey n\'est plus liee a un compte' });
    const rp = this.rp();
    let result: Awaited<ReturnType<typeof verifyAuthenticationResponse>>;
    try {
      result = await verifyAuthenticationResponse({
        response, expectedChallenge, expectedOrigin: rp.origins, expectedRPID: rp.id, requireUserVerification: true,
        credential: { id: key.credentialId, publicKey: new Uint8Array(key.publicKey), counter: key.counter, transports: key.transports as AuthenticatorTransportFuture[] },
      });
    } catch (err) {
      this.explain(response, err, rp);
      throw refused();
    }
    if (!result.verified) throw refused();
    await this.db.passkey.update({ where: { id: key.id }, data: { counter: result.authenticationInfo.newCounter, lastUsedAt: new Date() } });
    if (key.user.status !== 'ACTIVE') throw new ForbiddenException({ code: 'ACCOUNT_DISABLED', message: 'Compte desactive' });
    const user = key.user.emailVerifiedAt ? key.user : await this.db.user.update({ where: { id: key.userId }, data: { emailVerifiedAt: new Date() } });
    return this.sessions.open(user, client, res);
  }
}
