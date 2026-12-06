'use client';
import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { Icon } from './Icon';

const FLAG: Record<string, string> = { fr: 'FR', en: 'EN', es: 'ES' };

export function LangMenu({ align = 'right' }: { align?: 'right' | 'left' }) {
  const { locale, languages, switchLocale } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const out = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', out);
    return () => document.removeEventListener('mousedown', out);
  }, []);
  return (
    <div ref={ref} className="langsw" style={{ position: 'relative' }}>
      <button className="hbtn" aria-haspopup="menu" aria-expanded={open} aria-label="Language" onClick={() => setOpen((v) => !v)} style={{ width: 'auto', padding: '0 10px', gap: 4, display: 'flex', alignItems: 'center', fontWeight: 800, fontSize: '.8rem' }}>
        <Icon name="globe" size={20} />{FLAG[locale] || locale.toUpperCase()}
      </button>
      {open && (
        <div className="menu-pop" role="menu" style={align === 'left' ? { left: 0, right: 'auto' } : undefined}>
          {languages.map((l) => (
            <button key={l.code} role="menuitem" className={l.code === locale ? 'on' : ''} onClick={() => { setOpen(false); switchLocale(l.code); }}>
              <span className="badge" style={{ minWidth: 34, justifyContent: 'center' }}>{FLAG[l.code] || l.code.toUpperCase()}</span>{l.name}
              {l.code === locale && <Icon name="check" size={16} style={{ marginLeft: 'auto' }} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
