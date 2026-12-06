'use client';
import { createContext, useContext, type ReactNode } from 'react';
import type { Bootstrap } from '@/lib/types';

const Ctx = createContext<Bootstrap | null>(null);

/** Réglages publics du backend (adresse du site, paiements, fonctionnalités…) disponibles côté navigateur. */
export function BootstrapProvider({ boot, children }: { boot: Bootstrap; children: ReactNode }) {
  return <Ctx.Provider value={boot}>{children}</Ctx.Provider>;
}

export function useBootstrapClient(): Bootstrap {
  const v = useContext(Ctx);
  if (!v) throw new Error('BootstrapProvider manquant');
  return v;
}
