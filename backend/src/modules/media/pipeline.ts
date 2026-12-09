import sharp from 'sharp';
import { cutout } from './background';
import { applyFrame, esc, FrameConfig, FrameStyle, svg } from './frames';
import { ASPECTS, RecipeDto } from './recipe';

export const INPUT = { limitInputPixels: 60_000_000, failOn: 'error' as const };

export interface RenderOptions {
  frame?: { style: FrameStyle; config: FrameConfig; overlay?: Buffer } | null;
  watermarkText?: string;
  maxSize?: number;
}

export interface Rendered {
  image: Buffer; // PNG maitre
  width: number;
  height: number;
  cutoutMethod?: string;
}

async function geometry(original: Buffer, r: RecipeDto, max: number) {
  // orientation EXIF d'abord, puis les choix de l'utilisatrice
  let img = await sharp(original, INPUT).rotate().resize(max, max, { fit: 'inside', withoutEnlargement: true }).png().toBuffer();
  if (r.rotate) img = await sharp(img).rotate(r.rotate).png().toBuffer();
  if (r.flip) img = await sharp(img).flop().png().toBuffer();
  if (r.straighten) {
    const before = await sharp(img).metadata();
    const rotated = await sharp(img).rotate(r.straighten, { background: '#00000000' }).png().toBuffer();
    const after = await sharp(rotated).metadata();
    const a = (Math.abs(r.straighten) * Math.PI) / 180;
    const ratio = Math.min(before.width! / before.height!, before.height! / before.width!);
    const scale = 1 / (Math.cos(a) + Math.sin(a) / ratio); // plus grand rectangle sans coin vide
    const width = Math.floor(before.width! * scale);
    const height = Math.floor(before.height! * scale);
    img = await sharp(rotated).extract({ left: Math.floor((after.width! - width) / 2), top: Math.floor((after.height! - height) / 2), width, height }).png().toBuffer();
  }
  if (r.crop) {
    const m = await sharp(img).metadata();
    const left = Math.min(Math.round(r.crop.x * m.width!), m.width! - 10);
    const top = Math.min(Math.round(r.crop.y * m.height!), m.height! - 10);
    img = await sharp(img).extract({ left, top, width: Math.max(10, Math.min(Math.round(r.crop.width * m.width!), m.width! - left)), height: Math.max(10, Math.min(Math.round(r.crop.height * m.height!), m.height! - top)) }).png().toBuffer();
  }
  return img;
}

async function adjust(img: Buffer, r: RecipeDto) {
  const a = r.adjust;
  if (!a) return img;
  let s = sharp(img);
  if (a.auto) s = s.normalise({ lower: 1, upper: 99 });
  if (a.brightness || a.saturation) s = s.modulate({ brightness: 1 + (a.brightness ?? 0) / 100, saturation: Math.max(0, 1 + (a.saturation ?? 0) / 100) });
  if (a.contrast) {
    const k = 1 + a.contrast / 100;
    s = s.linear([k, k, k, 1], [128 * (1 - k), 128 * (1 - k), 128 * (1 - k), 0]);
  }
  if (a.sharpness) s = s.sharpen({ sigma: 0.5 + a.sharpness / 60 });
  else if (a.auto) s = s.sharpen({ sigma: 0.6 });
  return s.png().toBuffer();
}

