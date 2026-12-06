import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { AppRequest, AuthUser, IS_PUBLIC, OPTIONAL_AUTH, PERMISSIONS } from '../../common/decorators';
import { env } from '../../config/env';
import { PrismaService } from '../../prisma/prisma.service';

export const hasPermissions = (owned: string[], required: string[]) => owned.includes('*') || required.every((p) => owned.includes(p));

/** Garde globale : jeton court, session non revoquee, droits verifies cote API. */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly jwt: JwtService, private readonly db: PrismaService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    if (ctx.getType() !== 'http') return true;
    const meta = <T>(key: string) => this.reflector.getAllAndOverride<T>(key, [ctx.getHandler(), ctx.getClass()]);
    const req = ctx.switchToHttp().getRequest<AppRequest>();
    const required = meta<string[]>(PERMISSIONS);
    if (!required && meta<boolean>(IS_PUBLIC)) return true;
    const optional = !required && meta<boolean>(OPTIONAL_AUTH);

    const user = await this.resolve(req);
    if (!user) {
      if (optional) return true;
      throw new UnauthorizedException({ code: 'UNAUTHENTICATED', message: 'Connexion requise' });
    }
    req.user = user;
    if (!required) return true;
    if (!user.isStaff) throw new ForbiddenException('Reserve a l\'equipe');
    if (env().ADMIN_2FA_REQUIRED) {
      const me = await this.db.user.findUnique({ where: { id: user.id }, select: { twoFactorEnabledAt: true } });
      if (!me?.twoFactorEnabledAt) throw new ForbiddenException({ code: 'TWO_FACTOR_SETUP_REQUIRED', message: 'Activez la double authentification' });
    }
    if (!hasPermissions(user.permissions, required)) throw new ForbiddenException('Droit insuffisant');
    return true;
  }

  private async resolve(req: AppRequest): Promise<AuthUser | null> {
    const [scheme, token] = String(req.headers.authorization ?? '').split(' ');
    if (scheme !== 'Bearer' || !token) return null;
    try {
      const payload = await this.jwt.verifyAsync<{ sub: string; sid: string }>(token);
      const session = await this.db.session.findUnique({
        where: { id: payload.sid },
        include: { user: { include: { roles: { include: { role: { include: { permissions: true } } } } } } },
      });
      if (!session || session.revokedAt || session.expiresAt < new Date()) return null;
      if (session.userId !== payload.sub || session.user.status !== 'ACTIVE') return null;
      const u = session.user;
      return {
        id: u.id, email: u.email, isStaff: u.isStaff, sessionId: session.id,
        permissions: u.isStaff ? [...new Set(u.roles.flatMap((r) => r.role.permissions.map((p) => p.permissionKey)))] : [],
      };
    } catch {
      return null;
    }
  }
}
