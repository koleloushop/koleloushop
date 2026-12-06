import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import { Request } from 'express';
import { normalizeLocale } from './i18n';

export interface AuthUser {
  id: string;
  email: string;
  isStaff: boolean;
  sessionId: string;
  permissions: string[];
}

export type AppRequest = Request & { user?: AuthUser; rawBody?: Buffer };

export const IS_PUBLIC = 'isPublic';
export const PERMISSIONS = 'permissions';
export const OPTIONAL_AUTH = 'optionalAuth';

/** Route accessible sans compte. */
export const Public = () => SetMetadata(IS_PUBLIC, true);
/** Route publique qui reconnait l'utilisateur s'il est connecte. */
export const OptionalAuth = () => SetMetadata(OPTIONAL_AUTH, true);
/** Route d'administration : toutes les permissions listees sont requises. */
export const Can = (...permissions: string[]) => SetMetadata(PERMISSIONS, permissions);

export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext) => ctx.switchToHttp().getRequest<AppRequest>().user,
);

/** ?lang=es, sinon en-tete Accept-Language, sinon anglais. */
export const Lang = createParamDecorator((_: unknown, ctx: ExecutionContext) => {
  const req = ctx.switchToHttp().getRequest<AppRequest>();
  return normalizeLocale(req.query.lang ?? req.headers['accept-language']);
});

export const ClientInfo = createParamDecorator((_: unknown, ctx: ExecutionContext) => {
  const req = ctx.switchToHttp().getRequest<AppRequest>();
  return { ip: req.ip ?? '', userAgent: String(req.headers['user-agent'] ?? '').slice(0, 300) };
});

export type Client = { ip: string; userAgent: string };