function backdrop(w: number, h: number, r: RecipeDto): Buffer {
  const b = r.background ?? { type: 'white' as const };
  const grad = (c1: string, c2: string, extra = '') => svg(w, h, `<defs><linearGradient id="g" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/>${extra}`);
  if (b.type === 'color') return svg(w, h, `<rect width="${w}" height="${h}" fill="${b.color ?? '#F7F7F9'}"/>`);
  if (b.type === 'gradient') return grad(b.color ?? '#FFFFFF', b.color2 ?? '#F8ECEE');
  if (b.type === 'scene') {
    if (b.scene === 'blush') return grad('#FDF4F5', '#F1D6DB', `<circle cx="${w * 0.82}" cy="${h * 0.2}" r="${w * 0.22}" fill="#FFFFFF" opacity="0.5"/>`);
    if (b.scene === 'night') return grad('#3A1A22', '#121014', `<ellipse cx="${w / 2}" cy="${h * 0.3}" rx="${w * 0.45}" ry="${h * 0.32}" fill="#8E3141" opacity="0.18"/>`);
    if (b.scene === 'marble') {
      const veins = Array.from({ length: 9 }, (_, i) => `<path d="M${-w * 0.1} ${(h / 9) * i} C ${w * 0.3} ${(h / 9) * i + h * 0.12}, ${w * 0.6} ${(h / 9) * i - h * 0.1}, ${w * 1.1} ${(h / 9) * i + h * 0.07}" stroke="#B9B6BE" stroke-width="${1 + (i % 3)}" fill="none" opacity="0.28"/>`).join('');
      return grad('#FCFBFC', '#EDEBEF', veins);
    }
    if (b.scene === 'wood') {
      const planks = Array.from({ length: 6 }, (_, i) => `<rect x="${(w / 6) * i}" y="${h * 0.62}" width="${w / 6 - 3}" height="${h * 0.38}" fill="${i % 2 ? '#B98A62' : '#C49871'}"/>`).join('');
      return grad('#F4EAE0', '#E7D6C6', planks);
    }
    return grad('#FFFFFF', '#E9E9EE', `<ellipse cx="${w / 2}" cy="${h * 0.86}" rx="${w * 0.46}" ry="${h * 0.09}" fill="#FFFFFF" opacity="0.8"/>`);
  }
  return svg(w, h, `<rect width="${w}" height="${h}" fill="#FFFFFF"/>`);
}

async function dropShadow(subject: Buffer, w: number, h: number) {
  const { data, info } = await sharp(subject).ensureAlpha().extractChannel('alpha').raw().toBuffer({ resolveWithObject: true });
  const rgba = Buffer.alloc(info.width * info.height * 4);
  for (let i = 0; i < data.length; i++) rgba[i * 4 + 3] = Math.round(data[i] * 0.32);
  return sharp(rgba, { raw: { width: w, height: h, channels: 4 } }).blur(Math.max(2, w / 90)).png().toBuffer();
}

export async function render(original: Buffer, recipe: RecipeDto, options: RenderOptions = {}): Promise<Rendered> {
  const max = options.maxSize ?? 2000;
  let subject: Buffer = await geometry(original, recipe, max);
  let cutoutMethod: string | undefined;
  if (recipe.removeBackground) {
    const out = await cutout(subject);
    cutoutMethod = out.method;
    subject = out.image;
    if (out.method !== 'none') subject = await sharp(subject).trim({ threshold: 8 }).png().toBuffer().catch(() => out.image);
  }
  subject = await adjust(subject, recipe);

  const meta = await sharp(subject).metadata();
  const ratio = recipe.aspect ? ASPECTS[recipe.aspect] : null;
  const cut = !!cutoutMethod && cutoutMethod !== 'none';
  const padding = (recipe.padding ?? (cut ? 8 : 0)) / 100;
  const keepPhoto = !cut && (!recipe.background || recipe.background.type === 'original') && !padding;

  let width = meta.width!;
  let height = meta.height!;
  let image: Buffer;
  if (keepPhoto) {
    if (ratio) {
      if (width / height > ratio) width = Math.round(height * ratio);
      else height = Math.round(width / ratio);
    }
    image = await sharp(subject).resize(width, height, { fit: 'cover', position: sharp.strategy.attention }).png().toBuffer();
  } else {
    const r = ratio ?? width / height;
    const long = Math.min(max, Math.max(width, height, 800));
    width = r >= 1 ? long : Math.round(long * r);
    height = r >= 1 ? Math.round(long / r) : long;
    const bw = Math.max(10, Math.round(width * (1 - 2 * padding)));
    const bh = Math.max(10, Math.round(height * (1 - 2 * padding)));
    const fitted = await sharp(subject).resize(bw, bh, { fit: 'inside' }).png().toBuffer();
    const f = await sharp(fitted).metadata();
    const left = Math.round((width - f.width!) / 2);
    const top = Math.round((height - f.height!) / 2);
    const placed = await sharp({ create: { width, height, channels: 4, background: '#00000000' } }).composite([{ input: fitted, left, top }]).png().toBuffer();
    const layers = [];
    if (recipe.shadow && cut) layers.push({ input: await dropShadow(placed, width, height), left: 0, top: Math.round(height * 0.012) });
    layers.push({ input: placed, left: 0, top: 0 });
    const base = recipe.background?.type === 'transparent'
      ? sharp({ create: { width, height, channels: 4, background: '#00000000' } })
      : sharp(backdrop(width, height, recipe));
    image = await base.composite(layers).png().toBuffer();
  }

  if (options.frame) image = await applyFrame(image, width, height, options.frame.style, options.frame.config, options.frame.overlay);

  const u = Math.min(width, height) / 100;
  if (recipe.badge?.text) {
    const text = recipe.badge.text;
    const bw = Math.round(u * (8 + text.length * 3.4));
    const bh = Math.round(u * 9.5);
    const pos = recipe.badge.position ?? 'top-left';
    const x = pos.endsWith('left') ? u * 6 : width - bw - u * 6;
    const y = pos.startsWith('top') ? u * 6 : height - bh - u * 6;
    image = await sharp(image).composite([{ input: svg(width, height, `<g transform="translate(${x} ${y})"><rect width="${bw}" height="${bh}" rx="${bh / 2}" fill="${recipe.badge.color ?? '#531B24'}"/><text x="${bw / 2}" y="${bh / 2 + u * 1.9}" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-weight="700" font-size="${u * 5}" fill="#FFFFFF">${esc(text)}</text></g>`) }]).png().toBuffer();
  }
  if (recipe.watermark && options.watermarkText) {
    image = await sharp(image).composite([{ input: svg(width, height, `<text x="${width - u * 4}" y="${height - u * 4}" text-anchor="end" font-family="DejaVu Sans, Arial, sans-serif" font-weight="700" font-size="${u * 3.6}" fill="#FFFFFF" fill-opacity="0.75" stroke="#000000" stroke-opacity="0.25" stroke-width="${u * 0.25}">${esc(options.watermarkText.slice(0, 40))}</text>`) }]).png().toBuffer();
  }
  return { image, width, height, cutoutMethod };
}

