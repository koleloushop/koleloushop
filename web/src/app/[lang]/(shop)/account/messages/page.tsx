'use client';
import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { get, post, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/lib/toast';
import { Icon } from '@/components/Icon';
import { Modal } from '@/components/Modal';

interface Conv { id: string; subject: string; status: string; lastMessageAt: string; messages: { body: string; fromStaff: boolean; createdAt: string }[] }

function Inner() {
  const { t, href, ago } = useI18n();
  const toast = useToast();
  const router = useRouter();
  const orderParam = useSearchParams().get('order') || '';
  const [rows, setRows] = useState<Conv[] | null>(null);
  const [open, setOpen] = useState(!!orderParam);
  const [subject, setSubject] = useState(orderParam ? t('acc.msg.aboutOrder', { number: orderParam }) : '');
  const [message, setMessage] = useState('');
  const [orderNumber, setOrderNumber] = useState(orderParam);
  const [busy, setBusy] = useState(false);

  useEffect(() => { void get<Conv[]>('/me/conversations').then(setRows).catch(() => setRows([])); }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const c = await post<{ id: string }>('/me/conversations', { subject: subject.trim(), message: message.trim(), orderNumber: orderNumber.trim() || undefined });
      toast.ok(t('acc.msg.sent'));
      router.push(href(`/account/messages/${c.id}`));
    } catch (err) { toast.error(errorText(err)); } finally { setBusy(false); }
  };

  return (
    <div className="stack">
      <div className="spread"><h1>{t('account.messages')}</h1><button className="btn btn-sm" onClick={() => setOpen(true)}><Icon name="plus" size={16} />{t('acc.msg.new')}</button></div>
      {!rows ? <div className="skeleton" style={{ height: 120 }} /> : rows.length === 0 ? (
        <div className="empty card"><Icon name="chat" size={60} /><h3>{t('acc.msg.empty')}</h3><p>{t('acc.msg.emptyText')}</p><button className="btn" onClick={() => setOpen(true)}>{t('acc.msg.new')}</button></div>
      ) : rows.map((c, i) => {
        const last = c.messages[0];
        return (
          <Link key={c.id} href={href(`/account/messages/${c.id}`)} className="card lift rise row" style={{ animationDelay: `${i * 40}ms`, alignItems: 'flex-start' }}>
            <span className="fiche-icon"><Icon name="chat" size={20} /></span>
            <div className="grow" style={{ minWidth: 0 }}>
              <div className="spread"><b className="truncate">{c.subject}</b><span className="muted xs nowrap">{ago(c.lastMessageAt)}</span></div>
              {last && <div className="muted small truncate">{last.fromStaff ? `${t('acc.msg.team')} : ` : ''}{last.body}</div>}
            </div>
            {last?.fromStaff && <span className="acc-badge">•</span>}
          </Link>
        );
      })}
      <Modal open={open} onClose={() => setOpen(false)} title={t('acc.msg.new')}>
        <form className="stack" onSubmit={create}>
          <div className="field"><label>{t('acc.msg.subject')}</label><input className="input" value={subject} onChange={(e) => setSubject(e.target.value)} required minLength={3} maxLength={160} /></div>
          <div className="field"><label>{t('acc.msg.order')} <span className="muted">({t('common.optional')})</span></label><input className="input" value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} placeholder="KLS-…" maxLength={30} /></div>
          <div className="field"><label>{t('acc.msg.message')}</label><textarea className="textarea" rows={5} value={message} onChange={(e) => setMessage(e.target.value)} required minLength={5} maxLength={4000} /></div>
          <button className="btn btn-block" disabled={busy}>{busy ? <span className="spinner" /> : t('acc.msg.send')}</button>
        </form>
      </Modal>
    </div>
  );
}
export default function MessagesPage() { return <Suspense fallback={<div className="skeleton" style={{ height: 160 }} />}><Inner /></Suspense>; }
