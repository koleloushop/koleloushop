import { BadRequestException, Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { Media } from '@prisma/client';
import { randomBytes } from 'crypto';
import sharp from 'sharp';
import { asObject, json } from '../../common/json';
import { paged, PageQuery, paging } from '../../common/pagination';
import { PrismaService } from '../../prisma/prisma.service';
import { QueueService } from '../core/queue.service';
import { RealtimeGateway } from '../core/realtime.gateway';
import { SettingsService } from '../core/settings.service';
import { StorageService } from '../core/storage.service';
import { FrameConfig, FrameStyle } from './frames';
import { derivatives, INPUT, inspect, render, RenderOptions } from './pipeline';
import { RecipeDto } from './recipe';

export const MAX_UPLOAD = 15 * 1024 * 1024;
const TYPES: Record<string, { ext: string; mime: string }> = {
  jpeg: { ext: 'jpg', mime: 'image/jpeg' }, png: { ext: 'png', mime: 'image/png' }, webp: { ext: 'webp', mime: 'image/webp' },
  heif: { ext: 'avif', mime: 'image/avif' }, gif: { ext: 'gif', mime: 'image/gif' }, tiff: { ext: 'tiff', mime: 'image/tiff' },
};

@Injectable()
export class MediaService implements OnModuleInit {
  constructor(
    private readonly db: PrismaService, private readonly storage: StorageService, private readonly queue: QueueService,
    private readonly settings: SettingsService, private readonly realtime: RealtimeGateway,
  ) {}

  onModuleInit() {
    this.queue.register('media.process', (d: { mediaId: string }) => this.process(d.mediaId));
  }

  /** Le type reel est lu dans le fichier : le nom et l'en-tete du navigateur ne suffisent pas. */
  async sniff(file: Express.Multer.File | undefined) {
    if (!file?.buffer?.length) throw new BadRequestException('Fichier manquant');
    if (file.buffer.subarray(0, 5).toString() === '%PDF-') return { kind: 'document', ext: 'pdf', mime: 'application/pdf' };
    const meta = await sharp(file.buffer, INPUT).metadata().catch(() => null);
    const type = meta?.format ? TYPES[meta.format] : undefined;
    if (!type) throw new BadRequestException({ code: 'BAD_FILE', message: 'Formats acceptes : JPG, PNG, WebP, AVIF ou PDF' });
    return { kind: 'image', ...type };
  }

  async upload(file: Express.Multer.File | undefined, userId: string, options: { folderId?: string; recipe?: RecipeDto; background?: boolean } = {}) {
    const type = await this.sniff(file);
    const id = `m${Date.now().toString(36)}${randomBytes(6).toString('hex')}`;
    const originalKey = `private/originals/${id}.${type.ext}`;
    await this.storage.put(originalKey, file!.buffer, type.mime);
    const document = type.kind === 'document';
    const quality = document ? {} : await inspect(file!.buffer);
    await this.db.media.create({
      data: {
        id, kind: type.kind, originalKey, url: '', mimeType: type.mime, size: file!.size, createdById: userId,
        folderId: options.folderId || null, isPrivate: document, status: document ? 'READY' : 'PENDING',
        quality: json(quality), recipe: json(options.recipe ?? {}),
        width: asObject(quality).width ?? 0, height: asObject(quality).height ?? 0,
      },
    });
    // Traitement (detourage + 8 declinaisons) en tache de fond : la reponse part tout de suite,
    // la mediatheque affiche un sablier puis la photo des qu'elle est prete.
    if (!document) {
      const job = this.queue.add('media.process', { mediaId: id });
      if (options.background) void job.catch(() => undefined);
      else await job;
    }
    return this.get(id);
  }

  async get(id: string) {
    const media = await this.db.media.findUnique({ where: { id }, include: { variants: { orderBy: [{ format: 'asc' }, { width: 'asc' }] }, history: { orderBy: { createdAt: 'desc' }, take: 30 }, products: true } });
    if (!media) throw new NotFoundException('Media introuvable');
    return media;
  }

  async list(q: PageQuery, filters: { folderId?: string; trash?: boolean; unused?: boolean }) {
    const where = {
      deletedAt: filters.trash ? { not: null } : null,
      folderId: filters.folderId === 'root' ? null : filters.folderId || undefined,
      products: filters.unused ? { none: {} } : undefined,
      kind: { in: ['image', 'document'] },
    };
    const [items, total] = await Promise.all([this.db.media.findMany({ where, include: { variants: true }, orderBy: { createdAt: 'desc' }, ...paging(q) }), this.db.media.count({ where })]);
    return paged(items, total, q);
  }

  async renderOptions(recipe: RecipeDto): Promise<RenderOptions> {
    const media = await this.settings.get('media');
    const store = await this.settings.get('store');
    let frame: RenderOptions['frame'] = null;
    if (recipe.frameId) {
      const f = await this.db.frame.findFirst({ where: { id: recipe.frameId, isActive: true } });
      if (!f) throw new BadRequestException('Cadre introuvable');
      frame = { style: f.style as FrameStyle, config: asObject(f.config) as FrameConfig, overlay: f.imageKey ? await this.storage.get(f.imageKey) : undefined };
    }
    return { frame, watermarkText: media.watermarkText || store.name };
  }

  async preview(id: string, recipe: RecipeDto) {
    const media = await this.get(id);
    if (media.kind !== 'image') throw new BadRequestException('Ce fichier n\'est pas une image');
    const out = await render(await this.storage.get(media.originalKey), recipe, { ...(await this.renderOptions(recipe)), maxSize: 900 });
    const data = await sharp(out.image).webp({ quality: 80 }).toBuffer();
    return { width: out.width, height: out.height, cutoutMethod: out.cutoutMethod, dataUrl: `data:image/webp;base64,${data.toString('base64')}` };
  }

  /** Applique une recette (a une ou 100 photos) et garde l'historique pour revenir en arriere. */
  async apply(ids: string[], recipe: RecipeDto, userId: string) {
    const rows = await this.db.media.findMany({ where: { id: { in: ids }, kind: 'image', deletedAt: null } });
    if (!rows.length) throw new NotFoundException('Aucune image');
    await this.renderOptions(recipe); // echoue tout de suite si le cadre n'existe pas
    for (const m of rows) {
      await this.db.editHistory.create({ data: { mediaId: m.id, recipe: json(m.recipe), userId } });
      await this.db.media.update({ where: { id: m.id }, data: { recipe: json(recipe), status: 'PENDING', error: null } });
      await this.queue.add('media.process', { mediaId: m.id });
    }
    return { queued: rows.length };
  }

  async revert(id: string, historyId: string | undefined, userId: string) {
    const entry = historyId ? await this.db.editHistory.findFirst({ where: { id: historyId, mediaId: id } }) : null;
    if (historyId && !entry) throw new NotFoundException('Version introuvable');
    await this.apply([id], asObject(entry?.recipe) as RecipeDto, userId);
    return this.get(id);
  }

  async process(id: string) {
    const media = await this.db.media.findUnique({ where: { id }, include: { variants: true } });
    if (!media || media.kind !== 'image') return;
    await this.db.media.update({ where: { id }, data: { status: 'PROCESSING' } });
    try {
      const recipe = asObject(media.recipe) as RecipeDto;
      const out = await render(await this.storage.get(media.originalKey), recipe, await this.renderOptions(recipe));
      const sizes: number[] = (await this.settings.get('media')).sizes;
      const rev = randomBytes(4).toString('hex'); // nouvelle adresse a chaque retouche : aucun cache perime
      const files = await derivatives(out.image, sizes);
      const variants = [];
      for (const f of files) {
        const key = `public/media/${id}/${rev}-${f.width}.${f.format}`;
        variants.push({ format: f.format, width: f.width, height: f.height, size: f.data.length, key, url: await this.storage.put(key, f.data, `image/${f.format}`) });
      }
      const main = [...variants].reverse().find((v) => v.format === 'webp')!;
      const quality = { ...asObject(media.quality), cutoutMethod: out.cutoutMethod ?? null };
      await this.db.$transaction([
        this.db.mediaVariant.deleteMany({ where: { mediaId: id } }),
        this.db.mediaVariant.createMany({ data: variants.map((v) => ({ ...v, mediaId: id })) }),
        this.db.media.update({ where: { id }, data: { status: 'READY', url: main.url, processedKey: main.key, width: out.width, height: out.height, quality: json(quality), error: null } }),
      ]);
      await this.refreshLinks(media, main.url);
      for (const v of media.variants) await this.storage.remove(v.key);
      this.realtime.toStaff('media.ready', { id, url: main.url });
    } catch (e) {
      await this.db.media.update({ where: { id }, data: { status: 'FAILED', error: (e as Error).message.slice(0, 300) } });
      this.realtime.toStaff('media.failed', { id });
    }
  }

  /** Les images deja utilisees (variantes, rayons) suivent la nouvelle adresse. */
  private async refreshLinks(before: Media, url: string) {
    await this.db.category.updateMany({ where: { imageId: before.id }, data: { imageUrl: url } });
    if (before.url) await this.db.variant.updateMany({ where: { imageUrl: before.url }, data: { imageUrl: url } });
  }

  async update(id: string, data: { alt?: Record<string, string>; folderId?: string | null }) {
    await this.get(id);
    await this.db.media.update({ where: { id }, data: { alt: data.alt ? json(data.alt) : undefined, folderId: data.folderId } });
    return this.get(id);
  }

  async trash(id: string, restore = false) {
    await this.get(id);
    await this.db.media.update({ where: { id }, data: { deletedAt: restore ? null : new Date() } });
    return { ok: true };
  }

  async purge(id: string) {
    const media = await this.get(id);
    if (!media.deletedAt) throw new BadRequestException('Mettez d\'abord le fichier a la corbeille');
    if (media.products.length) throw new BadRequestException('Fichier utilise par un produit');
    for (const v of media.variants) await this.storage.remove(v.key);
    await this.storage.remove(media.originalKey);
    await this.db.media.delete({ where: { id } });
    return { ok: true };
  }

  /** Photo envoyee par un client (retour, avis) : redimensionnee, nettoyee de ses metadonnees, gardee privee. */
  async customerPhoto(file: Express.Multer.File | undefined, userId: string, kind: 'return' | 'review' | 'message') {
    const type = await this.sniff(file);
    if (type.kind !== 'image') throw new BadRequestException('Seules les photos sont acceptees');
    const data = await sharp(file!.buffer, INPUT).rotate().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
    const id = `c${Date.now().toString(36)}${randomBytes(6).toString('hex')}`;
    const key = `private/customers/${id}.webp`;
    await this.storage.put(key, data, 'image/webp');
    await this.db.media.create({ data: { id, kind: `${kind}-photo`, originalKey: key, url: '', mimeType: 'image/webp', size: data.length, isPrivate: true, status: 'READY', createdById: userId } });
    return { id };
  }

  /** Verifie que ces photos ont bien ete envoyees par ce client. */
  async ownedPhotos(ids: string[], userId: string, kind: 'return' | 'review' | 'message') {
    if (!ids.length) return [];
    const count = await this.db.media.count({ where: { id: { in: ids }, createdById: userId, kind: `${kind}-photo` } });
    if (count !== new Set(ids).size) throw new BadRequestException('Photo inconnue');
    return [...new Set(ids)];
  }

  async file(id: string) {
    const media = await this.get(id);
    return { data: await this.storage.get(media.originalKey), mimeType: media.mimeType, name: media.originalKey.split('/').pop()! };
  }
}
