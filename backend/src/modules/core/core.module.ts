import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { env } from '../../config/env';
import { AuditService } from './audit.service';
import { MailService } from './mail.service';
import { NotifyService } from './notify.service';
import { PushService } from './push.service';
import { QueueService } from './queue.service';
import { RealtimeGateway } from './realtime.gateway';
import { SettingsService } from './settings.service';
import { StorageService } from './storage.service';

const services = [SettingsService, AuditService, StorageService, QueueService, MailService, PushService, RealtimeGateway, NotifyService];

@Global()
@Module({
  imports: [JwtModule.registerAsync({ useFactory: () => ({ secret: env().JWT_SECRET, signOptions: { algorithm: 'HS256' }, verifyOptions: { algorithms: ['HS256'] } }) })],
  providers: services,
  exports: [...services, JwtModule],
})
export class CoreModule {}
