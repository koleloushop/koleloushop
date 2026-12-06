import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { Job, Queue, Worker } from 'bullmq';
import IORedis from 'ioredis';
import { env } from '../../config/env';

type Handler = (data: any) => Promise<unknown>;

/**
 * File de taches (BullMQ). Les services declarent leurs traitements avec register() ;
 * le processus API ou le processus "worker" les execute.
 */
@Injectable()
export class QueueService implements OnModuleDestroy {
  private readonly logger = new Logger('Queue');
  private readonly handlers = new Map<string, Handler>();
  private queue?: Queue;
  private worker?: Worker;
  private connections: IORedis[] = [];

  private connect() {
    const c = new IORedis(env().REDIS_URL, { maxRetriesPerRequest: null });
    c.on('error', (e) => this.logger.warn(`Redis : ${e.message}`));
    this.connections.push(c);
    return c;
  }

  register(name: string, handler: Handler) {
    this.handlers.set(name, handler);
  }

  async add(name: string, data: unknown, options: { delay?: number; jobId?: string; attempts?: number } = {}) {
    if (env().QUEUE_DRIVER === 'inline') {
      if (!options.delay) await this.run(name, data).catch((e) => this.logger.error(`${name} : ${e.message}`));
      return;
    }
    this.queue ??= new Queue('kolelou', { connection: this.connect() });
    await this.queue.add(name, data as object, {
      attempts: options.attempts ?? 5,
      backoff: { type: 'exponential', delay: 5_000 },
      removeOnComplete: 500,
      removeOnFail: 1000,
      delay: options.delay,
      jobId: options.jobId,
    });
  }

  startWorker() {
    if (env().QUEUE_DRIVER !== 'redis' || this.worker) return;
    this.worker = new Worker('kolelou', (job: Job) => this.run(job.name, job.data), { connection: this.connect(), concurrency: 4 });
    this.worker.on('failed', (job, e) => this.logger.error(`${job?.name} : ${e.message}`));
    this.logger.log('Taches de fond actives');
  }

  private async run(name: string, data: unknown) {
    const handler = this.handlers.get(name);
    if (!handler) throw new Error(`Tache inconnue : ${name}`);
    return handler(data);
  }

  async ping() {
    if (env().QUEUE_DRIVER === 'inline') return true;
    this.queue ??= new Queue('kolelou', { connection: this.connect() });
    const client = await this.queue.client;
    return (await (client as unknown as IORedis).ping()) === 'PONG';
  }

  async onModuleDestroy() {
    await this.worker?.close();
    await this.queue?.close();
    for (const c of this.connections) c.disconnect();
  }
}
