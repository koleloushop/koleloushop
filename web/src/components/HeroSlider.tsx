'use client';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Icon } from './Icon';

/** `focus` : partie de la photo à garder visible sur mobile (CSS object-position, ex. '50% 80%' pour un visage bas). */
export interface Slide { eyebrow: string; title: string; text: string; button: string; href: string; image: string; mobile?: string; focus?: string; tone?: 'dark' | 'light' }

const DURATION = 6500;

/**
 * Grand bandeau photo de l'accueil : défilement automatique (pause au survol),
 * glissement au doigt sur mobile, flèches sur ordinateur, barre de progression animée.
 * Sur mobile, la photo est en haut et le texte dans un panneau dessous : il ne couvre jamais un visage.
 */
export function HeroSlider({ slides, labels }: { slides: Slide[]; labels: { prev: string; next: string; go: string } }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const start = useRef<number | null>(null);
  const n = slides.length;
  const go = useCallback((k: number) => setI(((k % n) + n) % n), [n]);

  useEffect(() => {
    if (paused || n < 2) return;
    const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    const id = window.setTimeout(() => go(i + 1), DURATION);
    return () => window.clearTimeout(id);
  }, [i, paused, n, go]);

  const down = (x: number) => { start.current = x; };
  const up = (x: number) => {
    if (start.current === null) return;
    const d = x - start.current;
    start.current = null;
    if (Math.abs(d) > 45) go(d < 0 ? i + 1 : i - 1);
  };

  return (
    <section
      className="hslider rise"
      aria-roledescription="carousel"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => down(e.touches[0].clientX)} onTouchEnd={(e) => up(e.changedTouches[0].clientX)}
      onKeyDown={(e) => { if (e.key === 'ArrowRight') go(i + 1); if (e.key === 'ArrowLeft') go(i - 1); }}
    >
      {slides.map((s, k) => (
        <div key={k} className={`hslide ${k === i ? 'on' : ''} ${s.tone === 'light' ? 'light' : ''}`} style={s.focus ? { ['--focus' as string]: s.focus } : undefined} aria-hidden={k !== i} role="group" aria-label={`${k + 1} / ${n}`}>
          <picture>
            {s.mobile && <source media="(max-width: 899px)" srcSet={s.mobile} />}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.image} alt="" loading={k === 0 ? 'eager' : 'lazy'} fetchPriority={k === 0 ? 'high' : 'auto'} decoding="async" />
          </picture>
          <div className="hslide-shade" />
          <div className="hslide-body">
            {s.eyebrow && <span className="hslide-eyebrow">{s.eyebrow}</span>}
            {k === 0 ? <h1 className="hslide-title">{s.title}</h1> : <h2 className="hslide-title">{s.title}</h2>}
            {s.text && <p className="hslide-text">{s.text}</p>}
            <Link href={s.href} className="btn btn-lg hslide-btn" tabIndex={k === i ? 0 : -1}>{s.button}<Icon name="chev" size={18} /></Link>
          </div>
        </div>
      ))}

      {n > 1 && (
        <>
          <button className="hslider-arrow prev hide-mobile" onClick={() => go(i - 1)} aria-label={labels.prev}><Icon name="back" size={20} /></button>
          <button className="hslider-arrow next hide-mobile" onClick={() => go(i + 1)} aria-label={labels.next}><Icon name="chev" size={20} /></button>
          <div className="hslider-dots">
            {slides.map((_, k) => (
              <button key={k} className={`hdot ${k === i ? 'on' : ''} ${paused ? 'paused' : ''}`} onClick={() => go(k)} aria-label={`${labels.go} ${k + 1}`} aria-current={k === i}>
                <i style={{ animationDuration: `${DURATION}ms` }} />
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
