'use client';
import { useEffect, useRef } from 'react';

/**
 * Place la puce active (sous-rayon en cours) bien en vue dans la rangée défilante,
 * sans faire bouger la page verticalement.
 */
export function ActiveChip({ selector = '.chip.active' }: { selector?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const row = ref.current?.parentElement;
    const chip = row?.querySelector<HTMLElement>(selector);
    if (!row || !chip) return;
    const left = chip.offsetLeft - row.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2;
    row.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
  }, [selector]);
  return <span ref={ref} hidden />;
}
