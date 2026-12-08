import { BadRequestException, ConflictException, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { User } from '@prisma/client';
import * as argon2 from 'argon2';
import { Response } from 'express';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { authenticator } from 'otplib';
import { decrypt, encrypt, randomToken, readableCode, sha256 } from '../../common/crypto';
import { Client } from '../../common/decorators';
import { normalizeLocale } from '../../common/i18n';
import { env } from '../../config/env';
import { PrismaService } from '../../prisma/prisma.service';
import { NotifyService } from '../core/notify.service';
import { SettingsService } from '../core/settings.service';
import { verifyHuman } from './captcha';
import { CodeDto, LoginDto, OAuthDto, RegisterDto, ResetPasswordDto } from './dto';
import { SessionsService } from './sessions.service';
import { TokensService } from './tokens.service';

export const hashPassword = (p: string) => argon2.hash(p, { type: argon2.argon2id, memoryCost: 19_456, timeCost: 2, parallelism: 1 });
authenticator.options = { window: 1 };

const JWKS = {
  google: createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs')),
  apple: createRemoteJWKSet(new URL('https://appleid.apple.com/auth/keys')),
};

@Injectable()
export class AuthService {
  private readonly dummyHash = hashPassword('valeur-factice-pour-temps-constant');

  constructor(
    private readonly db: PrismaService,
    private readonly tokens: TokensService,
    private readonly sessions: SessionsService,
    private readonly notify: NotifyService,
    private readonly settings: SettingsService,
  ) {}

  async register(dto: RegisterDto, client: Client) {
    await verifyHuman(dto.captchaToken, client.ip);
    const existing = await this.db.user.findUnique({ where: { email: dto.email } });
    if (existing?.emailVerifiedAt || existing?.isStaff) throw new ConflictException({ code: 'EMAIL_TAKEN', message: 'Un compte existe deja avec cet e-mail' });
    const referrer = dto.referralCode && (await this.settings.enabled('loyalty'))
      ? await this.db.user.findUnique({ where: { referralCode: dto.referralCode.toUpperCase() } })
      : null;
    const data = {
      passwordHash: await hashPassword(dto.password), firstName: dto.firstName.trim(), lastName: dto.lastName.trim(),
      phone: dto.phone, locale: normalizeLocale(dto.locale ?? (await this.settings.defaultLocale())),
    };
    const user = existing
      ? await this.db.user.update({ where: { id: existing.id }, data })
      : await this.db.user.create({ data: { ...data, email: dto.email, referralCode: readableCode(8), referredById: referrer?.id } });
    if (dto.marketingEmail)
      await this.db.consent.create({ data: { userId: user.id, email: user.email, type: 'marketing_email', granted: true, source: 'register', ip: client.ip } });
    await this.sendVerification(user);
    return { message: 'Code envoye', email: user.email };
  }

  private async sendVerification(user: User) {
    const code = await this.tokens.issue(user.id, 'EMAIL_VERIFY', 30);
    await this.notify.send('account.verify', { userId: user.id, vars: { code } });
  }

  async resendVerification(email: string) {
    const user = await this.db.user.findUnique({ where: { email } });
    if (user && !user.emailVerifiedAt && user.status === 'ACTIVE') await this.sendVerification(user);
    return { message: 'Si un compte attend une verification, un code a ete envoye' };
  }

  async verifyEmail(dto: CodeDto, client: Client, res: Response) {
    const user = await this.db.user.findUnique({ where: { email: dto.email } });
    if (!user || user.status !== 'ACTIVE') throw new BadRequestException({ code: 'INVALID_CODE', message: 'Code incorrect ou expire' });
    await this.tokens.consume(user.id, 'EMAIL_VERIFY', dto.code);
    const verified = await this.db.user.update({ where: { id: user.id }, data: { emailVerifiedAt: new Date() } });
    // les commandes passees sans compte avec cet e-mail sont rattachees apres verification
    await this.db.order.updateMany({ where: { email: user.email, userId: null }, data: { userId: user.id } });
    await this.notify.send('account.welcome', { userId: user.id, path: '/' });
    return this.sessions.open(verified, client, res, false);
  }

  private assertUsable(user: User) {
    if (user.status !== 'ACTIVE') throw new ForbiddenException({ code: 'ACCOUNT_DISABLED', message: 'Compte desactive' });
  }

  private async secondFactor(user: User, code?: string): Promise<boolean> {
    if (!user.twoFactorEnabledAt || !user.twoFactorSecret) return true;
    if (!code) return false;
    if (authenticator.check(code.replace(/\s/g, ''), decrypt(user.twoFactorSecret))) return true;
    const hash = sha256(code.trim().toUpperCase());
    if (user.recoveryCodes.includes(hash)) {
      await this.db.user.update({ where: { id: user.id }, data: { recoveryCodes: user.recoveryCodes.filter((c) => c !== hash) } });
      return true;
    }
    throw new UnauthorizedException({ code: 'INVALID_2FA', message: 'Code de verification incorrect' });
  }

  private async failed(user: User) {
    const failedLogins = user.failedLogins + 1;
    await this.db.user.update({
      where: { id: user.id },
      data: { failedLogins, lockedUntil: failedLogins >= 8 ? new Date(Date.now() + 15 * 60_000) : null },
    });
  }

  private async complete(user: User, twoFactorCode: string | undefined, client: Client, res: Response) {
    try {
      if (!(await this.secondFactor(user, twoFactorCode))) return { twoFactorRequired: true as const };
    } catch (e) {
      await this.failed(user);
      throw e;
    }
    return this.sessions.open(user, client, res);
  }

  async login(dto: LoginDto, client: Client, res: Response) {
    const bad = () => new UnauthorizedException({ code: 'BAD_CREDENTIALS', message: 'E-mail ou mot de passe incorrect' });
    const user = await this.db.user.findUnique({ where: { email: dto.email } });
    if (!user?.passwordHash) {
      await argon2.verify(await this.dummyHash, dto.password);
      throw bad();
    }
    if (user.lockedUntil && user.lockedUntil > new Date())
      throw new ForbiddenException({ code: 'LOCKED', message: 'Trop d\'essais : reessayez dans quelques minutes' });
    if (!(await argon2.verify(user.passwordHash, dto.password))) {
      await this.failed(user);
      throw bad();
    }
    this.assertUsable(user);
    if (!user.emailVerifiedAt) {
      await this.sendVerification(user);
      throw new ForbiddenException({ code: 'EMAIL_NOT_VERIFIED', message: 'Verifiez votre e-mail : un code vient d\'etre envoye' });
    }
    return this.complete(user, dto.twoFactorCode, client, res);
  }

  async oauth(provider: 'google' | 'apple', dto: OAuthDto, client: Client, res: Response) {
    const audience = provider === 'google' ? env().GOOGLE_CLIENT_ID : env().APPLE_CLIENT_ID;
    if (!audience) throw new BadRequestException({ code: 'PROVIDER_DISABLED', message: 'Connexion non configuree' });
    let claims: { sub?: string; email?: string; email_verified?: boolean | string; given_name?: string; family_name?: string };
    try {
      const { payload } = await jwtVerify(dto.idToken, JWKS[provider], {
        audience, issuer: provider === 'google' ? ['https://accounts.google.com', 'accounts.google.com'] : 'https://appleid.apple.com',
      });
      claims = payload as typeof claims;
    } catch {
      throw new UnauthorizedException('Jeton refuse');
    }
    const idField = provider === 'google' ? 'googleId' : 'appleId';
    let user = await this.db.user.findFirst({ where: { [idField]: claims.sub } });
    if (!user) {
      if (!claims.email || String(claims.email_verified) !== 'true') throw new UnauthorizedException('E-mail non verifie par le fournisseur');
      const email = claims.email.toLowerCase();
      const existing = await this.db.user.findUnique({ where: { email } });
      // un compte jamais verifie peut avoir ete cree par un tiers : son mot de passe est efface
      user = existing
        ? await this.db.user.update({ where: { id: existing.id }, data: { [idField]: claims.sub, emailVerifiedAt: existing.emailVerifiedAt ?? new Date(), passwordHash: existing.emailVerifiedAt ? existing.passwordHash : null } })
        : await this.db.user.create({
            data: {
              email, [idField]: claims.sub, emailVerifiedAt: new Date(), referralCode: readableCode(8),
              firstName: dto.firstName ?? claims.given_name ?? '', lastName: dto.lastName ?? claims.family_name ?? '',
              locale: normalizeLocale(dto.locale ?? (await this.settings.defaultLocale())),
            },
          });
    }
    this.assertUsable(user);
    return this.complete(user, dto.twoFactorCode, client, res);
  }

  async forgotPassword(email: string, captcha: string | undefined, ip: string) {
    await verifyHuman(captcha, ip);
    const user = await this.db.user.findUnique({ where: { email } });
    if (user && user.status === 'ACTIVE') {
      const code = await this.tokens.issue(user.id, 'PASSWORD_RESET', 30);
      await this.notify.send('account.password_reset', { userId: user.id, vars: { code } });
    }
    return { message: 'Si ce compte existe, un code a ete envoye' };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const user = await this.db.user.findUnique({ where: { email: dto.email } });
    if (!user || user.status !== 'ACTIVE') throw new BadRequestException({ code: 'INVALID_CODE', message: 'Code incorrect ou expire' });
    await this.tokens.consume(user.id, 'PASSWORD_RESET', dto.code);
    await this.db.user.update({
      where: { id: user.id },
      data: { passwordHash: await hashPassword(dto.password), emailVerifiedAt: user.emailVerifiedAt ?? new Date(), failedLogins: 0, lockedUntil: null },
    });
    await this.sessions.revokeAll(user.id);
    await this.notify.send('security.password_changed', { userId: user.id });
    return { message: 'Mot de passe modifie' };
  }

  async magicLink(email: string, captcha: string | undefined, ip: string) {
    await verifyHuman(captcha, ip);
    const user = await this.db.user.findUnique({ where: { email } });
    // l'equipe doit toujours passer par le mot de passe et la double authentification
    if (user && user.status === 'ACTIVE' && !user.isStaff) {
      const code = await this.tokens.issue(user.id, 'MAGIC_LOGIN', 15);
      await this.notify.send('account.magic_link', {
        userId: user.id, vars: { code }, path: `/login/magic?email=${encodeURIComponent(user.email)}&code=${code}`,
      });
    }
    return { message: 'Si ce compte existe, un lien a ete envoye' };
  }

  async consumeMagic(dto: CodeDto, client: Client, res: Response) {
    const user = await this.db.user.findUnique({ where: { email: dto.email } });
    if (!user || user.isStaff || user.status !== 'ACTIVE') throw new BadRequestException({ code: 'INVALID_CODE', message: 'Code incorrect ou expire' });
    await this.tokens.consume(user.id, 'MAGIC_LOGIN', dto.code);
    const fresh = await this.db.user.update({ where: { id: user.id }, data: { emailVerifiedAt: user.emailVerifiedAt ?? new Date() } });
    return this.complete(fresh, undefined, client, res);
  }

  async acceptInvite(dto: ResetPasswordDto, client: Client, res: Response) {
    const user = await this.db.user.findUnique({ where: { email: dto.email } });
    if (!user?.isStaff || user.status !== 'ACTIVE') throw new BadRequestException({ code: 'INVALID_CODE', message: 'Invitation invalide' });
    await this.tokens.consume(user.id, 'STAFF_INVITE', dto.code);
    const fresh = await this.db.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(dto.password), emailVerifiedAt: new Date() } });
    await this.sessions.revokeAll(user.id);
    return this.complete(fresh, undefined, client, res);
  }

  // ── double authentification ──
  async setupTwoFactor(userId: string) {
    const user = await this.db.user.findUniqueOrThrow({ where: { id: userId } });
    if (user.twoFactorEnabledAt) throw new BadRequestException('Deja activee');
    const secret = authenticator.generateSecret();
    await this.db.user.update({ where: { id: userId }, data: { twoFactorSecret: encrypt(secret) } });
    const store = await this.settings.get('store');
    return { secret, otpauthUrl: authenticator.keyuri(user.email, store.name, secret) };
  }

  async enableTwoFactor(userId: string, code: string) {
    const user = await this.db.user.findUniqueOrThrow({ where: { id: userId } });
    if (!user.twoFactorSecret || !authenticator.check(code, decrypt(user.twoFactorSecret))) throw new BadRequestException({ code: 'INVALID_2FA', message: 'Code incorrect' });
    const recovery = Array.from({ length: 8 }, () => `${readableCode(5)}-${readableCode(5)}`);
    await this.db.user.update({ where: { id: userId }, data: { twoFactorEnabledAt: new Date(), recoveryCodes: recovery.map(sha256) } });
    return { recoveryCodes: recovery };
  }

  async disableTwoFactor(userId: string, password: string | undefined, code: string) {
    const user = await this.db.user.findUniqueOrThrow({ where: { id: userId } });
    if (user.passwordHash && !(await argon2.verify(user.passwordHash, password ?? ''))) throw new UnauthorizedException('Mot de passe incorrect');
    if (!user.twoFactorEnabledAt || !(await this.secondFactor(user, code))) throw new UnauthorizedException({ code: 'INVALID_2FA', message: 'Code de verification incorrect' });
    await this.db.user.update({ where: { id: userId }, data: { twoFactorSecret: null, twoFactorEnabledAt: null, recoveryCodes: [] } });
    return { message: 'Double authentification desactivee' };
  }

  async changePassword(userId: string, sessionId: string, current: string | undefined, next: string) {
    const user = await this.db.user.findUniqueOrThrow({ where: { id: userId } });
    if (user.passwordHash && !(await argon2.verify(user.passwordHash, current ?? ''))) throw new UnauthorizedException({ code: 'BAD_CREDENTIALS', message: 'Mot de passe actuel incorrect' });
    await this.db.user.update({ where: { id: userId }, data: { passwordHash: await hashPassword(next) } });
    await this.sessions.revokeAll(userId, sessionId);
    await this.notify.send('security.password_changed', { userId });
    return { message: 'Mot de passe modifie' };
  }

  /** utilise par l'equipe pour preparer une invitation */
  unusablePassword() {
    return hashPassword(randomToken());
  }
}
