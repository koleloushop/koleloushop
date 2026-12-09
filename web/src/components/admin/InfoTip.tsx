'use client';
import { Fragment, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { DICT } from '@/lib/dict';
import { useI18n } from '@/lib/i18n';
import { Icon } from '../Icon';
import { Modal } from '../Modal';

/** **gras** et `code` dans une ligne. */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((p, i) => (p.startsWith('**') ? <b key={i}>{p.slice(2, -2)}</b> : p.startsWith('`') ? <code key={i}>{p.slice(1, -1)}</code> : <Fragment key={i}>{p}</Fragment>));
}

/** Texte d'aide très simple : paragraphes, « 1. » étapes numérotées, « - » puces, « > » astuce. */
export function HelpText({ text }: { text: string }) {
  const lines = text.split('\n').filter((l) => l.trim());
  const out: ReactNode[] = [];
  let steps: string[] = []; let bullets: string[] = [];
  const flush = (k: number) => {
    if (steps.length) { out.push(<ol key={`o${k}`} className="help-steps">{steps.map((s, i) => <li key={i}><span>{i + 1}</span><div>{inline(s)}</div></li>)}</ol>); steps = []; }
    if (bullets.length) { out.push(<ul key={`u${k}`} className="help-list">{bullets.map((s, i) => <li key={i}>{inline(s)}</li>)}</ul>); bullets = []; }
  };
  lines.forEach((l, i) => {
    const num = l.match(/^\d+\.\s+(.*)/); const bul = l.match(/^-\s+(.*)/); const tip = l.match(/^>\s+(.*)/);
    if (num) { if (bullets.length) flush(i); steps.push(num[1]); return; }
    if (bul) { if (steps.length) flush(i); bullets.push(bul[1]); return; }
    flush(i);
    out.push(tip ? <div key={i} className="help-tip"><Icon name="sparkles" size={15} /><span>{inline(tip[1])}</span></div> : <p key={i}>{inline(l)}</p>);
  });
  flush(lines.length);
  return <div className="help">{out}</div>;
}

/**
 * Petite icône « i » à placer à côté d'un élément difficile : un clic ouvre une fenêtre
 * qui explique comment s'en servir. Les textes sont dans lib/dict-help.ts (clés help.<sujet>.t / .b).
 */
export function InfoTip({ topic, className = '' }: { topic: string; className?: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  if (!DICT[`help.${topic}.b`]) return null;
  return (
    <>
      <button type="button" className={`info-tip ${className}`} aria-label={t('help.label')} title={t('help.label')} onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen(true); }}>
        <Icon name="info" size={14} stroke={2.4} />
      </button>
      {open && createPortal(<Modal open={open} onClose={() => setOpen(false)} title={<span className="row" style={{ gap: 8 }}><span className="help-ico"><Icon name="info" size={18} /></span>{t(`help.${topic}.t`)}</span>}
        footer={<button type="button" className="btn btn-sm" onClick={() => setOpen(false)}><Icon name="check" size={15} />{t('help.ok')}</button>}>
        <HelpText text={t(`help.${topic}.b`)} />
      </Modal>, document.body)}
    </>
  );
}

/** Libellé de champ avec, si besoin, l'icône d'aide. */
export function Lbl({ children, help, required }: { children: ReactNode; help?: string; required?: boolean }) {
  return <label>{children}{required && ' *'}{help && <InfoTip topic={help} />}</label>;
}
