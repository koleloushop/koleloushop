import sharp from 'sharp';
import { env } from '../../config/env';

export interface Cutout {
  image: Buffer; // PNG avec transparence
  method: 'removebg' | 'photoroom' | 'local' | 'none';
}

/** Detourage local : remplit depuis les bords les pixels proches de la couleur du fond. Efficace sur fond uni. */
export async function localCutout(input: Buffer, tolerance = 34): Promise<Cutout> {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const border: number[] = [];
  for (let x = 0; x < w; x += 3) border.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y += 3) border.push(y * w, y * w + w - 1);
  const median = [0, 1, 2].map((c) => border.map((p) => data[p * 4 + c]).sort((a, b) => a - b)[Math.floor(border.length / 2)]);
  const near = (p: number) => Math.hypot(data[p * 4] - median[0], data[p * 4 + 1] - median[1], data[p * 4 + 2] - median[2]) <= tolerance * 1.732;

  const seen = new Uint8Array(w * h);
  const stack = new Int32Array(w * h);
  let top = 0;
  const push = (p: number) => {
    if (!seen[p] && near(p)) {
      seen[p] = 1;
      stack[top++] = p;
    }
  };
  for (const p of border) push(p);
  let removed = 0;
  while (top) {
    const p = stack[--top];
    removed++;
    const x = p % w;
    if (x > 0) push(p - 1);
    if (x < w - 1) push(p + 1);
    if (p >= w) push(p - w);
    if (p < w * (h - 1)) push(p + w);
  }
  const ratio = removed / (w * h);
  // fond non uni : on prefere garder la photo intacte plutot que la mutiler
  if (ratio < 0.04 || ratio > 0.97) return { image: await sharp(input).png().toBuffer(), method: 'none' };

  const mask = Buffer.alloc(w * h, 255);
  for (let p = 0; p < w * h; p++) if (seen[p]) mask[p] = 0;
  const soft = await sharp(mask, { raw: { width: w, height: h, channels: 1 } }).blur(0.8).toColourspace('b-w').raw().toBuffer();
  for (let p = 0; p < w * h; p++) data[p * 4 + 3] = Math.min(data[p * 4 + 3], soft[p]);
  return { image: await sharp(data, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer(), method: 'local' };
}

async function remote(url: string, headers: Record<string, string>, field: string, input: Buffer): Promise<Buffer> {
  const form = new FormData();
  form.append(field, new Blob([new Uint8Array(input)], { type: 'image/png' }), 'photo.png');
  if (field === 'image_file') form.append('size', 'auto');
  const res = await fetch(url, { method: 'POST', headers, body: form, signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(`Service de detourage ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

/** Service professionnel si une cle est configuree, sinon detourage local. */
export async function cutout(input: Buffer): Promise<Cutout> {
  const e = env();
  try {
    if (e.REMOVEBG_API_KEY) return { image: await remote('https://api.remove.bg/v1.0/removebg', { 'X-Api-Key': e.REMOVEBG_API_KEY }, 'image_file', input), method: 'removebg' };
    if (e.PHOTOROOM_API_KEY) return { image: await remote('https://sdk.photoroom.com/v1/segment', { 'x-api-key': e.PHOTOROOM_API_KEY }, 'image_file', input), method: 'photoroom' };
  } catch {
    // le service externe ne doit pas bloquer la mise en ligne d'un produit
  }
  return localCutout(input);
}
