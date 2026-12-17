'use client';

import { useState } from 'react';
import { fileUrl } from '@/lib/format';

const DEFAULT_LIGHT = '/brand/logo-horizontal.png';
const DEFAULT_DARK = '/brand/logo-horizontal-dark.png';

/** Une version du logo : si l'adresse enregistrée ne répond plus, on retombe sur le logo livré avec le site. */
function LogoImg({ src, fallback, name, height, cls }: { src: string; fallback: string; name: string; height?: number; cls: string }) {
  const [failed, setFailed] = useState(false);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={failed ? fallback : src} alt={name} className={cls} style={height ? { height } : undefined} onError={() => setFailed(true)} />
  );
}

/** Logo du site : version claire / sombre (le CSS choisit selon le thème). Les adresses viennent des réglages. */
export function Logo({ light, dark, name, height, className }: { light?: string; dark?: string; name: string; height?: number; className?: string }) {
  const extra = className || '';
  return (
    <>
      <LogoImg key={light || 'l'} src={fileUrl(light) || DEFAULT_LIGHT} fallback={DEFAULT_LIGHT} name={name} height={height} cls={`logo-light ${extra}`} />
      <LogoImg key={dark || 'd'} src={fileUrl(dark) || DEFAULT_DARK} fallback={DEFAULT_DARK} name={name} height={height} cls={`logo-dark ${extra}`} />
    </>
  );
}
