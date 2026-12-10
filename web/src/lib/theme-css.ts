import type { Theme, ThemeTokens } from './types';

const vars = (t: ThemeTokens) =>
  `--bg:${t.bg};--surface:${t.surface};--text:${t.text};--muted:${t.textMuted};--border:${t.border};--primary:${t.primary};--on-primary:${t.onPrimary};--accent:${t.accent};--tint:${t.tint};--gold:${t.gold};`;

const safe = (v: string) => (/^#[0-9a-fA-F]{3,8}$/.test(v) ? v : '#000000');
const clean = (t: ThemeTokens): ThemeTokens => Object.fromEntries(Object.entries(t).map(([k, v]) => [k, safe(String(v))])) as unknown as ThemeTokens;

/** Les couleurs viennent du backend (Administration → Apparence) : rien n'est écrit en dur dans le site. */
export function themeCss(theme: Theme): string {
  const radius = Math.max(0, Math.min(32, Number(theme.radius) || 16));
  // « Inter » = ancienne police par défaut : elle est remplacée par Plus Jakarta Sans (police chargée du site)
  const raw = String(theme.font || '').replace(/[^a-zA-Z0-9 -]/g, '');
  const font = !raw || raw === 'Inter' ? 'Plus Jakarta Sans' : raw;
  return `:root{${vars(clean(theme.light))}--radius:${radius}px;--radius-sm:${Math.round(radius * 0.65)}px;--radius-lg:${Math.round(radius * 1.5)}px;${font !== 'Plus Jakarta Sans' ? `--font:'${font}','Plus Jakarta Sans Variable',system-ui,sans-serif;` : ''}}[data-theme='dark']{${vars(clean(theme.dark))}}`;
}
