'use client';
import { useState } from 'react';
import { Icon } from './Icon';

interface Faq { id: string; topic: string; question: string; answer: string }

export function FaqList({ items }: { items: Faq[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const topics = [...new Set(items.map((i) => i.topic))];
  const [topic, setTopic] = useState<string>('');
  const shown = topic ? items.filter((i) => i.topic === topic) : items;
  return (
    <>
      {topics.length > 1 && <div className="chips" style={{ marginBottom: 12 }}><button className={`chip ${topic === '' ? 'active' : ''}`} onClick={() => setTopic('')}>•</button>{topics.map((x) => <button key={x} className={`chip ${topic === x ? 'active' : ''}`} onClick={() => setTopic(x)}>{x}</button>)}</div>}
      {shown.map((f) => (
        <div className="faq-item rise" key={f.id}>
          <button aria-expanded={open === f.id} onClick={() => setOpen(open === f.id ? null : f.id)}>{f.question}<Icon name={open === f.id ? 'up' : 'down'} size={18} /></button>
          {open === f.id && <div className="a rich" dangerouslySetInnerHTML={{ __html: f.answer }} />}
        </div>
      ))}
    </>
  );
}
