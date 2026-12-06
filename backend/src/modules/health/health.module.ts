import { Controller, Get, Module, ServiceUnavailableException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '../../common/decorators';
import { PrismaService } from '../../prisma/prisma.service';
import { QueueService } from '../core/queue.service';

const within = <T>(p: Promise<T>, ms = 3000) => Promise.race([p, new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), ms).unref())]);

@ApiTags('Supervision')
@SkipThrottle()
@Controller('health')
class HealthController {
  constructor(private readonly db: PrismaService, private readonly queue: QueueService) {}

  @Public() @Get()
  async check() {
    const test = async (work: () => Promise<unknown>) => within(work()).then(() => 'ok', () => 'error');
    const checks = { database: await test(() => this.db.$queryRaw`SELECT 1`), queue: await test(() => this.queue.ping()) };
    if (checks.database !== 'ok') throw new ServiceUnavailableException(checks);
    return { status: checks.queue === 'ok' ? 'ok' : 'degraded', ...checks, time: new Date() };
  }
}

@Module({ controllers: [HealthController] })
export class HealthModule {}
