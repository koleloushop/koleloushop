import { Global, Injectable, Module, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { Prisma, PrismaClient } from '@prisma/client';

export function createPrismaOptions(url = process.env.DATABASE_URL as string): Prisma.PrismaClientOptions {
  const schema = new URL(url).searchParams.get('schema') ?? undefined;
  return { adapter: new PrismaPg({ connectionString: url }, schema ? { schema } : undefined) };
}

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    super(createPrismaOptions());
  }
  async onModuleInit() {
    await this.$connect();
  }
  async onModuleDestroy() {
    await this.$disconnect();
  }
  /** Numerotation sans trou ni doublon (commandes, factures). */
  async nextNumber(key: string, start = 1000, tx: Prisma.TransactionClient = this): Promise<number> {
    const row = await tx.sequence.upsert({
      where: { key },
      create: { key, value: start + 1 },
      update: { value: { increment: 1 } },
    });
    return row.value;
  }
}

@Global()
@Module({ providers: [PrismaService], exports: [PrismaService] })
export class PrismaModule {}
