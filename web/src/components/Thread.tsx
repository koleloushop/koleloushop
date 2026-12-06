'use client';
import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { Icon } from './Icon';

export interface ThreadMessage { id: string; fromStaff: boolean; body: string; createdAt: string; attachments?: unknown[] }

/** Fil de discussion façon messagerie (bulles) avec zone de réponse. */
export function Thread({ messages, onSend, placeholder, staffView, extra, disabled }: {
  messages: ThreadMessage[]; onSend: (text: string) => Promise<void>; placeholder?: string; staffView?: boolean; extra?: React.ReactNode; disabled?: boolean;
}) {
  const { t, dateTime } = useI18n();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [messages.length]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim().length < 2) return;
    setBusy(true);
    try { await onSend(text.trim()); setText(''); } finally { setBusy(false); }
  };
  return (
    <div className="thread">
      <div className="bubbles" aria-live="polite">
        {messages.map((m) => {
          const mine = staffView ? m.fromStaff : !m.fromStaff;
          return (
            <div key={m.id} className={`bubble ${mine ? 'mine' : 'theirs'} pop-in`}>
              <div style={{ whiteSpace: 'pre-wrap' }}>{m.body}</div>
              <div className="when">{dateTime(m.createdAt)}</div>
            </div>
          );
        })}
        <div ref={end} />
      </div>
      {extra}
      {!disabled && (
        <form className="composer" onSubmit={submit}>
          <textarea className="textarea" rows={2} placeholder={placeholder || t('messages.write')} value={text} onChange={(e) => setText(e.target.value)} maxLength={4000} />
          <button className="btn btn-icon" disabled={busy || text.trim().length < 2} aria-label={t('messages.send')}>{busy ? <span className="spinner" /> : <Icon name="chev" size={20} stroke={2.4} />}</button>
        </form>
      )}
    </div>
  );
}