export interface Quality {
  width: number;
  height: number;
  brightness: number;
  sharpness: number;
  warnings: ('small' | 'dark' | 'overexposed' | 'blurry')[];
}

/** Controle qualite a l'envoi : previent avant qu'une mauvaise photo soit publiee. */
export async function inspect(original: Buffer): Promise<Quality> {
  const meta = await sharp(original, INPUT).metadata();
  const grey = await sharp(original, INPUT).rotate().resize(600, 600, { fit: 'inside' }).flatten({ background: '#ffffff' }).greyscale().png().toBuffer();
  const stats = await sharp(grey).stats();
  const edges = await sharp(grey).convolve({ width: 3, height: 3, kernel: [0, 1, 0, 1, -4, 1, 0, 1, 0], offset: 128 }).raw().toBuffer();
  let sum = 0;
  for (const v of edges) sum += (v - 128) ** 2;
  const sharpness = Math.round((sum / edges.length) * 10) / 10;
  const brightness = Math.round(stats.channels[0].mean);
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;
  const warnings: Quality['warnings'] = [];
  if (Math.min(width, height) < 800) warnings.push('small');
  if (brightness < 60) warnings.push('dark');
  if (brightness > 248) warnings.push('overexposed');
  if (sharpness < 12) warnings.push('blurry');
  return { width, height, brightness, sharpness, warnings };
}

export async function derivatives(master: Buffer, sizes: number[]) {
  const meta = await sharp(master).metadata();
  const widths = [...new Set(sizes.map((s) => Math.min(s, meta.width!)))].sort((a, b) => a - b);
  const out: { format: 'webp' | 'avif'; width: number; height: number; data: Buffer }[] = [];
  for (const w of widths)
    for (const format of ['webp', 'avif'] as const) {
      const s = sharp(master).resize({ width: w });
      const { data, info } = await (format === 'webp' ? s.webp({ quality: 82 }) : s.avif({ quality: 50, effort: 1 })).toBuffer({ resolveWithObject: true });
      out.push({ format, width: info.width, height: info.height, data });
    }
  return out;
}
