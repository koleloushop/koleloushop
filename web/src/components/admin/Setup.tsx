'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { get } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { Icon } from '@/components/Icon';

export interface SetupStep { key: string; label: string; done: boolean }
export interface Setup { done: number; total: number; steps: SetupStep[] }

/**
 * Où régler chaque étape de la mise en route.
 * `server: true` : l'étape se règle dans les variables d'environnement du serveur (pas d'écran).
 */
export const SETUP_LINKS: Record<string, { to?: string; icon: string; server?: boolean }> = {
  address: { to: '/admin/settings#g-store', icon: 'pin' },
  logo: { to: '/admin/settings#g-store', icon: 'image' },
  returns: { to: '/admin/settings#g-returns', icon: 'return' },
  products: { to: '/admin/products/new', icon: 'tag' },
  demo: { to: '/admin/products', icon: 'trash' },
  shipping: { to: '/admin/shipping', icon: 'truck' },
  taxes: { to: '/admin/shipping', icon: 'percent' },
  payments: { to: '/admin/settings#g-payments', icon: 'dollar' },
  mail: { icon: 'mail', server: true },
  push: { icon: 'bell', server: true },
  legal: { to: '/admin/content', icon: 'list' },
  '2fa': { to: '/account/security', icon: 'shield' },
};

/* Petit cache partagé : le tableau de bord, le menu et les réglages lisent la même réponse. */
let cache: { at: number; data: Setup } | null = null;
let pending: Promise<Setup> | null = null;
const listeners = new Set<(s: Setup) => void>();

function fetchSetup(force = false): Promise<Setup> {
  if (!force && cache && Date.now() - cache.at < 60_000) return Promise.resolve(cache.data);
  if (!force && pending) return pending;
  pending = get<Setup>('/admin/setup')
    .then((data) => { cache = { at: Date.now(), data }; listeners.forEach((l) => l(data)); return data; })
    .finally(() => { pending = null; });
  return pending;
}

/** Relit l'état de la mise en route (à appeler après un enregistrement dans les réglages). */
export const refreshSetup = () => fetchSetup(true).catch(() => undefined);

/** État de la mise en route, seulement pour les personnes qui gèrent les réglages. */
export function useSetup() {
  const { can } = useSession();
  const allowed = can('settings.manage');
  const [setup, setSetup] = useState<Setup | null>(cache?.data ?? null);
  useEffect(() => {
    if (!allowed) return;
    listeners.add(setSetup);
    void fetchSetup().then(setSetup).catch(() => undefined);
    return () => { listeners.delete(setSetup); };
  }, [allowed]);
  return allowed ? setup : null;
}

/** Libellé traduit d'une étape (le serveur renvoie un libellé français par défaut). */
export function useStepLabel() {
  const { t } = useI18n();
  return (s: SetupStep) => { const k = `adm.setup.k.${s.key}`; const v = t(k); return v === k ? s.label : v; };
}

/** Anneau de progression. */
export function SetupRing({ done, total, size = 26 }: { done: number; total: number; size?: number }) {
  const r = (size - 4) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg className="setup-ring" width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} className="setup-ring-bg" />
      <circle cx={size / 2} cy={size / 2} r={r} className="setup-ring-fg" strokeDasharray={c} strokeDashoffset={c * (1 - done / Math.max(1, total))} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
    </svg>
  );
}

/** Pastille de rappel discrète pour le tableau de bord : « 7 à régler ». */
export function SetupPill() {
  const { t, href } = useI18n();
  const setup = useSetup();
  if (!setup || setup.done >= setup.total) return null;
  const left = setup.total - setup.done;
  return (
    <Link href={`${href('/admin/settings')}#setup`} className="setup-pill" title={t('adm.setup.title')}>
      <SetupRing done={setup.done} total={setup.total} size={22} />
      <span>{t('adm.setup.left', { n: left })}</span>
      <Icon name="chev" size={14} />
    </Link>
  );
}

/** Carte complète de la mise en route, en tête des réglages : chaque étape mène à l'écran où la régler. */
export function SetupCard() {
  const { t, href } = useI18n();
  const setup = useSetup();
  const label = useStepLabel();
  const [showDone, setShowDone] = useState(false);
  if (!setup || setup.done >= setup.total) return null;
  const todo = setup.steps.filter((s) => !s.done);
  const done = setup.steps.filter((s) => s.done);

  const row = (s: SetupStep) => {
    const l = SETUP_LINKS[s.key] || { icon: 'gear' };
    const inner = (
      <>
        <span className={`setup-ico ${s.done ? 'ok' : ''}`}><Icon name={s.done ? 'check' : l.icon} size={16} /></span>
        <span className="setup-txt">{label(s)}</span>
        {!s.done && (l.server ? <span className="badge">{t('adm.setup.server')}</span> : <span className="setup-go">{t('adm.setup.fix')}<Icon name="chev" size={14} /></span>)}
      </>
    );
    return !s.done && l.to
      ? <Link key={s.key} href={withHash(href, l.to)} className="setup-row" onClick={() => jump(l.to!)}>{inner}</Link>
      : <div key={s.key} className={`setup-row ${s.done ? 'done' : ''}`}>{inner}</div>;
  };

  return (
    <div id="setup" className="card setup-card rise" style={{ scrollMarginTop: 80 }}>
      <div className="setup-head">
        <SetupRing done={setup.done} total={setup.total} size={46} />
        <div style={{ minWidth: 0 }}>
          <b>{t('adm.setup.title')}</b>
          <p className="muted xs">{t('adm.setup.sub', { n: todo.length })}</p>
        </div>
        <b className="setup-count">{setup.done}/{setup.total}</b>
      </div>
      <div className="setup-list">{todo.map(row)}</div>
      {done.length > 0 && (
        <>
          <button type="button" className="setup-toggle" onClick={() => setShowDone((v) => !v)} aria-expanded={showDone}>
            <Icon name={showDone ? 'up' : 'down'} size={14} />{t('adm.setup.showDone', { n: done.length })}
          </button>
          {showDone && <div className="setup-list">{done.map(row)}</div>}
        </>
      )}
    </div>
  );
}

/** Ajoute la langue au chemin en gardant l'ancre (#g-store...). */
function withHash(href: (p: string) => string, to: string) {
  const [path, hash] = to.split('#');
  return href(path) + (hash ? `#${hash}` : '');
}

/** Sur la même page, fait défiler jusqu'à la fiche visée au lieu de recharger. */
function jump(to: string) {
  const id = to.split('#')[1];
  if (!id) return;
  setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
}
