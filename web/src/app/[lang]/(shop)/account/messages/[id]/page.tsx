'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { get, post } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { Thread, type ThreadMessage } from '@/components/Thread';
import { Icon } from '@/components/Icon';

interface Conv { id: string; subject: string; status: string; messages: ThreadMessage[] }

export default function ConversationPage() {
  const { id } = useParams<{ id: string }>();
  const { t, href } = useI18n();
  const [c, setC] = useState<Conv | null>(null);
  const [missing, setMissing] = useState(false);
  const load = useCallback(() => get<Conv>(`/me/conversations/${id}`).then(setC).catch(() => setMissing(true)), [id]);
  useEffect(() => { void load(); const timer = setInterval(load, 15000); return () => clearInterval(timer); }, [load]);

  if (missing) return <div className="empty card"><Icon name="chat" size={60} /><h2>{t('error.notFound')}</h2><Link className="btn" href={href('/account/messages')}>{t('account.messages')}</Link></div>;
  if (!c) return <div className="skeleton" style={{ height: 260 }} />;
  return (
    <div className="stack">
      <Link href={href('/account/messages')} className="link-btn row small"><Icon name="back" size={16} />{t('account.messages')}</Link>
      <div className="spread"><h1 style={{ fontSize: '1.3rem' }}>{c.subject}</h1><span className={`badge ${c.status === 'closed' ? '' : 'badge-ok'}`}>{t(`acc.msg.status.${c.status}`)}</span></div>
      <div className="card"><Thread messages={c.messages} onSend={async (message) => { await post(`/me/conversations/${id}/messages`, { message }); await load(); }} /></div>
    </div>
  );
}
