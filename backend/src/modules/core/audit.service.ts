import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { tap } from 'rxjs/operators';
import { AppRequest, PERMISSIONS } from '../../common/decorators';
import { json } from '../../common/json';
import { PrismaService } from '../../prisma/prisma.service';

const SECRET = /password|secret|token|code|recovery/i;
const redact = (v: unknown): unknown => {
  if (Array.isArray(v)) return v.slice(0, 30).map(redact);
  if (v && typeof v === 'object')
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, SECRET.test(k) ? '***' : redact(x)]));
  return typeof v === 'string' && v.length > 300 ? `${v.slice(0, 300)}...` : v;
};

@Injectable()
export class AuditService {
  private readonly logger = new Logger('Audit');
  constructor(private readonly db: PrismaService) {}

  async log(entry: { userId?: string; userEmail?: string; action: string; entity: string; entityId?: string; data?: unknown; ip?: string }) {
    try {
      await this.db.auditLog.create({ data: { ...entry, data: json(redact(entry.data ?? {})) } });
    } catch (e) {
      this.logger.error((e as Error).message);
    }
  }
}

/** Inscrit automatiquement au journal toute action d'administration qui modifie des donnees. */
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector, private readonly audit: AuditService) {}

  intercept(ctx: ExecutionContext, next: CallHandler) {
    if (ctx.getType() !== 'http') return next.handle();
    const perms = this.reflector.getAllAndOverride<string[]>(PERMISSIONS, [ctx.getHandler(), ctx.getClass()]);
    const req = ctx.switchToHttp().getRequest<AppRequest>();
    if (!perms || req.method === 'GET') return next.handle();
    return next.handle().pipe(
      tap((result) => {
        void this.audit.log({
          userId: req.user?.id,
          userEmail: req.user?.email,
          action: `${req.method} ${(req.route as { path?: string })?.path ?? req.path}`,
          entity: ctx.getClass().name.replace(/Controller$/, ''),
          entityId: String(req.params.id ?? (result as { id?: string })?.id ?? '') || undefined,
          data: req.body,
          ip: req.ip,
        });
      }),
    );
  }
}
