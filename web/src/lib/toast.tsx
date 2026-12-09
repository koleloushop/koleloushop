'use client';
import Link from 'next/link';
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { Icon } from '@/components/Icon';

type Kind = 'ok' | 'error' | 'info';
/** Toast enrichi : titre + texte + bouton d'action (ex. « Paiement accepté » · « Voir ma commande »). */
export interface RichToast { kind?: Kind; title: string; text?: string; action?: { label: string; href: string }; duration?: number }
interface Toast extends RichToast { id: number; kind: Kind; duration: number }
interface ToastCtx {
  push: (text: string, kind?: Kind) => void;
  ok: (t: string) => void;
  error: (t: string) => void;
  rich: (t: RichToast) => void;
}
const Ctx = createContext<ToastCtx | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const seq = useRef(0);
  const close = useCallback((id: number) => setItems((l) => l.filter((x) => x.id !== id)), []);
  const add = useCallback((t: RichToast) => {
    const id = ++seq.current;
    const kind = t.kind || 'info';
    const duration = t.duration ?? (t.text || t.action ? 6000 : kind === 'error' ? 6000 : 3500);
    setItems((l) => [...l.slice(-2), { ...t, id, kind, duration }]);
    setTimeout(() => close(id), duration);
  }, [close]);
  const push = useCallback((text: string, kind: Kind = 'info') => add({ title: text, kind }), [add]);
  const value = useMemo(() => ({ push, ok: (t: string) => push(t, 'ok'), error: (t: string) => push(t, 'error'), rich: add }), [push, add]);
  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map((t) => {
          const rich = !!(t.text || t.action);
          return (
            <div key={t.id} className={`toast toast-${t.kind}${rich ? ' toast-rich' : ''}`} style={{ ['--toast-ms' as string]: `${t.duration}ms` }}>
              <span className="toast-ic"><Icon name={t.kind === 'ok' ? 'check' : t.kind === 'error' ? 'alert' : 'bell'} size={rich ? 20 : 18} stroke={rich ? 2.6 : undefined} /></span>
              <span className="toast-body">
                <span className="toast-title">{t.title}</span>
                {t.text && <span className="toast-text">{t.text}</span>}
              </span>
              {t.action && <Link className="toast-act" href={t.action.href} onClick={() => close(t.id)}>{t.action.label}</Link>}
              {rich && <button className="toast-x" onClick={() => close(t.id)} aria-label="×"><Icon name="x" size={15} /></button>}
              {rich && <span className="toast-bar" aria-hidden />}
            </div>
          );
        })}
      </div>
    </Ctx.Provider>
  );
}

export function useToast(): ToastCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('ToastProvider manquant');
  return v;
}
