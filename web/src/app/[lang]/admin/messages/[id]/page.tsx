'use client';
import { use, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { api, errorText, get, patch, post } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/lib/toast';
import { pick } from '@/lib/admin';
import { Icon } from '@/components/Icon';
import { PageHead, StatusBadge } from '@/components/admin/ui';

interface Msg { id: string; fromStaff: boolean; body: string; attachments: string[]; createdAt: string }
interface Conv { id: string; userId: string | null; name: string; email: string; subject: string; orderNumber: string | null; status: string; messages: Msg[] }
interface Canned { id: string; title: string; body: Record<string, string> }

function Photo({ convId, mediaId }: { convId: string; mediaId: string }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let url: string | null = null; let dead = false;
    (async () => { try { const r = await api<Response>(`/admin/messages/${convId}/photos/${mediaId}`, { raw: true }); const b = await r.blob(); url = URL.createObjectURL(b); if (!dead) setSrc(url); } catch { /* photo indisponible */ } })();
    return () => { dead = true; if (url) URL.revokeObjectURL(url); };
  }, [convId, mediaId]);
  return src ? <a href={src} target="_blank" rel="noreferrer">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={src} alt="" style={{ width: 120, height: 120, objectFit: 'cover', borderRadius: 12 }} /></a> : <span className="skeleton" style={{ width: 120, height: 120, borderRadius: 12 }} />;
}

export default function MessageDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { t, locale, dateTime, href } = useI18n();
  const toast = useToast();
  const [c, setC] = useState<Conv | null>(null);
  const [canned, setCanned] = useState<Canned[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const load = useCallback(() => { get<Conv>(`/admin/messages/${id}`).then(setC).catch((e) => toast.error(errorText(e))); }, [id, toast]);
  useEffect(() => { load(); get<Canned[]>('/admin/messages/canned').then(setCanned).catch(() => undefined); }, [load]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [c?.messages.length]);
  const send = async (e: React.FormEvent) => {
    e.preventDefault(); if (!text.trim()) return; setBusy(true);
    try { await post(`/admin/messages/${id}/reply`, { message: text.trim() }); setText(''); load(); toast.ok(t('adm.messages.sent')); } catch (err) { toast.error(errorText(err)); }
    setBusy(false);
  };
  const setStatus = async (status: string) => { try { await patch(`/admin/messages/${id}`, { status }); load(); } catch (e) { toast.error(errorText(e)); } };
  if (!c) return <div className="skeleton" style={{ height: 320, borderRadius: 20 }} />;
  return (
    <div className="stack">
      <PageHead back={<Link href={href('/admin/messages')} className="btn btn-ghost btn-sm" style={{ alignSelf: 'flex-start' }}><Icon name="back" size={16} />{t('adm.n.messages')}</Link>}
        title={c.subject} sub={<>{c.name} · {c.email}{c.orderNumber ? ` · ${c.orderNumber}` : ''}</>}
        actions={<><StatusBadge status={c.status} />{c.status !== 'closed' ? <button className="btn btn-sm btn-soft" onClick={() => setStatus('closed')}><Icon name="check" size={16} />{t('adm.messages.close')}</button> : <button className="btn btn-sm btn-soft" onClick={() => setStatus('open')}>{t('adm.messages.reopen')}</button>}</>} />
      <div className="stack" style={{ gap: 10 }}>
        {c.messages.map((m) => (
          <div key={m.id} style={{ display: 'flex', justifyContent: m.fromStaff ? 'flex-end' : 'flex-start' }}>
            <div style={{ maxWidth: 'min(560px, 88%)', padding: '12px 16px', borderRadius: 20, borderBottomRightRadius: m.fromStaff ? 6 : 20, borderBottomLeftRadius: m.fromStaff ? 20 : 6, background: m.fromStaff ? 'var(--primary)' : 'var(--surface)', color: m.fromStaff ? '#fff' : 'inherit', animation: 'fade-up .3s var(--ease) both' }}>
              <p style={{ margin: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{m.body}</p>
              {m.attachments?.length > 0 && <div className="row-wrap" style={{ marginTop: 8 }}>{m.attachments.map((a) => <Photo key={a} convId={id} mediaId={a} />)}</div>}
              <span className="xs" style={{ display: 'block', marginTop: 4, opacity: .7 }}>{m.fromStaff ? t('adm.messages.team') : c.name} · {dateTime(m.createdAt)}</span>
            </div>
          </div>
        ))}
        <div ref={end} />
      </div>
      <form className="card stack" style={{ padding: 14, position: 'sticky', bottom: 8 }} onSubmit={send}>
        {canned.length > 0 && <div className="chips">{canned.map((x) => <button type="button" key={x.id} className="chip" onClick={() => setText(pick(x.body, locale) || '')}><Icon name="chat" size={14} />{x.title}</button>)}</div>}
        <textarea className="textarea" rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder={t('adm.messages.reply')} />
        <button className="btn" disabled={busy || !text.trim()}>{busy ? <span className="spinner" /> : <><Icon name="mail" size={18} />{t('adm.messages.send')}</>}</button>
      </form>
    </div>
  );
}
