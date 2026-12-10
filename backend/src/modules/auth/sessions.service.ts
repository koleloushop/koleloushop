import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { User } from '@prisma/client';
import { Response } from 'express';
import { randomToken, sha256 } from '../../common/crypto';
import { Client } from '../../common/decorators';
import { formatDate } from '../../common/i18n';
import { env } from '../../config/env';
import { PrismaService } from '../../prisma/prisma.service';
import { NotifyService } from '../core/notify.service';

export const REFRESH_COOKIE = 'kls_refresh';

export function publicUser(u: User) {
  return {
    id: u.id, email: u.email, firstName: u.firstName, lastName: u.lastName, phone: u.phone, locale: u.locale,
    theme: u.theme, unitSystem: u.unitSystem, isStaff: u.isStaff, emailVerified: !!u.emailVerifiedAt,
    twoFactorEnabled: !!u.twoFactorEnabledAt, hasPassword: !!u.passwordHash, referralCode: u.referralCode, createdAt: u.createdAt,
  };
}

/** Jeton d'acces court + jeton de rafraichissement tournant, conserve en cookie securise. */
@Injectable()
export class SessionsService {
  constructor(private readonly db: PrismaService, private readonly jwt: JwtService, private readonly notify: NotifyService) {}

  private cookie(res: Response, value: string, maxAge: number) {
    const e = env();
    res.cookie(REFRESH_COOKIE, value, {
      httpOnly: true, secure: e.NODE_ENV === 'production', sameSite: 'lax', path: '/v1/auth', maxAge, domain: e.COOKIE_DOMAIN,
    });
  }

  private access(userId: string, sessionId: string) {
    return this.jwt.signAsync({ sub: userId, sid: sessionId }, { expiresIn: env().ACCESS_TOKEN_TTL });
  }

  async open(user: User, client: Client, res: Response, notifyNewDevice = true) {
    const known = await this.db.session.count({ where: { userId: user.id } });
    const sameDevice = await this.db.session.count({ where: { userId: user.id, userAgent: client.userAgent } });
    const refresh = randomToken();
    const ms = env().REFRESH_TOKEN_DAYS * 86_400_000;
    const session = await this.db.session.create({
      data: { userId: user.id, tokenHash: sha256(refresh), userAgent: client.userAgent, ip: client.ip, expiresAt: new Date(Date.now() + ms) },
    });
    await this.db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date(), failedLogins: 0, lockedUntil: null } });
    this.cookie(res, refresh, ms);
    if (notifyNewDevice && known > 0 && sameDevice === 0)
      await this.notify.send('security.new_login', {
        userId: user.id, path: '/account/security',
        vars: { device: client.userAgent.slice(0, 80) || 'appareil inconnu', date: formatDate(new Date(), user.locale) },
      });
    return { accessToken: await this.access(user.id, session.id), expiresIn: env().ACCESS_TOKEN_TTL, user: publicUser(user) };
  }

  async refresh(token: string | undefined, res: Response) {
    const fail = () => new UnauthorizedException({ code: 'SESSION_EXPIRED', message: 'Session expiree' });
    if (!token) throw fail();
    const hash = sha256(token);
    const session = await this.db.session.findFirst({ where: { OR: [{ tokenHash: hash }, { previousHash: hash }] }, include: { user: true } });
    if (!session || session.revokedAt || session.expiresAt < new Date() || session.user.status !== 'ACTIVE') throw fail();
    if (session.previousHash === hash) {
      // deux onglets / un rechargement qui a perdu la reponse : tolerance de 2 minutes ; au-dela, le jeton a ete vole, on coupe la session
      if (Date.now() - session.lastUsedAt.getTime() > 120_000) {
        await this.revoke(session.id);
        throw fail();
      }
      return { accessToken: await this.access(session.userId, session.id), expiresIn: env().ACCESS_TOKEN_TTL, user: publicUser(session.user) };
    }
    const next = randomToken();
    const rotated = await this.db.session.updateMany({
      where: { id: session.id, tokenHash: hash },
      data: { tokenHash: sha256(next), previousHash: hash, lastUsedAt: new Date() },
    });
    if (rotated.count) this.cookie(res, next, session.expiresAt.getTime() - Date.now());
    return { accessToken: await this.access(session.userId, session.id), expiresIn: env().ACCESS_TOKEN_TTL, user: publicUser(session.user) };
  }

  clear(res: Response) {
    this.cookie(res, '', 0);
  }

  async revoke(id: string, userId?: string) {
    await this.db.session.updateMany({ where: { id, userId, revokedAt: null }, data: { revokedAt: new Date() } });
  }

  async revokeAll(userId: string, exceptId?: string) {
    await this.db.session.updateMany({ where: { userId, revokedAt: null, id: exceptId ? { not: exceptId } : undefined }, data: { revokedAt: new Date() } });
  }
}
