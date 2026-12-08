import { ART, ART_KEYS } from './art-data';

const hash = (s: string) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); };

const HINTS: [RegExp, string][] = [
  [/micro.?onde|microwave|microondas|four\b|oven|horno/i, 'microwave'], [/friteuse|air ?fryer|freidora/i, 'airfryer'], [/cafeti[eè]re|caf[eé]|coffee|espresso|cafetera/i, 'coffee'],
  [/bouteille|gourde|isotherme|bottle|thermos|botella/i, 'bottle'],
  [/karit|cream|cr[eè]me|baume|lotion|beurre|butter/i, 'cream'], [/s[eé]rum|huile|oil|visage|face/i, 'serum'], [/rouge|l[eè]vres|lip|maquill/i, 'lipstick'],
  [/parfum|perfume|eau de/i, 'perfume'], [/casserole|marmite|pot|cocotte/i, 'pot'], [/po[eê]le|pan|skillet/i, 'pan'], [/blender|mixeur|robot/i, 'blender'],
  [/bouilloire|kettle|th[eé]i/i, 'kettle'], [/couteau|knife/i, 'knife'], [/s[eè]che|dryer|lisseur|cheveux|hair/i, 'dryer'], [/cadeau|gift|coffret/i, 'gift'],
  [/sac|bag/i, 'bag'], [/b[eé]b[eé]|baby|biberon/i, 'baby'], [/vase|d[eé]co|d[eé]cor/i, 'vase'],
];

export function artKey(name: string, id = ''): string {
  for (const [re, key] of HINTS) if (re.test(name)) return key;
  return ART_KEYS[hash(id || name) % ART_KEYS.length];
}

/** Illustration de secours (jamais vide, même sans photo). */
export function ProductArt({ name, id, className }: { name: string; id?: string; className?: string }) {
  const key = artKey(name, id);
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={className} style={{ width: '100%', height: '100%', display: 'block' }}>
      <ellipse cx="50" cy="90" rx="30" ry="4" fill="#000" opacity=".10" />
      <g dangerouslySetInnerHTML={{ __html: ART[key] }} />
    </svg>
  );
}

const DEPT_ART: Record<string, string> = { sparkles: 'serum', pot: 'pot', plug: 'blender', home: 'vase', bag: 'bag', baby: 'baby', gift: 'gift', tag: 'cream', utensils: 'pot', lamp: 'vase', shirt: 'bag' };

/** Illustration d'un rayon à partir de l'icône choisie dans l'administration. */
export function DeptArt({ icon, size = 44 }: { icon?: string | null; size?: number }) {
  const key = DEPT_ART[icon || ''] || 'gift';
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" width={size} height={size} style={{ display: 'block' }}>
      <g dangerouslySetInnerHTML={{ __html: ART[key] }} />
    </svg>
  );
}

/** Composition d'illustrations pour le bandeau d'accueil. */
export function ART_FOR_HERO() {
  return (
    <svg viewBox="0 0 220 120" width="100%" aria-hidden="true">
      <g transform="translate(0,10) scale(1.1)" dangerouslySetInnerHTML={{ __html: ART.perfume }} />
      <g transform="translate(70,0) scale(1.25)" dangerouslySetInnerHTML={{ __html: ART.serum }} />
      <g transform="translate(135,12) scale(1.05)" dangerouslySetInnerHTML={{ __html: ART.pot }} />
    </svg>
  );
}
