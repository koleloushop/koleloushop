'use client';
import type { ReactNode } from 'react';
import { Logo } from './Logo';
import { useBootstrapClient } from './BootstrapContext';

export function AuthCard({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const boot = useBootstrapClient();
  const s = boot.settings.store;
  return (
    <div className="container">
      <div className="auth-wrap">
        <div className="auth-card col" style={{ gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'center' }}><Logo light={s.logoUrl} dark={s.logoDarkUrl} name={s.name} height={44} /></div>
          <div className="center"><h1 style={{ fontSize: '1.5rem' }}>{title}</h1>{subtitle && <p className="muted small" style={{ marginTop: 4 }}>{subtitle}</p>}</div>
          {children}
        </div>
      </div>
    </div>
  );
}

export function CodeInput({ value, onChange, length = 6 }: { value: string; onChange: (v: string) => void; length?: number }) {
  const chars = value.padEnd(length, ' ').split('').slice(0, length);
  const refs: (HTMLInputElement | null)[] = [];
  const setAt = (i: number, ch: string) => {
    const next = value.padEnd(length, ' ').split('');
    next[i] = ch || ' ';
    onChange(next.join('').trimEnd());
  };
  return (
    <div className="otp" onPaste={(e) => { const t = e.clipboardData.getData('text').replace(/\s/g, '').slice(0, length); if (t) { e.preventDefault(); onChange(t); refs[Math.min(t.length, length - 1)]?.focus(); } }}>
      {chars.map((c, i) => (
        <input key={i} ref={(el) => { refs[i] = el; }} inputMode="numeric" autoComplete={i === 0 ? 'one-time-code' : 'off'} maxLength={1} value={c.trim()} aria-label={`${i + 1}`}
          onChange={(e) => { const v = e.target.value.slice(-1); setAt(i, v); if (v && i < length - 1) refs[i + 1]?.focus(); }}
          onKeyDown={(e) => { if (e.key === 'Backspace' && !chars[i].trim() && i > 0) refs[i - 1]?.focus(); }} />
      ))}
    </div>
  );
}
