'use client';
import { useEffect, useRef } from 'react';
import { Icon } from '../Icon';

/** Éditeur de texte enrichi léger (gras, italique, liste, lien) qui produit du HTML. */
export function RichText({ value, onChange, minHeight = 120 }: { value: string; onChange: (html: string) => void; minHeight?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (ref.current && ref.current.innerHTML !== value) ref.current.innerHTML = value || ''; }, [value]);
  const cmd = (c: string, arg?: string) => { ref.current?.focus(); document.execCommand(c, false, arg); onChange(ref.current?.innerHTML || ''); };
  return (
    <div className="adm-rich">
      <div className="adm-rich-bar">
        <button type="button" className="btn btn-icon btn-sm btn-ghost" onClick={() => cmd('bold')} aria-label="Bold"><b>B</b></button>
        <button type="button" className="btn btn-icon btn-sm btn-ghost" onClick={() => cmd('italic')} aria-label="Italic"><i>I</i></button>
        <button type="button" className="btn btn-icon btn-sm btn-ghost" onClick={() => cmd('insertUnorderedList')} aria-label="List"><Icon name="list" size={15} /></button>
        <button type="button" className="btn btn-icon btn-sm btn-ghost" onClick={() => { const u = window.prompt('URL', 'https://'); if (u) cmd('createLink', u); }} aria-label="Link"><Icon name="external" size={14} /></button>
        <button type="button" className="btn btn-icon btn-sm btn-ghost" onClick={() => cmd('removeFormat')} aria-label="Clear"><Icon name="x" size={14} /></button>
      </div>
      <div ref={ref} className="adm-rich-body" contentEditable suppressContentEditableWarning style={{ minHeight }} onInput={() => onChange(ref.current?.innerHTML || '')} onBlur={() => onChange(ref.current?.innerHTML || '')} />
    </div>
  );
}
