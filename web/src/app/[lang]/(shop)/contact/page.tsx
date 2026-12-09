'use client';
import Link from 'next/link';
import { useState } from 'react';
import { post, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { useBootstrapClient } from '@/components/BootstrapContext';
import { Icon } from '@/components/Icon';

export default function ContactPage() {
  const { t, href } = useI18n();
  const { user } = useSession();
  const boot = useBootstrapClient();
  const [f, setF] = useState({ name: '', email: '', subject: '', orderNumber: '', message: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [token, setToken] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  const name = f.name || (user ? `${user.firstName} ${user.lastName}` : '');
  const email = f.email || user?.email || '';
  const s = boot.settings.store;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const r = await post<{ token: string }>('/contact', { name, email, subject: f.subject, message: f.message, orderNumber: f.orderNumber || undefined }, { auth: false });
      setToken(r.token);
    } catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  };

  return (
    <div className="container" style={{ maxWidth: 900, paddingTop: 28 }}>
      <h1 style={{ marginBottom: 6 }}>{t('nav.contact')}</h1>
      <p className="muted" style={{ marginBottom: 18 }}>{t('contact.intro')}</p>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
        {token ? (
          <div className="card center col" style={{ alignItems: 'center', gridColumn: '1 / -1' }}>
            <div className="success-anim"><Icon name="check" size={44} stroke={2.4} /></div>
            <h2>{t('contact.sent')}</h2><p className="muted">{t('contact.sentText')}</p>
            <Link className="btn" href={href(`/messages/${token}`)}>{t('contact.follow')}</Link>
          </div>
        ) : (
          <>
            <form className="card col" onSubmit={submit}>
              <div className="form-grid cols-2">
                <div className="field"><label>{t('contact.name')}</label><input className="input" required value={name} onChange={set('name')} autoComplete="name" /></div>
                <div className="field"><label>{t('auth.email')}</label><input className="input" type="email" required value={email} onChange={set('email')} autoComplete="email" /></div>
                <div className="field"><label>{t('contact.subject')}</label><input className="input" required minLength={2} value={f.subject} onChange={set('subject')} /></div>
                <div className="field"><label>{t('contact.orderNumber')}</label><input className="input" value={f.orderNumber} onChange={set('orderNumber')} placeholder="KL-1001" /></div>
                <div className="field span-2"><label>{t('contact.message')}</label><textarea className="textarea" required minLength={2} value={f.message} onChange={set('message')} /></div>
              </div>
              {error && <div className="alert alert-danger"><Icon name="alert" size={18} />{error}</div>}
              <button className="btn btn-lg" disabled={busy}>{busy ? <span className="spinner" /> : t('messages.send')}</button>
            </form>
            <div className="card col">
              <div className="card-title"><Icon name="store" size={18} />{s.name}</div>
              {s.email && <a className="row" href={`mailto:${s.email}`}><Icon name="mail" size={18} />{s.email}</a>}
              {s.postalAddress && <a className="row" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.postalAddress)}`} target="_blank" rel="noopener noreferrer"><Icon name="pin" size={18} />{s.postalAddress}</a>}
              {s.phone && <a className="row" href={`tel:${s.phone.replace(/[^+\d]/g, '')}`}><Icon name="phone" size={18} />{s.phone}</a>}
              <hr />
              <Link className="row" href={href('/faq')}><Icon name="info" size={18} />{t('nav.faq')}</Link>
              <Link className="row" href={href('/track')}><Icon name="truck" size={18} />{t('track.title')}</Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
