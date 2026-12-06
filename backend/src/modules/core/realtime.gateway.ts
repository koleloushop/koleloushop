import { JwtService } from '@nestjs/jwt';
import { OnGatewayConnection, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { env } from '../../config/env';
import { PrismaService } from '../../prisma/prisma.service';

/** Temps reel : nouvelle commande pour l'administratrice, notifications et suivi pour le client. */
@WebSocketGateway({
  namespace: '/ws',
  cors: { origin: (origin: string, cb: (e: Error | null, ok?: boolean) => void) => cb(null, !origin || env().CORS_ORIGINS.split(',').includes(origin)), credentials: true },
})
export class RealtimeGateway implements OnGatewayConnection {
  @WebSocketServer() server?: Server;

  constructor(private readonly jwt: JwtService, private readonly db: PrismaService) {}

  async handleConnection(socket: Socket) {
    try {
      const payload = await this.jwt.verifyAsync<{ sub: string; sid: string }>(String(socket.handshake.auth?.token ?? ''));
      const session = await this.db.session.findUnique({ where: { id: payload.sid }, include: { user: true } });
      if (!session || session.revokedAt || session.user.status !== 'ACTIVE') throw new Error('session');
      await socket.join(`user:${session.userId}`);
      if (session.user.isStaff) await socket.join('staff');
    } catch {
      socket.disconnect(true);
    }
  }

  toUser(userId: string, event: string, data: unknown) {
    this.server?.to(`user:${userId}`).emit(event, data);
  }

  toStaff(event: string, data: unknown) {
    this.server?.to('staff').emit(event, data);
  }
}
