import { fileUrl } from '@/lib/format';

/** Logo du site : version claire / sombre (le CSS choisit selon le thème). Les adresses viennent des réglages. */
export function Logo({ light, dark, name, height, className }: { light?: string; dark?: string; name: string; height?: number; className?: string }) {
  const a = fileUrl(light) || '/brand/logo-horizontal.png';
  const b = fileUrl(dark) || '/brand/logo-horizontal-dark.png';
  const style = height ? { height } : undefined;
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={a} alt={name} className={`logo-light ${className || ''}`} style={style} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={b} alt={name} className={`logo-dark ${className || ''}`} style={style} />
    </>
  );
}
