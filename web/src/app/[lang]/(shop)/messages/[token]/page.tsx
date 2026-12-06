'use client';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { get, post } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { Thread, type ThreadMessage } from '@/components/Thread';
import { Icon } from '@/components/Icon';

interface Conv { id: string; subject: string; status: string; messages: ThreadMessage[] }

export default function GuestConversation() {
  const { token } = useParams<{ token: string }>();
  const { t } = useI18n();
  const [c, setC] = useState<Conv | null>(null);
  const [missing, setMissing] = useState(false);
  const load = useCallback(() => get<Conv>(`/conversations/${token}`, undefined, { auth: false }).then(setC).catch(() => setMissing(true)), [token]);
  useEffect(() => { void load(); const id = setInterval(load, 20000); return () => clearInterval(id); }, [load]);
  if (missing) return <div className="container"><div className="empty"><Icon name="chat" size={60} /><h2>{t('error.notFound')}</h2></div></div>;
  if (!c) return <div className="container" style={{ paddingTop: 24 }}><div className="skeleton" style={{ height: 240 }} /></div>;
  return (
    <div className="container" style={{ maxWidth: 760, paddingTop: 24 }}>
      <h1 style={{ marginBottom: 14 }}>{c.subject}</h1>
      <div className="card"><Thread messages={c.messages} onSend={async (message) => { await post(`/conversations/${token}/messages`, { message }, { auth: false }); await load(); }} /></div>
    </div>
  );
}
