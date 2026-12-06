/** La remise la plus forte parmi les seuils atteints. Un produit perime n'est pas brade : il doit etre retire. */
export function clearanceFor(expiresAt: Date | null, rules: { days: number; pct: number }[], now = new Date()): number {
  if (!expiresAt) return 0;
  const left = (expiresAt.getTime() - now.getTime()) / 86_400_000;
  if (left <= 0) return 0;
  return Math.max(0, ...rules.filter((r) => left <= r.days).map((r) => Math.min(90, r.pct)));
}
