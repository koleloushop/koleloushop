'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { get, post, put, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/lib/toast';
import { useSession } from '@/lib/session';
import { Icon } from '@/components/Icon';
import { FormModal } from '@/components/admin/FormModal';
import { PageHead, Tabs } from '@/components/admin/ui';
import type { FieldSpec, Values } from '@/components/admin/form';

interface Lang { code: string; name: string; isDefault: boolean; isActive: boolean; position: number }
interface Status { locale: string; total: number; missing: string[] }
interface Row { key: string; reference: string; value: string }
type Tab = 'languages' | 'translations';

export default function LanguagesPage() {
  const { t } = useI18n();
  const [tab, setTab] = useState<Tab>('languages');
  return (
    <div className="stack">
      <PageHead title={t('adm.lang.title')} sub={t('adm.lang.sub')} />
      <Tabs value={tab} onChange={setTab} items={[{ key: 'languages', label: t('adm.lang.languages') }, { key: 'translations', label: t('adm.lang.translations') }]} />
      {tab === 'languages' ? <Languages /> : <Translations />}
    </div>
  );
}

function Languages() {
  const { t } = useI18n();
  const { can } = useSession();
  const toast = useToast();
  const canWrite = can('translations.manage');
  const [rows, setRows] = useState<Lang[] | null>(null);
  const [status, setStatus] = useState<Status[]>([]);
  const [edit, setEdit] = useState<{ row: Lang | null } | null>(null);
  const load = useCallback(() => { get<Lang[]>('/admin/languages').then(setRows).catch((e) => toast.error(errorText(e))); get<Status[]>('/admin/translations/status').then(setStatus).catch(() => undefined); }, [toast]);
  useEffect(() => { load(); }, [load]);
  const fields: FieldSpec[] = [
    { key: 'code', label: t('adm.code'), required: true, lockOnEdit: true, placeholder: 'fr', hint: t('adm.lang.codeHint') },
    { key: 'name', label: t('adm.name'), required: true, placeholder: 'Français' },
    { key: 'position', label: t('adm.position'), type: 'number' },
    { key: 'isActive', label: t('adm.active'), type: 'switch' },
    { key: 'isDefault', help: 'langDefault', label: t('adm.lang.default'), type: 'switch' },
  ];
  return (
    <div className="stack">
      {canWrite && <div className="spread"><span className="muted small">{t('adm.lang.hint')}</span><button className="btn btn-sm" onClick={() => setEdit({ row: null })}><Icon name="plus" size={16} />{t('adm.lang.add')}</button></div>}
      {!rows ? <div className="skeleton" style={{ height: 160, borderRadius: 18 }} /> : (
        <div className="adm-gallery" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))' }}>
          {rows.map((l) => {
            const st = status.find((x) => x.locale === l.code);
            const pct = st && st.total ? Math.round(((st.total - st.missing.length) / st.total) * 100) : 100;
            return (
              <button key={l.code} className="card" style={{ padding: 16, textAlign: 'left', display: 'grid', gap: 10, opacity: l.isActive ? 1 : .55 }} disabled={!canWrite} onClick={() => setEdit({ row: l })}>
                <div className="spread"><b style={{ fontSize: '1.05rem' }}>{l.name}</b><span className="badge">{l.code.toUpperCase()}</span></div>
                <div style={{ height: 8, borderRadius: 99, background: 'var(--surface)', overflow: 'hidden' }}><div style={{ width: `${pct}%`, height: '100%', background: pct === 100 ? 'var(--ok)' : 'var(--primary)', borderRadius: 99, transition: 'width .6s var(--ease)' }} /></div>
                <div className="row-wrap xs muted"><span>{pct}%</span>{st && st.missing.length > 0 && <span className="badge badge-warn">{t('adm.lang.missing', { n: st.missing.length })}</span>}{l.isDefault && <span className="badge badge-primary">{t('adm.lang.default')}</span>}</div>
              </button>
            );
          })}
        </div>
      )}
      <FormModal open={!!edit} onClose={() => setEdit(null)} title={edit?.row ? t('common.edit') : t('adm.lang.add')} fields={fields} row={edit?.row as unknown as Values | null} defaults={{ isActive: true, position: (rows?.length || 0) }}
        onSubmit={async (b) => { await put('/admin/languages', { ...b, code: String(b.code).toLowerCase().trim() }); load(); }} />
    </div>
  );
}

