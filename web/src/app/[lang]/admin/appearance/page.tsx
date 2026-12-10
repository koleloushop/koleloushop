'use client';
import { useCallback, useEffect, useState } from 'react';
import { del, get, post, put, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/lib/toast';
import { useSession } from '@/lib/session';
import { Icon } from '@/components/Icon';
import { ConfirmModal, Modal } from '@/components/Modal';
import { PageHead } from '@/components/admin/ui';

type Palette = Record<string, string>;
interface Tokens { light: Palette; dark: Palette; font?: string; radius?: number }
interface Theme { id: string; name: string; tokens: Tokens; isPublished: boolean; publishedAt: string | null; updatedAt: string }
const KEYS = ['primary', 'onPrimary', 'accent', 'gold', 'bg', 'surface', 'tint', 'text', 'textMuted', 'border'];
const FONTS = [{ v: 'Plus Jakarta Sans', l: 'Plus Jakarta Sans' }, { v: 'system-ui', l: 'Système' }, { v: 'Georgia', l: 'Georgia (serif)' }];
const BLANK: Tokens = {
  light: { bg: '#FFFFFF', gold: '#8A6420', text: '#282C34', tint: '#F8ECEE', accent: '#531B24', border: '#E8E9ED', primary: '#531B24', surface: '#F7F7F9', onPrimary: '#FFFFFF', textMuted: '#5A6270' },
  dark: { bg: '#121014', gold: '#D9B36C', text: '#F4F1F3', tint: '#2A1A1F', accent: '#E8919F', border: '#2E2830', primary: '#8E3141', surface: '#1C181E', onPrimary: '#FFFFFF', textMuted: '#B7B0B8' },
  font: 'Plus Jakarta Sans', radius: 16,
};

/** Aperçu en direct : une mini-boutique habillée avec les couleurs choisies. */
function Preview({ tokens, mode }: { tokens: Tokens; mode: 'light' | 'dark' }) {
  const c = tokens[mode];
  const r = tokens.radius ?? 16;
  return (
    <div style={{ background: c.bg, color: c.text, borderRadius: r + 4, border: `1px solid ${c.border}`, padding: 14, fontFamily: tokens.font && tokens.font !== 'Inter' ? tokens.font : 'Plus Jakarta Sans Variable', display: 'grid', gap: 10, overflow: 'hidden' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><b style={{ color: c.primary }}>KoLelouShop</b><span style={{ fontSize: 12, color: c.textMuted }}>☰</span></div>
      <div style={{ background: c.tint, borderRadius: r, padding: 14 }}>
        <div style={{ fontWeight: 800, fontSize: 17 }}>Beauté & maison</div>
        <div style={{ fontSize: 12, color: c.textMuted, margin: '4px 0 10px' }}>Livraison offerte dès 75 $</div>
        <span style={{ display: 'inline-block', background: c.primary, color: c.onPrimary, padding: '8px 16px', borderRadius: 999, fontSize: 13, fontWeight: 700 }}>Acheter</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        {[0, 1].map((i) => <div key={i} style={{ background: c.surface, borderRadius: r, padding: 8 }}><div style={{ height: 54, borderRadius: Math.max(r - 6, 4), background: `linear-gradient(135deg, ${c.tint}, ${c.accent}55)` }} /><div style={{ fontSize: 12, fontWeight: 700, marginTop: 6 }}>Produit</div><div style={{ fontSize: 12, color: c.accent, fontWeight: 800 }}>$18.00 <span style={{ color: c.gold }}>★ 4.8</span></div></div>)}
      </div>
    </div>
  );
}

export default function AppearancePage() {
  const { t } = useI18n();
  const toast = useToast();
  const { can } = useSession();
  const canWrite = can('content.manage');
  const [rows, setRows] = useState<Theme[] | null>(null);
  const [edit, setEdit] = useState<{ id?: string; name: string; tokens: Tokens } | null>(null);
  const [mode, setMode] = useState<'light' | 'dark'>('light');
  const [drop, setDrop] = useState<Theme | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => { get<Theme[]>('/admin/themes').then(setRows).catch((e) => toast.error(errorText(e))); }, [toast]);
  useEffect(() => { load(); }, [load]);
  const publish = async (th: Theme) => { try { await post(`/admin/themes/${th.id}/publish`); toast.ok(t('adm.theme.published')); load(); } catch (e) { toast.error(errorText(e)); } };
  const remove = async () => { if (!drop) return; try { await del(`/admin/themes/${drop.id}`); setDrop(null); load(); } catch (e) { toast.error(errorText(e)); setDrop(null); } };
  const save = async () => {
    if (!edit) return; setBusy(true);
    try { const body = { name: edit.name.trim() || 'Thème', tokens: edit.tokens }; if (edit.id) await put(`/admin/themes/${edit.id}`, body); else await post('/admin/themes', body); toast.ok(t('common.saved')); setEdit(null); load(); } catch (e) { toast.error(errorText(e)); }
    setBusy(false);
  };
  const setColor = (m: 'light' | 'dark', k: string, v: string) => setEdit((e) => (e ? { ...e, tokens: { ...e.tokens, [m]: { ...e.tokens[m], [k]: v.toUpperCase() } } } : e));
  const clone = (tk: Tokens): Tokens => JSON.parse(JSON.stringify(tk));
  return (
    <div className="stack">
      <PageHead title={t('adm.theme.title')} sub={t('adm.theme.sub')} actions={canWrite && <button className="btn btn-sm" onClick={() => setEdit({ name: '', tokens: clone(rows?.find((x) => x.isPublished)?.tokens || BLANK) })}><Icon name="plus" size={16} />{t('adm.theme.add')}</button>} />
      {!rows ? <div className="skeleton" style={{ height: 240, borderRadius: 20 }} /> : (
        <div className="adm-gallery" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}>
          {rows.map((th) => (
            <div key={th.id} className="card" style={{ padding: 14, display: 'grid', gap: 12, borderColor: th.isPublished ? 'var(--primary)' : undefined }}>
              <Preview tokens={th.tokens} mode="light" />
              <div className="row-wrap">{KEYS.slice(0, 5).map((k) => <i key={k} title={k} style={{ width: 22, height: 22, borderRadius: 7, background: th.tokens.light?.[k], border: '1px solid var(--border)' }} />)}</div>
              <div className="spread"><b>{th.name}</b>{th.isPublished && <span className="badge badge-ok"><Icon name="check" size={11} stroke={3} />{t('adm.theme.live')}</span>}</div>
              {canWrite && <div className="row-wrap">
                {!th.isPublished && <button className="btn btn-sm" onClick={() => void publish(th)}>{t('adm.theme.publish')}</button>}
                <button className="btn btn-sm btn-soft" onClick={() => { setEdit({ id: th.id, name: th.name, tokens: clone(th.tokens) }); setMode('light'); }}><Icon name="pencil" size={14} />{t('common.edit')}</button>
                {!th.isPublished && <button className="btn btn-icon btn-sm btn-danger-soft" onClick={() => setDrop(th)} aria-label={t('common.delete')}><Icon name="trash" size={14} /></button>}
              </div>}
            </div>
          ))}
        </div>
      )}
      <Modal open={!!edit} onClose={() => setEdit(null)} wide title={edit?.id ? t('common.edit') : t('adm.theme.add')} footer={<><button className="btn btn-ghost" onClick={() => setEdit(null)}>{t('common.cancel')}</button><button className="btn" onClick={save} disabled={busy}>{busy ? <span className="spinner" /> : t('common.save')}</button></>}>
        {edit && (
          <div className="st-layout">
            <div className="st-stage"><div className="seg-tabs">{(['light', 'dark'] as const).map((m) => <button key={m} className={mode === m ? 'on' : ''} onClick={() => setMode(m)}>{t(`adm.theme.${m}`)}</button>)}</div><Preview tokens={edit.tokens} mode={mode} /></div>
            <div className="st-panel">
              <input className="input" value={edit.name} maxLength={40} placeholder={t('adm.name')} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
              <div className="stack" style={{ gap: 8 }}>
                {KEYS.map((k) => <label key={k} className="spread" style={{ gap: 10 }}><span className="small"><b>{t(`adm.theme.c.${k}`)}</b></span><span className="row"><input className="input" style={{ width: 104, minHeight: 40 }} value={edit.tokens[mode][k] || ''} maxLength={9} onChange={(e) => setColor(mode, k, e.target.value)} /><input type="color" className="st-color" value={/^#[0-9A-Fa-f]{6}$/.test(edit.tokens[mode][k] || '') ? edit.tokens[mode][k] : '#000000'} onChange={(e) => setColor(mode, k, e.target.value)} /></span></label>)}
              </div>
              <label className="field"><span>{t('adm.theme.font')}</span><select className="select" value={(edit.tokens.font && edit.tokens.font !== 'Inter' ? edit.tokens.font : 'Plus Jakarta Sans')} onChange={(e) => setEdit({ ...edit, tokens: { ...edit.tokens, font: e.target.value } })}>{FONTS.map((f) => <option key={f.v} value={f.v}>{f.l}</option>)}</select></label>
              <label className="st-slider"><span className="spread small"><b>{t('adm.theme.radius')}</b><span className="muted">{edit.tokens.radius ?? 16}px</span></span><input type="range" min={0} max={28} value={edit.tokens.radius ?? 16} onChange={(e) => setEdit({ ...edit, tokens: { ...edit.tokens, radius: Number(e.target.value) } })} /></label>
            </div>
          </div>
        )}
      </Modal>
      <ConfirmModal open={!!drop} onClose={() => setDrop(null)} onConfirm={remove} danger title={t('adm.deleteTitle')} text={t('adm.deleteText')} confirmLabel={t('common.delete')} />
    </div>
  );
}
