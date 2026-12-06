import { Injectable } from '@nestjs/common';
import { asObject, json } from '../../common/json';
import { PrismaService } from '../../prisma/prisma.service';
import { SETTING_DEFAULTS } from './settings.defaults';

/** Reglages et modules actifs, lus en base avec un cache court. */
@Injectable()
export class SettingsService {
  private cache = new Map<string, { at: number; value: unknown }>();
  private readonly ttl = 10_000;

  constructor(private readonly db: PrismaService) {}

  private async remember<T>(key: string, load: () => Promise<T>): Promise<T> {
    const hit = this.cache.get(key);
    if (hit && Date.now() - hit.at < this.ttl) return hit.value as T;
    const value = await load();
    this.cache.set(key, { at: Date.now(), value });
    return value;
  }

  invalidate() {
    this.cache.clear();
  }

  async get(key: string): Promise<Record<string, any>> {
    return this.remember(`s:${key}`, async () => {
      const row = await this.db.setting.findUnique({ where: { key } });
      return { ...(SETTING_DEFAULTS[key]?.value ?? {}), ...asObject(row?.value) };
    });
  }

  async set(key: string, patch: Record<string, unknown>) {
    this.invalidate();
    const value = json({ ...(await this.get(key)), ...patch });
    const row = await this.db.setting.upsert({
      where: { key },
      create: { key, value, isPublic: SETTING_DEFAULTS[key]?.isPublic ?? false },
      update: { value },
    });
    this.invalidate();
    return row;
  }

  async all(onlyPublic: boolean) {
    const out: Record<string, unknown> = {};
    for (const [key, def] of Object.entries(SETTING_DEFAULTS)) {
      if (!onlyPublic || def.isPublic) out[key] = await this.get(key);
    }
    return out;
  }

  async features(): Promise<Record<string, boolean>> {
    return this.remember('features', async () => {
      const rows = await this.db.featureFlag.findMany();
      return Object.fromEntries(rows.map((r) => [r.key, r.enabled]));
    });
  }

  async enabled(feature: string) {
    return (await this.features())[feature] === true;
  }

  async defaultLocale(): Promise<string> {
    return this.remember('defaultLocale', async () => {
      const l = await this.db.language.findFirst({ where: { isDefault: true } });
      return l?.code ?? 'en';
    });
  }

  async theme() {
    return this.remember('theme', () => this.db.theme.findFirst({ where: { isPublished: true }, orderBy: { publishedAt: 'desc' } }));
  }
}
