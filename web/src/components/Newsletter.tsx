'use client';
import { useState } from 'react';
import { post, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/lib/toast';

export function Newsletter() {
  const { t } = useI18n();
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await post('/newsletter', { email }, { auth: false });
      toast.ok(t('newsletter.done'));
      setEmail('');
    } catch (err) { toast.error(errorText(err)); } finally { setBusy(false); }
  };
  return (
    <form className="newsletter" onSubmit={submit}>
      <input className="input" type="email" required placeholder={t('auth.email')} value={email} onChange={(e) => setEmail(e.target.value)} aria-label={t('auth.email')} />
      <button className="btn" disabled={busy}>{busy ? <span className="spinner" /> : t('footer.subscribe')}</button>
    </form>
  );
}
