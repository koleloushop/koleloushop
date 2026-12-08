import { Global, Injectable, Module, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { Prisma, PrismaClient } from '@prisma/client';

/**
 * Le pilote `pg` traite déjà sslmode=prefer/require/verify-ca comme verify-full, mais l'annonce à chaque
 * démarrage (SECURITY WARNING). On écrit verify-full nous-mêmes : même comportement, plus d'avertissement.
 * Seule la connexion de l'application est concernée : le .env reste tel quel pour `prisma migrate`.
 */
export function pgConnectionString(url: string) {
  try {
    const u = new URL(url);
    const mode = u.searchParams.get('sslmode');
    if (mode && ['prefer', 'require', 'verify-ca'].includes(mode) && !u.searchParams.has('uselibpqcompat')) {
      u.searchParams.set('sslmode', 'verify-full');
      return u.toString();
    }
  } catch { /* adresse non standard : on la laisse telle quelle */ }
  return url;
}

export function createPrismaOptions(url = process.env.DATABASE_URL as string): Prisma.PrismaClientOptions {
  const schema = new URL(url).searchParams.get('schema') ?? undefined;
  return { adapter: new PrismaPg({ connectionString: pgConnectionString(url) }, schema ? { schema } : undefined) };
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
