const key = (d: Date) => d.toISOString().slice(0, 10);

function nth(year: number, month: number, weekday: number, n: number) {
  const first = new Date(Date.UTC(year, month, 1)).getUTCDay();
  return new Date(Date.UTC(year, month, 1 + ((weekday - first + 7) % 7) + (n - 1) * 7));
}

function last(year: number, month: number, weekday: number) {
  const end = new Date(Date.UTC(year, month + 1, 0));
  return new Date(Date.UTC(year, month, end.getUTCDate() - ((end.getUTCDay() - weekday + 7) % 7)));
}

/** Jours feries federaux americains (avec report au vendredi ou au lundi). */
export function usHolidays(year: number): Set<string> {
  const fixed = [[0, 1], [5, 19], [6, 4], [10, 11], [11, 25]].map(([m, d]) => {
    const date = new Date(Date.UTC(year, m, d));
    const day = date.getUTCDay();
    if (day === 6) date.setUTCDate(date.getUTCDate() - 1);
    if (day === 0) date.setUTCDate(date.getUTCDate() + 1);
    return date;
  });
  const moving = [nth(year, 0, 1, 3), nth(year, 1, 1, 3), last(year, 4, 1), nth(year, 8, 1, 1), nth(year, 9, 1, 2), nth(year, 10, 4, 4)];
  return new Set([...fixed, ...moving].map(key));
}

export function addBusinessDays(from: Date, days: number): Date {
  const d = new Date(from);
  let left = days;
  while (left > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    const weekend = d.getUTCDay() === 0 || d.getUTCDay() === 6;
    if (!weekend && !usHolidays(d.getUTCFullYear()).has(key(d))) left--;
  }
  return d;
}
