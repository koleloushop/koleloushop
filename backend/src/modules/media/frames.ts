import sharp, { OverlayOptions } from 'sharp';

export type FrameStyle = 'line' | 'passepartout' | 'arch' | 'polaroid' | 'showcase' | 'holiday' | 'custom';
export interface FrameConfig {
  color?: string;
  accent?: string;
  paper?: string;
  caption?: string;
}

export const esc = (v: string) => v.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const svg = (w: number, h: number, body: string) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`);

const inner = (img: Buffer, w: number, h: number, background = '#00000000') => sharp(img).resize(w, h, { fit: 'contain', background }).png().toBuffer();

const canvas = (w: number, h: number, background: string, layers: OverlayOptions[]) =>
  sharp({ create: { width: w, height: h, channels: 4, background } }).composite(layers).png().toBuffer();

/** Applique un cadre a une image deja composee ; les dimensions sont conservees. */
export async function applyFrame(img: Buffer, w: number, h: number, style: FrameStyle, config: FrameConfig = {}, overlay?: Buffer): Promise<Buffer> {
  const color = config.color ?? '#531B24';
  const accent = config.accent ?? '#C9A45C';
  const paper = config.paper ?? '#FFFFFF';
  const u = Math.min(w, h) / 100;
  const px = (n: number) => Math.round(n * u);

  switch (style) {
    case 'line':
      return sharp(img).composite([{ input: svg(w, h, `<rect x="${px(2.5)}" y="${px(2.5)}" width="${w - px(5)}" height="${h - px(5)}" rx="${px(3)}" fill="none" stroke="${color}" stroke-width="${px(1)}"/>`) }]).png().toBuffer();

    case 'passepartout': {
      const m = px(8);
      const small = await sharp(img).resize(w - 2 * m, h - 2 * m, { fit: 'cover' }).png().toBuffer();
      return canvas(w, h, paper, [
        { input: small, left: m, top: m },
        { input: svg(w, h, `<rect x="${m - px(1.4)}" y="${m - px(1.4)}" width="${w - 2 * m + px(2.8)}" height="${h - 2 * m + px(2.8)}" fill="none" stroke="${color}" stroke-width="${px(0.35)}"/><rect x="${px(0.5)}" y="${px(0.5)}" width="${w - px(1)}" height="${h - px(1)}" fill="none" stroke="${color}" stroke-width="${px(1)}"/>`) },
      ]);
    }

    case 'arch': {
      const m = px(7);
      const iw = w - 2 * m;
      const ih = h - 2 * m;
      const r = iw / 2;
      const path = `M0 ${ih} L0 ${r} A${r} ${r} 0 0 1 ${iw} ${r} L${iw} ${ih} Z`;
      const clipped = await sharp(await sharp(img).resize(iw, ih, { fit: 'cover' }).ensureAlpha().png().toBuffer())
        .composite([{ input: svg(iw, ih, `<path d="${path}" fill="#fff"/>`), blend: 'dest-in' }]).png().toBuffer();
      return canvas(w, h, config.paper ?? '#F8ECEE', [
        { input: clipped, left: m, top: m },
        { input: svg(w, h, `<path transform="translate(${m} ${m})" d="${path}" fill="none" stroke="${color}" stroke-width="${px(0.8)}"/>`) },
      ]);
    }

    case 'polaroid': {
      const m = px(5);
      const bottom = px(17);
      const photo = await sharp(img).resize(w - 2 * m, h - m - bottom, { fit: 'cover' }).png().toBuffer();
      const caption = config.caption ? `<text x="${w / 2}" y="${h - bottom / 2 + px(2.2)}" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="${px(6)}" fill="${color}">${esc(config.caption.slice(0, 32))}</text>` : '';
      return canvas(w, h, paper, [
        { input: photo, left: m, top: m },
        { input: svg(w, h, `<rect x="1" y="1" width="${w - 2}" height="${h - 2}" fill="none" stroke="#E8E9ED" stroke-width="2"/>${caption}`) },
      ]);
    }

    case 'showcase': {
      const stage = svg(w, h, `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${config.paper ?? '#FBF3F4'}"/><stop offset="1" stop-color="#EFD9DD"/></linearGradient></defs>
        <rect width="${w}" height="${h}" fill="url(#g)"/>
        <ellipse cx="${w / 2}" cy="${h * 0.87}" rx="${w * 0.4}" ry="${h * 0.07}" fill="${color}" opacity="0.18"/>
        <ellipse cx="${w / 2}" cy="${h * 0.845}" rx="${w * 0.37}" ry="${h * 0.062}" fill="#FFFFFF"/>`);
      const product = await inner(img, Math.round(w * 0.72), Math.round(h * 0.74));
      return sharp(stage).composite([{ input: product, left: Math.round(w * 0.14), top: Math.round(h * 0.11) }]).png().toBuffer();
    }

    case 'holiday': {
      const star = (x: number, y: number, r: number) => {
        const pts = Array.from({ length: 10 }, (_, i) => {
          const a = (Math.PI / 5) * i - Math.PI / 2;
          const d = i % 2 ? r * 0.45 : r;
          return `${x + d * Math.cos(a)},${y + d * Math.sin(a)}`;
        });
        return `<polygon points="${pts.join(' ')}" fill="${accent}"/>`;
      };
      const body = `<rect x="${px(1.5)}" y="${px(1.5)}" width="${w - px(3)}" height="${h - px(3)}" fill="none" stroke="${color}" stroke-width="${px(3)}"/>
        <rect x="${px(4.5)}" y="${px(4.5)}" width="${w - px(9)}" height="${h - px(9)}" fill="none" stroke="${accent}" stroke-width="${px(0.5)}"/>
        ${star(px(9), px(9), px(3.2))}${star(w - px(9), px(9), px(3.2))}${star(px(9), h - px(9), px(2.4))}${star(w - px(9), h - px(9), px(2.4))}`;
      return sharp(img).composite([{ input: svg(w, h, body) }]).png().toBuffer();
    }

    default: {
      if (!overlay) return img;
      const layer = await sharp(overlay).resize(w, h, { fit: 'fill' }).png().toBuffer();
      return sharp(img).composite([{ input: layer }]).png().toBuffer();
    }
  }
}
