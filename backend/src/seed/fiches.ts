import '../config/load-env';
import { Prisma } from '@prisma/client';
import { clean, cleanGuide } from '../modules/catalog/products.service';
import { SearchService } from '../modules/catalog/search.service';
import { PrismaService } from '../prisma/prisma.service';
import { context } from './seed';
import { FICHES_BEAUTY } from './fiches-beauty';
import { FICHES_HOME } from './fiches-home';
import type { Fiche, Tri } from './fiches-types';

/**
 * Fiches produits completes (description, points forts, sections, avertissement, SEO) en FR / EN / ES.
 *
 *   npm run db:fiches -- --dry-run   montre ce qui serait fait, sans rien ecrire
 *   npm run db:fiches                complete les fiches (ne touche pas aux textes deja rediges par l'admin)
 *   npm run db:fiches -- --force     remplace aussi les descriptions/sections deja presentes
 *
 * Les produits sont reconnus par leur adresse (slug) anglaise.
 */
export const FICHES: Fiche[] = [...FICHES_BEAUTY, ...FICHES_HOME];
const LOCALES = ['fr', 'en', 'es'] as const;
const PRECAUTIONS = ['Précautions', 'Safety information', 'Precauciones'];

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const plain = (html: string) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

/** Texte simple -> HTML : paragraphes separes par une ligne vide, « - » en debut de ligne = puce. */
export function toHtml(text: string): string {
  return text.split(/\n{2,}/).map((block) => {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length && lines.every((l) => l.startsWith('- '))) return `<ul>${lines.map((l) => `<li>${esc(l.slice(2))}</li>`).join('')}</ul>`;
    return `<p>${esc(lines.join(' '))}</p>`;
  }).join('');
}

type Section = { title: string; body: string; kind?: string };
const isPoints = (s: Section) => s.kind === 'highlights';
const special = (s: Section) => s.kind === 'highlights' || s.kind === 'guide';

export async function applyFiches(db: PrismaService, search: SearchService, opts: { dry?: boolean; force?: boolean } = {}) {
  const report = { updated: 0, kept: 0, missing: [] as string[] };
  for (const f of FICHES) {
    const en = await db.productTranslation.findFirst({ where: { locale: 'en', slug: f.slug, product: { deletedAt: null } }, select: { productId: true } });
    if (!en) { report.missing.push(f.slug); continue; }
    let touched = false;
    for (const [i, locale] of LOCALES.entries()) {
      const cur = await db.productTranslation.findUnique({ where: { productId_locale: { productId: en.productId, locale } } });
      if (!cur) continue;
      const data: Prisma.ProductTranslationUpdateInput = {};
      // Description : seulement si c'est encore un texte provisoire (court) ou avec --force.
      if (opts.force || plain(cur.description).length < 200) data.description = clean(toHtml(f.description[i]));
      const sections = ((cur.sections as unknown as Section[]) ?? []).filter((s) => s && typeof s.title === 'string');
      const rest = sections.filter((s) => !special(s));
      const oldGuide = sections.find((s) => s.kind === 'guide');
      const hasPoints = sections.some(isPoints);
      const needGuide = !!f.guide && (opts.force || !oldGuide);
      if (opts.force || !hasPoints || !rest.length || needGuide) {
        const points: Section = { title: 'highlights', kind: 'highlights', body: `<ul>${f.points.map((p: Tri) => `<li>${esc(p[i])}</li>`).join('')}</ul>` };
        const fresh: Section[] = f.sections.map((s) => ({ title: s.title[i], body: clean(toHtml(s.body[i])) }));
        // Précautions : section dédiée (le champ « warning » est réservé à l'avertissement légal Prop 65).
        if (f.warning) fresh.push({ title: PRECAUTIONS[i], body: clean(toHtml(f.warning[i])) });
        const guide = f.guide && needGuide
          ? cleanGuide(JSON.stringify({ cols: f.guide.cols, rows: f.guide.rows.map((r) => ({ label: r.label[i], cells: r.cells })), note: f.guide.note[i] }))
          : null;
        const guideSection: Section[] = guide ? [{ title: f.guide!.title[i], kind: 'guide', body: guide }] : oldGuide ? [oldGuide] : [];
        const next = [points, ...guideSection, ...(opts.force || !rest.length ? fresh : rest)];
        if (JSON.stringify(next) !== JSON.stringify(sections)) data.sections = next as unknown as Prisma.InputJsonValue;
      }
      if (opts.force || !cur.seoTitle) data.seoTitle = f.seoTitle[i];
      if (opts.force || !cur.seoDescription) data.seoDescription = f.seoDescription[i];
      if (!Object.keys(data).length) continue;
      touched = true;
      if (!opts.dry) await db.productTranslation.update({ where: { productId_locale: { productId: en.productId, locale } }, data: { ...data, isAiDraft: false } });
    }
    if (touched) {
      report.updated++;
      if (!opts.dry) await search.refresh(en.productId);
      console.log(`  ${opts.dry ? '·' : '✓'} ${f.slug}`);
    } else report.kept++;
  }
  return report;
}

async function main() {
  const dry = process.argv.includes('--dry-run');
  const force = process.argv.includes('--force');
  const app = await context();
  try {
    const r = await applyFiches(app.get(PrismaService), app.get(SearchService), { dry, force });
    console.log(`${r.updated} fiche(s) ${dry ? 'a completer (rien d\'ecrit : --dry-run)' : 'completee(s)'}, ${r.kept} deja a jour.`);
    if (r.missing.length) console.log(`Produits introuvables (adresse anglaise) : ${r.missing.join(', ')}`);
  } finally { await app.close(); }
}
if (require.main === module) void main().catch((e) => { console.error(e); process.exit(1); });
