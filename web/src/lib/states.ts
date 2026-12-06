'use client';
import { useEffect, useState } from 'react';
import { get } from './api';

let cache: { code: string; name: string }[] | null = null;

/** Liste des États américains (fournie par le backend, jamais écrite en dur). */
export function useStates() {
  const [states, setStates] = useState<{ code: string; name: string }[]>(cache || []);
  useEffect(() => {
    if (cache) return;
    let alive = true;
    void get<{ code: string; name: string }[]>('/shipping/states', undefined, { auth: false }).then((s) => { cache = s; if (alive) setStates(s); }).catch(() => undefined);
    return () => { alive = false; };
  }, []);
  return states;
}
