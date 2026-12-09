'use client';
import { useCallback, useEffect, useState } from 'react';
import { get, post, put, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { contentLocales, translateRecords } from '@/lib/content-locale';
import { TranslationsToggle } from '@/components/admin/form';
import { useToast } from '@/lib/toast';
import { useSession } from '@/lib/session';
import { useAdminList } from '@/lib/admin';
import { Icon } from '@/components/Icon';
import { InfoTip } from '@/components/admin/InfoTip';
import { Modal } from '@/components/Modal';
import { DataTable, PageHead, StatePager, StatusBadge, Tabs, Toolbar, useSearch } from '@/components/admin/ui';

interface Tpl { variables?: string[]; event: string; audience: string; emailEnabled: boolean; pushEnabled: boolean; inAppEnabled: boolean; isMarketing: boolean; isEssential: boolean; content: Record<string, Record<string, string>> }
interface Mail { id: string; to: string; event: string; subject: string; status: string; attempts: number; error: string | null; createdAt: string }
type Tab = 'templates' | 'log';
const KEYS = ['subject', 'body', 'button', 'pushTitle', 'pushBody'] as const;

export default function EmailsPage() {
  const { t } = useI18n();
  const [tab, setTab] = useState<Tab>('templates');
  return (
    <div className="stack">
      <PageHead title={t('adm.emails.title')} sub={t('adm.emails.sub')} />
      <Tabs value={tab} onChange={setTab} items={[{ key: 'templates', label: t('adm.emails.templates') }, { key: 'log', label: t('adm.emails.log') }]} />
      {tab === 'templates' ? <Templates /> : <Log />}
    </div>
  );
}

function Templates() {
  const { t, locale, languages } = useI18n();
  const { can } = useSession();
  const toast = useToast();
  const canWrite = can('marketing.manage') || can('content.manage');
  const [rows, setRows] = useState<Tpl[] | null>(null);
  const [edit, setEdit] = useState<Tpl | null>(null);
  const [draft, setDraft] = useState<Tpl | null>(null);
  const [lang, setLang] = useState(locale);
  const [html, setHtml] = useState<{ subject: string; html: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [aud, setAud] = useState('');
  const load = useCallback(() => { get<Tpl[]>('/admin/marketing/templates').then(setRows).catch((e) => toast.error(errorText(e))); }, [toast]);
  useEffect(() => { load(); }, [load]);
  const { main, others } = contentLocales(languages);
  const open = (r: Tpl) => { setEdit(r); setDraft(JSON.parse(JSON.stringify(r))); setLang(main); setHtml(null); };
  const upd = (patch: Partial<Tpl>) => setDraft((d) => (d ? { ...d, ...patch } : d));
  const setField = (k: string, v: string) => setDraft((d) => (d ? { ...d, content: { ...d.content, [lang]: { ...(d.content[lang] || {}), [k]: v } } } : d));
  const save = async () => {
    if (!draft) return; setBusy(true);
    try {
      // Textes écrits en français ; les autres langues sont retraduites si le français a changé (sauf retouches à la main).
      const content = await translateRecords(draft.content as Record<string, Record<string, string>>, (edit?.content || {}) as Record<string, Record<string, string>>, [...KEYS], main, others, () => ({}));
      await put(`/admin/marketing/templates/${draft.event}`, { content, emailEnabled: draft.emailEnabled, pushEnabled: draft.pushEnabled, inAppEnabled: draft.inAppEnabled }); toast.ok(t('common.saved')); setEdit(null); load(); } catch (e) { toast.error(errorText(e)); }
    setBusy(false);
  };
  const preview = async () => { if (!draft) return; try { await put(`/admin/marketing/templates/${draft.event}`, { content: draft.content }); setHtml(await get(`/admin/marketing/templates/${draft.event}/preview`, { locale: lang })); } catch (e) { toast.error(errorText(e)); } };
  const test = async () => { if (!draft) return; try { await post(`/admin/marketing/templates/${draft.event}/test`); toast.ok(t('adm.emails.testSent')); } catch (e) { toast.error(errorText(e)); } };
  const audiences = ['', 'customer', 'staff', 'account', 'subscriber'];
  const list = (rows || []).filter((r) => !aud || r.audience === aud);
  return (
    <div className="stack">
      <div className="chips">{audiences.map((a) => <button key={a} className={`chip ${aud === a ? 'active' : ''}`} onClick={() => setAud(a)}>{t(`adm.emails.aud.${a || 'all'}`)}</button>)}</div>
      {!rows ? <div className="skeleton" style={{ height: 240, borderRadius: 18 }} /> : (
        <div className="stack" style={{ gap: 8 }}>
          {list.map((r) => (
            <button key={r.event} className="card spread" style={{ padding: '12px 16px', textAlign: 'left', gap: 10 }} onClick={() => open(r)}>
              <span style={{ minWidth: 0 }}><b>{t(`adm.emails.event.${r.event}`)}</b><span className="muted xs" style={{ display: 'block' }}>{r.content[locale]?.subject || r.content[main]?.subject || r.event}</span></span>
              <span className="row" style={{ flex: 'none' }}>
                {r.isEssential && <span className="badge" title={t('adm.emails.essential')}><Icon name="lock" size={11} /></span>}
                {r.emailEnabled && <span className="badge badge-primary"><Icon name="mail" size={11} /></span>}
                {r.pushEnabled && <span className="badge badge-primary"><Icon name="bell" size={11} /></span>}
              </span>
            </button>
          ))}
        </div>
      )}
      <Modal open={!!edit} onClose={() => setEdit(null)} wide title={edit ? t(`adm.emails.event.${edit.event}`) : ''}
        footer={canWrite ? <><button className="btn btn-ghost" onClick={() => void test()}><Icon name="mail" size={16} />{t('adm.emails.test')}</button><button className="btn btn-soft" onClick={() => void preview()}><Icon name="eye" size={16} />{t('adm.emails.preview')}</button><button className="btn" onClick={save} disabled={busy}>{busy ? <span className="spinner" /> : t('common.save')}</button></> : undefined}>
        {draft && (
          <div className="stack">
            <p className="muted small" style={{ margin: 0 }}>{t('adm.emails.variables', { list: (draft.variables || []).map((v) => `{{${v}}}`).join('  ') })}</p>
            <div className="opt-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))' }}>
              <label className="opt"><span className="switch"><input type="checkbox" checked={draft.emailEnabled} disabled={draft.isEssential && draft.emailEnabled} onChange={(e) => upd({ emailEnabled: e.target.checked })} /><span /></span><span>{t('adm.emails.byEmail')}</span></label>
              <label className="opt"><span className="switch"><input type="checkbox" checked={draft.pushEnabled} onChange={(e) => upd({ pushEnabled: e.target.checked })} /><span /></span><span>{t('adm.emails.byPush')}</span></label>
              <label className="opt"><span className="switch"><input type="checkbox" checked={draft.inAppEnabled} onChange={(e) => upd({ inAppEnabled: e.target.checked })} /><span /></span><span>{t('adm.emails.inApp')}</span></label>
            </div>
            <TranslationsToggle lang={lang} onLang={(l) => { setLang(l); setHtml(null); }} isFilled={(l) => KEYS.some((k) => (draft.content[l]?.[k] || '').trim())} />
            {KEYS.map((k) => (
              <label key={k} className="field"><span className="row" style={{ gap: 6, fontSize: '.78rem', fontWeight: 700, color: 'var(--muted)' }}>{t(`adm.emails.f.${k}`)}{k === 'body' && <InfoTip topic="mailMarkup" />}</span>
                {k === 'body' || k === 'pushBody' ? <textarea className="textarea" rows={k === 'body' ? 7 : 2} value={draft.content[lang]?.[k] || ''} onChange={(e) => setField(k, e.target.value)} readOnly={!canWrite} /> : <input className="input" value={draft.content[lang]?.[k] || ''} onChange={(e) => setField(k, e.target.value)} readOnly={!canWrite} />}
              </label>
            ))}
            {html && <div className="stack" style={{ gap: 6 }}><b className="small">{html.subject}</b><iframe title="preview" srcDoc={html.html} sandbox="" style={{ width: '100%', height: 420, border: '1.5px solid var(--border)', borderRadius: 16, background: '#fff' }} /></div>}
          </div>
        )}
      </Modal>
    </div>
  );
}

function Log() {
  const { t, dateTime } = useI18n();
  const [q, dq, setQ] = useSearch();
  const [status, setStatus] = useState('');
  const { data, page, setPage } = useAdminList<Mail>('/admin/marketing/emails', { q: dq, status: status || undefined });
  return (
    <div className="stack">
      <Toolbar q={q} onQ={setQ} />
      <div className="chips">{['', 'sent', 'failed', 'queued'].map((s) => <button key={s} className={`chip ${status === s ? 'active' : ''}`} onClick={() => setStatus(s)}>{t(`adm.emails.st.${s || 'all'}`)}</button>)}</div>
      <DataTable<Mail> rows={data?.items || null} cols={[
        { key: 'subject', label: t('adm.messages.subject'), render: (r) => <span><b>{r.subject}</b><span className="muted xs" style={{ display: 'block' }}>{r.to}</span></span> },
        { key: 'event', label: t('adm.emails.eventCol'), hideMobile: true, render: (r) => t(`adm.emails.event.${r.event}`) },
        { key: 'when', label: t('adm.date'), hideMobile: true, render: (r) => dateTime(r.createdAt) },
        { key: 'st', label: t('adm.status'), render: (r) => <StatusBadge status={r.status} map={{ sent: 'ok', failed: 'danger', queued: 'warn' }} /> },
      ]} />
      {data && <StatePager page={page} pages={data.pages} onChange={setPage} />}
    </div>
  );
}