function Translations() {
  const { t, languages } = useI18n();
  const toast = useToast();
  const { can } = useSession();
  const canWrite = can('translations.manage');
  const codes = languages.map((l) => l.code);
  const [locale, setLocale] = useState(codes.find((c) => c !== 'en') || codes[0] || 'fr');
  const [rows, setRows] = useState<Row[] | null>(null);
  const [edited, setEdited] = useState<Record<string, string>>({});
  const [q, setQ] = useState('');
  const [onlyMissing, setOnlyMissing] = useState(false);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => { setRows(null); get<Row[]>(`/admin/translations/${locale}`).then(setRows).catch((e) => toast.error(errorText(e))); setEdited({}); }, [locale, toast]);
  useEffect(() => { load(); }, [load]);
  const val = (r: Row) => (r.key in edited ? edited[r.key] : r.value);
  const list = useMemo(() => (rows || []).filter((r) => (!onlyMissing || !val(r).trim()) && (!q || r.key.toLowerCase().includes(q.toLowerCase()) || r.reference.toLowerCase().includes(q.toLowerCase()) || val(r).toLowerCase().includes(q.toLowerCase()))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rows, q, onlyMissing, edited]);
  const missing = (rows || []).filter((r) => !val(r).trim());
  const save = async () => {
    setBusy(true);
    try { await put(`/admin/translations/${locale}`, { values: edited }); toast.ok(t('common.saved')); load(); } catch (e) { toast.error(errorText(e)); }
    setBusy(false);
  };
  const auto = async () => {
    const todo = missing.slice(0, 40); if (!todo.length) return; setBusy(true);
    try {
      const res = await post<Record<string, Record<string, string>>>('/admin/ai/translate', { texts: Object.fromEntries(todo.map((r) => [r.key, r.reference])), from: 'en', to: [locale] });
      const got = res[locale] || {};
      setEdited((e) => ({ ...e, ...Object.fromEntries(Object.entries(got).filter(([, v]) => typeof v === 'string' && v.trim())) }));
      toast.ok(t('adm.lang.autoDone', { n: Object.keys(got).length }));
    } catch (e) { toast.error(errorText(e)); }
    setBusy(false);
  };
  const changed = Object.keys(edited).length;
  return (
    <div className="stack">
      <div className="chips">{languages.filter((l) => l.code !== 'en').map((l) => <button key={l.code} className={`chip ${locale === l.code ? 'active' : ''}`} onClick={() => setLocale(l.code)}>{l.name}</button>)}</div>
      <div className="row-wrap">
        <input className="input" style={{ flex: '1 1 200px' }} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('adm.search')} />
        <button className={`chip ${onlyMissing ? 'active' : ''}`} onClick={() => setOnlyMissing((v) => !v)}>{t('adm.lang.onlyMissing')}{missing.length ? <span className="n">{missing.length}</span> : null}</button>
        {canWrite && missing.length > 0 && <button className="btn btn-sm btn-soft" onClick={() => void auto()} disabled={busy}>{busy ? <span className="spinner" /> : <><Icon name="sparkles" size={16} />{t('adm.lang.auto')}</>}</button>}
      </div>
      {!rows ? <div className="skeleton" style={{ height: 260, borderRadius: 18 }} /> : (
        <div className="stack" style={{ gap: 8 }}>
          {list.slice(0, 120).map((r) => (
            <div key={r.key} className="card" style={{ padding: 12, display: 'grid', gap: 6, borderColor: !val(r).trim() ? 'var(--warn)' : undefined }}>
              <div className="spread xs muted" style={{ gap: 8 }}><code style={{ overflowWrap: 'anywhere' }}>{r.key}</code></div>
              <div className="small muted" style={{ overflowWrap: 'anywhere' }}>{r.reference}</div>
              <input className="input" value={val(r)} readOnly={!canWrite} onChange={(e) => setEdited({ ...edited, [r.key]: e.target.value })} />
            </div>
          ))}
          {list.length > 120 && <p className="muted small">{t('adm.lang.more', { n: list.length - 120 })}</p>}
        </div>
      )}
      {changed > 0 && <div className="adm-sticky-bar" style={{ justifyContent: "space-between", alignItems: "center" }}><span className="small"><b>{t("adm.lang.changes", { n: changed })}</b></span><span className="row"><button className="btn btn-ghost btn-sm" onClick={() => setEdited({})}>{t('common.cancel')}</button><button className="btn btn-sm" onClick={save} disabled={busy}>{busy ? <span className="spinner" /> : t('common.save')}</button></span></div>}
    </div>
  );
}
