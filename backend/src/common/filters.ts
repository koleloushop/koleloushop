import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Response } from 'express';

/** Reponses d'erreur uniformes, sans fuite de details internes. */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Errors');

  catch(error: unknown, host: ArgumentsHost) {
    if (host.getType() !== 'http') return;
    const res = host.switchToHttp().getResponse<Response>();
    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Erreur interne';
    let code = 'INTERNAL';
    let extra: Record<string, unknown> = {};

    if (error instanceof HttpException) {
      status = error.getStatus();
      const body = error.getResponse() as string | { message?: string | string[]; code?: string };
      message = typeof body === 'string' ? body : (body.message ?? error.message);
      code = (typeof body === 'object' && body.code) || HttpStatus[status] || 'ERROR';
      // Données utiles au client posées volontairement dans l'erreur (ex. commande déjà payée, articles modifiés).
      if (typeof body === 'object') { const { message: _m, code: _c, statusCode: _s, error: _e, ...rest } = body as Record<string, unknown>; extra = rest; }
    } else if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') [status, message, code] = [409, 'Cette valeur existe deja', 'DUPLICATE'];
      else if (error.code === 'P2025') [status, message, code] = [404, 'Element introuvable', 'NOT_FOUND'];
      else if (error.code === 'P2003') [status, message, code] = [409, 'Element encore utilise ailleurs', 'IN_USE'];
      else this.logger.error(error.message);
    } else {
      const e = error as { status?: number; type?: string };
      if (e?.type === 'entity.too.large') [status, message, code] = [413, 'Fichier trop volumineux', 'TOO_LARGE'];
      else this.logger.error((error as Error)?.stack ?? String(error));
    }
    res.status(status).json({ ...extra, statusCode: status, code, message });
  }
}
