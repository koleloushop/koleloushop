import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { Injectable, NotFoundException } from '@nestjs/common';
import { promises as fs } from 'fs';
import { dirname, resolve, sep } from 'path';
import { env } from '../../config/env';

/** Stockage des fichiers : disque local ou service compatible S3. Les originaux restent prives. */
@Injectable()
export class StorageService {
  private s3?: S3Client;

  private client() {
    const e = env();
    this.s3 ??= new S3Client({
      region: e.S3_REGION,
      endpoint: e.S3_ENDPOINT,
      forcePathStyle: !!e.S3_ENDPOINT,
      credentials: { accessKeyId: e.S3_ACCESS_KEY_ID!, secretAccessKey: e.S3_SECRET_ACCESS_KEY! },
    });
    return this.s3;
  }

  static localRoot() {
    return resolve(env().STORAGE_LOCAL_DIR);
  }

  private path(key: string) {
    const root = StorageService.localRoot();
    const full = resolve(root, key);
    if (!full.startsWith(root + sep)) throw new NotFoundException();
    return full;
  }

  url(key: string) {
    const e = env();
    if (e.STORAGE_DRIVER === 's3') return `${(e.S3_PUBLIC_URL ?? '').replace(/\/$/, '')}/${key}`;
    return `${e.API_URL}/files/${key.replace(/^public\//, '')}`;
  }

  /** key commence par public/ ou private/ */
  async put(key: string, body: Buffer, contentType: string) {
    if (env().STORAGE_DRIVER === 's3') {
      await this.client().send(new PutObjectCommand({
        Bucket: env().S3_BUCKET, Key: key, Body: body, ContentType: contentType,
        CacheControl: key.startsWith('public/') ? 'public, max-age=31536000, immutable' : 'private, no-store',
      }));
    } else {
      const file = this.path(key);
      await fs.mkdir(dirname(file), { recursive: true });
      await fs.writeFile(file, body);
    }
    return this.url(key);
  }

  async get(key: string): Promise<Buffer> {
    if (env().STORAGE_DRIVER === 's3') {
      const out = await this.client().send(new GetObjectCommand({ Bucket: env().S3_BUCKET, Key: key }));
      return Buffer.from(await out.Body!.transformToByteArray());
    }
    try {
      return await fs.readFile(this.path(key));
    } catch {
      throw new NotFoundException('Fichier introuvable');
    }
  }

  async remove(key: string) {
    if (env().STORAGE_DRIVER === 's3') await this.client().send(new DeleteObjectCommand({ Bucket: env().S3_BUCKET, Key: key }));
    else await fs.unlink(this.path(key)).catch(() => undefined);
  }
}
