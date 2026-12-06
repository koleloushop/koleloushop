'use client';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { api, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/lib/toast';
import { Icon, type IconName } from '../Icon';
import { Modal } from '../Modal';
import type { MediaItem } from './MediaPicker';

export interface FrameRow { id: string; key: string; name: Record<string, string>; style: string; config: Record<string, string>; isSystem?: boolean; isActive?: boolean; custom?: boolean }
interface HistoryRow { id: string; recipe: Recipe; createdAt: string }
export interface MediaFull extends MediaItem { recipe?: Recipe; history?: HistoryRow[] }

export interface Recipe {
  rotate?: number; flip?: boolean; straighten?: number; aspect?: string;
  crop?: { x: number; y: number; width: number; height: number };
  removeBackground?: boolean;
  background?: { type: string; color?: string; color2?: string; scene?: string };
  adjust?: { auto?: boolean; brightness?: number; contrast?: number; saturation?: number; sharpness?: number };
  shadow?: boolean; padding?: number; frameId?: string;
  badge?: { text: string; color?: string; position?: string }; watermark?: boolean;
}

/** Réglages de l'interface (valeurs « à plat » faciles à brancher sur des curseurs). */
interface Draft {
  rotate: number; flip: boolean; straighten: number; aspect: string;
  zoom: number; cx: number; cy: number;
  removeBackground: boolean;
  bg: string; color: string; color2: string; scene: string;
  auto: boolean; brightness: number; contrast: number; saturation: number; sharpness: number;
  shadow: boolean; padding: number; frameId: string;
  badgeText: string; badgeColor: string; badgePos: string; watermark: boolean;
}
const EMPTY: Draft = { rotate: 0, flip: false, straighten: 0, aspect: '', zoom: 1, cx: 0.5, cy: 0.5, removeBackground: false, bg: 'original', color: '#FFFFFF', color2: '#F3D9DE', scene: 'studio', auto: false, brightness: 0, contrast: 0, saturation: 0, sharpness: 0, shadow: false, padding: 0, frameId: '', badgeText: '', badgeColor: '#531B24', badgePos: 'top-right', watermark: false };

const round = (n: number) => Math.round(n * 1000) / 1000;
export function toRecipe(d: Draft): Recipe {
  const r: Recipe = {};
  if (d.rotate) r.rotate = d.rotate;
  if (d.flip) r.flip = true;
  if (d.straighten) r.straighten = d.straighten;
  if (d.aspect) r.aspect = d.aspect;
  if (d.zoom > 1.001) {
    const w = round(1 / d.zoom);
    r.crop = { x: round(Math.min(Math.max(d.cx - w / 2, 0), 1 - w)), y: round(Math.min(Math.max(d.cy - w / 2, 0), 1 - w)), width: w, height: w };
  }
  if (d.removeBackground) r.removeBackground = true;
  if (d.bg !== 'original') r.background = { type: d.bg, ...(d.bg === 'color' ? { color: d.color } : {}), ...(d.bg === 'gradient' ? { color: d.color, color2: d.color2 } : {}), ...(d.bg === 'scene' ? { scene: d.scene } : {}) };
  const adj: NonNullable<Recipe['adjust']> = {};
  if (d.auto) adj.auto = true;
  if (d.brightness) adj.brightness = d.brightness;
  if (d.contrast) adj.contrast = d.contrast;
  if (d.saturation) adj.saturation = d.saturation;
  if (d.sharpness) adj.sharpness = d.sharpness;
  if (Object.keys(adj).length) r.adjust = adj;
  if (d.shadow) r.shadow = true;
  if (d.padding) r.padding = d.padding;
  if (d.frameId) r.frameId = d.frameId;
  if (d.badgeText.trim()) r.badge = { text: d.badgeText.trim().slice(0, 24), color: d.badgeColor, position: d.badgePos };
  if (d.watermark) r.watermark = true;
  return r;
}
function fromRecipe(r?: Recipe | null): Draft {
  const x = r || {};
  const c = x.crop;
  return {
    ...EMPTY,
    rotate: x.rotate || 0, flip: !!x.flip, straighten: x.straighten || 0, aspect: x.aspect || '',
    zoom: c ? round(1 / Math.max(c.width, 0.05)) : 1, cx: c ? c.x + c.width / 2 : 0.5, cy: c ? c.y + c.height / 2 : 0.5,
    removeBackground: !!x.removeBackground,
    bg: x.background?.type || 'original', color: x.background?.color || EMPTY.color, color2: x.background?.color2 || EMPTY.color2, scene: x.background?.scene || 'studio',
    auto: !!x.adjust?.auto, brightness: x.adjust?.brightness || 0, contrast: x.adjust?.contrast || 0, saturation: x.adjust?.saturation || 0, sharpness: x.adjust?.sharpness || 0,
    shadow: !!x.shadow, padding: x.padding || 0, frameId: x.frameId || '',
    badgeText: x.badge?.text || '', badgeColor: x.badge?.color || EMPTY.badgeColor, badgePos: x.badge?.position || 'top-right', watermark: !!x.watermark,
  };
}

const PRESETS: { key: string; icon: IconName; patch: Partial<Draft> }[] = [
  { key: 'pro', icon: 'sparkles', patch: { removeBackground: true, bg: 'white', auto: true, shadow: true, aspect: '1:1', padding: 9 } },
  { key: 'blush', icon: 'heart', patch: { removeBackground: true, bg: 'scene', scene: 'blush', auto: true, shadow: true, aspect: '4:5', padding: 8 } },
  { key: 'marble', icon: 'layers', patch: { removeBackground: true, bg: 'scene', scene: 'marble', auto: true, shadow: true, aspect: '1:1', padding: 10 } },
  { key: 'cutout', icon: 'scan', patch: { removeBackground: true, bg: 'transparent', aspect: '1:1', padding: 6 } },
  { key: 'clean', icon: 'bolt', patch: { auto: true, sharpness: 30 } },
];
const SCENES = ['studio', 'blush', 'marble', 'wood', 'night'];
const SCENE_CSS: Record<string, string> = { studio: 'linear-gradient(160deg,#fff,#e9e4e1)', blush: 'linear-gradient(160deg,#fbeaee,#f3c9d2)', marble: 'linear-gradient(135deg,#f6f5f4,#d9d6d4 45%,#f2f0ef)', wood: 'linear-gradient(90deg,#c59a6d,#a97b4e,#c9a073)', night: 'linear-gradient(160deg,#2b2430,#0f0c14)' };
const ASPECTS = ['', '1:1', '4:5', '3:4', '4:3', '16:9'];
const POSITIONS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

function Group({ title, icon, children, open }: { title: string; icon: IconName; children: ReactNode; open?: boolean }) {
  return (
    <details className="st-group" open={open}>
      <summary><Icon name={icon} size={18} /><span>{title}</span><Icon name="down" size={16} className="st-caret" /></summary>
      <div className="st-body">{children}</div>
    </details>
  );
}
function Slider({ label, value, min, max, step = 1, onChange, unit }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; unit?: string }) {
  return (
    <label className="st-slider">
      <span className="spread small"><b>{label}</b><span className="muted">{value}{unit}</span></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}
function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return <label className="spread st-switch"><span className="small"><b>{label}</b></span><span className="switch"><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} /><span /></span></label>;
}

/**
 * Studio photo : retouche non destructive avec aperçu avant/après en direct.
 * `ids` : une photo (historique + retour arrière) ou plusieurs (même recette appliquée à toutes).
 */
export function PhotoStudio({ ids, onClose, onDone }: { ids: string[]; onClose: () => void; onDone: () => void }) {
  const { t, locale, languages } = useI18n();
  const toast = useToast();
  const first = ids[0];
  const multi = ids.length > 1;
  const [media, setMedia] = useState<MediaFull | null>(null);
  const [frames, setFrames] = useState<FrameRow[]>([]);
  const [d, setD] = useState<Draft>(EMPTY);
  const [before, setBefore] = useState<string | null>(null);
  const [after, setAfter] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [cut, setCut] = useState<string | null>(null);
  const [cmp, setCmp] = useState(50);
  const [view, setView] = useState<'split' | 'after' | 'before'>('split');
  const seq = useRef(0);
  const set = (patch: Partial<Draft>) => setD((p) => ({ ...p, ...patch }));

  const load = useCallback(async () => {
    try {
      const m = await api<MediaFull>(`/admin/media/${first}`);
      setMedia(m);
      setD(fromRecipe(m.recipe));
    } catch (e) { toast.error(errorText(e)); }
  }, [first, toast]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { api<FrameRow[]>('/admin/media/frames').then((f) => setFrames(f.filter((x) => x.isActive !== false))).catch(() => undefined); }, []);

  // Photo d'origine (la route exige le jeton, on passe par un blob).
  useEffect(() => {
    let url: string | null = null; let dead = false;
    (async () => {
      try { const res = await api<Response>(`/admin/media/${first}/original`, { raw: true }); const blob = await res.blob(); url = URL.createObjectURL(blob); if (!dead) setBefore(url); } catch { /* l'aperçu « avant » est facultatif */ }
    })();
    return () => { dead = true; if (url) URL.revokeObjectURL(url); };
  }, [first]);

  const recipe = useMemo(() => toRecipe(d), [d]);
  const key = JSON.stringify(recipe);
  // Aperçu serveur, anti-rebond ; une réponse tardive ne remplace jamais une plus récente.
  useEffect(() => {
    if (!media) return;
    const n = ++seq.current;
    const id = setTimeout(async () => {
      setBusy(true);
      try {
        const r = await api<{ dataUrl: string; cutoutMethod?: string | null }>(`/admin/media/${first}/preview`, { method: 'POST', body: { recipe } });
        if (n === seq.current) { setAfter(r.dataUrl); setCut(r.cutoutMethod || null); }
      } catch (e) { if (n === seq.current) toast.error(errorText(e)); }
      if (n === seq.current) setBusy(false);
    }, 450);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, media, first]);

  const apply = async () => {
    setSaving(true);
    try { await api('/admin/media/process', { method: 'POST', body: { mediaIds: ids, recipe } }); toast.ok(t('adm.studio.queued', { n: ids.length })); onDone(); }
    catch (e) { toast.error(errorText(e)); }
    setSaving(false);
  };
  const revert = async (historyId?: string) => {
    setSaving(true);
    try { await api(`/admin/media/${first}/revert`, { method: 'POST', body: historyId ? { historyId } : {} }); toast.ok(t('adm.studio.reverted')); onDone(); }
    catch (e) { toast.error(errorText(e)); }
    setSaving(false);
  };

  const frameName = (f: FrameRow) => f.name?.[locale] || f.name?.fr || f.name?.en || f.key;
  const current = media?.url || null;
  const dirty = key !== JSON.stringify(toRecipe(fromRecipe(media?.recipe)));

  return (
    <Modal open onClose={onClose} wide title={multi ? t('adm.studio.titleMulti', { n: ids.length }) : t('adm.studio.title')}
      footer={<>
        <button className="btn btn-ghost" onClick={onClose}>{t('common.cancel')}</button>
        <button className="btn btn-soft" onClick={() => setD(EMPTY)} disabled={saving}>{t('adm.studio.reset')}</button>
        <button className="btn" onClick={apply} disabled={saving || !media || (!multi && !dirty)}>{saving ? <span className="spinner" /> : <><Icon name="check" size={18} />{multi ? t('adm.studio.applyAll', { n: ids.length }) : t('adm.studio.apply')}</>}</button>
      </>}>
      <div className="st-layout">
        <div className="st-stage">
          <div className="seg-tabs" role="tablist">
            {(['split', 'after', 'before'] as const).map((v) => <button key={v} role="tab" aria-selected={view === v} className={view === v ? 'on' : ''} onClick={() => setView(v)}>{t(`adm.studio.view.${v}`)}</button>)}
          </div>
          <div className="st-canvas">
            {!after && !current && <span className="spinner" />}
            {view !== 'before' && (after || current) && /* eslint-disable-next-line @next/next/no-img-element */ <img className="st-img" src={after || current || ''} alt="" />}
            {view === 'before' && before && /* eslint-disable-next-line @next/next/no-img-element */ <img className="st-img" src={before} alt="" />}
            {view === 'split' && before && (
              <>
                <div className="st-clip" style={{ clipPath: `inset(0 ${100 - cmp}% 0 0)` }}>{/* eslint-disable-next-line @next/next/no-img-element */}<img className="st-img" src={before} alt="" /></div>
                <div className="st-handle" style={{ left: `${cmp}%` }}><span><Icon name="drag" size={16} /></span></div>
                <input className="st-range" type="range" min={0} max={100} value={cmp} onChange={(e) => setCmp(Number(e.target.value))} aria-label={t('adm.studio.compare')} />
                <span className="st-tag l">{t('adm.studio.before')}</span><span className="st-tag r">{t('adm.studio.after')}</span>
              </>
            )}
            {busy && <span className="st-busy"><span className="spinner" /> {t('adm.studio.rendering')}</span>}
          </div>
          {cut === 'fallback' && <p className="small muted"><Icon name="info" size={14} /> {t('adm.studio.cutFallback')}</p>}
          {media?.quality?.warnings?.length ? <div className="row-wrap">{media.quality.warnings.map((w) => <span key={w} className="badge badge-warn">{t(`adm.quality.${w}`)}</span>)}</div> : null}
          {multi && <p className="small muted"><Icon name="info" size={14} /> {t('adm.studio.multiHint', { n: ids.length })}</p>}
        </div>

        <div className="st-panel">
          <div>
            <div className="small muted" style={{ marginBottom: 6 }}><b>{t('adm.studio.presets')}</b></div>
            <div className="chips" style={{ flexWrap: 'wrap', overflow: 'visible' }}>
              {PRESETS.map((p) => <button key={p.key} className="chip" onClick={() => setD({ ...EMPTY, ...p.patch })}><Icon name={p.icon} size={15} />{t(`adm.studio.preset.${p.key}`)}</button>)}
            </div>
          </div>

          <Group title={t('adm.studio.g.framing')} icon="scan" open>
            <div className="row-wrap">
              <button className="btn btn-soft btn-sm" onClick={() => set({ rotate: (d.rotate + 270) % 360 })}><Icon name="refresh" size={16} style={{ transform: 'scaleX(-1)' }} />90°</button>
              <button className="btn btn-soft btn-sm" onClick={() => set({ rotate: (d.rotate + 90) % 360 })}><Icon name="refresh" size={16} />90°</button>
              <button className="btn btn-soft btn-sm" onClick={() => set({ flip: !d.flip })} aria-pressed={d.flip}>{t('adm.studio.flip')}</button>
            </div>
            <Slider label={t('adm.studio.straighten')} value={d.straighten} min={-15} max={15} step={0.5} unit="°" onChange={(v) => set({ straighten: v })} />
            <div>
              <div className="small"><b>{t('adm.studio.aspect')}</b></div>
              <div className="row-wrap" style={{ marginTop: 6 }}>{ASPECTS.map((a) => <button key={a || 'o'} className={`chip ${d.aspect === a ? 'active' : ''}`} onClick={() => set({ aspect: a })}>{a || t('adm.studio.original')}</button>)}</div>
            </div>
            <Slider label={t('adm.studio.zoom')} value={d.zoom} min={1} max={4} step={0.1} unit="×" onChange={(v) => set({ zoom: round(v) })} />
            {d.zoom > 1 && <>
              <Slider label={t('adm.studio.moveX')} value={round(d.cx)} min={0} max={1} step={0.01} onChange={(v) => set({ cx: v })} />
              <Slider label={t('adm.studio.moveY')} value={round(d.cy)} min={0} max={1} step={0.01} onChange={(v) => set({ cy: v })} />
            </>}
          </Group>

          <Group title={t('adm.studio.g.background')} icon="image" open>
            <Switch label={t('adm.studio.removeBg')} checked={d.removeBackground} onChange={(v) => set({ removeBackground: v, bg: v && d.bg === 'original' ? 'white' : d.bg })} />
            <div className="row-wrap">
              {['original', 'white', 'color', 'gradient', 'scene', 'transparent'].map((b) => <button key={b} className={`chip ${d.bg === b ? 'active' : ''}`} onClick={() => set({ bg: b })}>{t(`adm.studio.bg.${b}`)}</button>)}
            </div>
            {(d.bg === 'color' || d.bg === 'gradient') && (
              <div className="row-wrap">
                <label className="row small"><input type="color" value={d.color} onChange={(e) => set({ color: e.target.value.toUpperCase() })} className="st-color" /> {t('adm.studio.color1')}</label>
                {d.bg === 'gradient' && <label className="row small"><input type="color" value={d.color2} onChange={(e) => set({ color2: e.target.value.toUpperCase() })} className="st-color" /> {t('adm.studio.color2')}</label>}
              </div>
            )}
            {d.bg === 'scene' && <div className="st-scenes">{SCENES.map((s) => <button key={s} className={d.scene === s ? 'on' : ''} style={{ background: SCENE_CSS[s] }} onClick={() => set({ scene: s })} aria-label={t(`adm.studio.scene.${s}`)}><span>{t(`adm.studio.scene.${s}`)}</span></button>)}</div>}
            {d.removeBackground && <Switch label={t('adm.studio.shadow')} checked={d.shadow} onChange={(v) => set({ shadow: v })} />}
            <Slider label={t('adm.studio.padding')} value={d.padding} min={0} max={30} unit="%" onChange={(v) => set({ padding: v })} />
          </Group>

          <Group title={t('adm.studio.g.light')} icon="sun">
            <Switch label={t('adm.studio.auto')} checked={d.auto} onChange={(v) => set({ auto: v })} />
            <Slider label={t('adm.studio.brightness')} value={d.brightness} min={-50} max={50} onChange={(v) => set({ brightness: v })} />
            <Slider label={t('adm.studio.contrast')} value={d.contrast} min={-50} max={50} onChange={(v) => set({ contrast: v })} />
            <Slider label={t('adm.studio.saturation')} value={d.saturation} min={-100} max={100} onChange={(v) => set({ saturation: v })} />
            <Slider label={t('adm.studio.sharpness')} value={d.sharpness} min={0} max={100} onChange={(v) => set({ sharpness: v })} />
          </Group>

          <Group title={t('adm.studio.g.frame')} icon="paint">
            <div className="st-frames">
              <button className={!d.frameId ? 'on' : ''} onClick={() => set({ frameId: '' })}><span className="st-none"><Icon name="x" size={18} /></span><small>{t('adm.studio.noFrame')}</small></button>
              {frames.map((f) => <button key={f.id} className={d.frameId === f.id ? 'on' : ''} onClick={() => set({ frameId: f.id })}><FramePreview frame={f} /><small>{frameName(f)}</small></button>)}
            </div>
          </Group>

          <Group title={t('adm.studio.g.badge')} icon="tag">
            <input className="input" maxLength={24} value={d.badgeText} placeholder={t('adm.studio.badgeText')} onChange={(e) => set({ badgeText: e.target.value })} />
            {d.badgeText && (
              <div className="row-wrap">
                <input type="color" className="st-color" value={d.badgeColor} onChange={(e) => set({ badgeColor: e.target.value.toUpperCase() })} aria-label={t('adm.studio.color1')} />
                <select className="select" style={{ width: 'auto' }} value={d.badgePos} onChange={(e) => set({ badgePos: e.target.value })}>{POSITIONS.map((p) => <option key={p} value={p}>{t(`adm.studio.pos.${p}`)}</option>)}</select>
              </div>
            )}
            <Switch label={t('adm.studio.watermark')} checked={d.watermark} onChange={(v) => set({ watermark: v })} />
          </Group>

          {!multi && media && (
            <Group title={t('adm.studio.g.history')} icon="clock">
              {media.history?.length ? (
                <div className="stack" style={{ gap: 8 }}>
                  {media.history.map((h) => (
                    <div key={h.id} className="spread st-hist">
                      <div style={{ minWidth: 0 }}><b className="small">{t('adm.studio.version')}</b><div className="muted small">{languages.length ? new Date(h.createdAt).toLocaleString(locale) : h.createdAt}</div></div>
                      <button className="btn btn-soft btn-sm" onClick={() => revert(h.id)} disabled={saving}>{t('adm.studio.restore')}</button>
                    </div>
                  ))}
                </div>
              ) : <p className="muted small">{t('adm.studio.noHistory')}</p>}
              <button className="btn btn-ghost btn-sm" onClick={() => revert()} disabled={saving}><Icon name="return" size={16} />{t('adm.studio.toOriginal')}</button>
            </Group>
          )}
        </div>
      </div>
    </Modal>
  );
}

/** Petit aperçu CSS d'un cadre (sans image) pour choisir plus vite. */
export function FramePreview({ frame }: { frame: Pick<FrameRow, 'style' | 'config'> }) {
  const c = frame.config?.color || '#531B24';
  const paper = frame.config?.paper || '#FFFFFF';
  const accent = frame.config?.accent || '#C9A45C';
  const base = { width: '100%', aspectRatio: '1', display: 'block' } as const;
  const photo = 'linear-gradient(135deg,#e8c9cf,#c98b97)';
  switch (frame.style) {
    case 'passepartout': return <span style={{ ...base, background: paper, border: `2px solid ${c}`, padding: '16%', boxSizing: 'border-box' }}><i style={{ display: 'block', height: '100%', background: photo }} /></span>;
    case 'arch': return <span style={{ ...base, background: paper, padding: '10%', boxSizing: 'border-box' }}><i style={{ display: 'block', height: '100%', background: photo, borderRadius: '999px 999px 6px 6px', border: `2px solid ${c}` }} /></span>;
    case 'polaroid': return <span style={{ ...base, background: paper, padding: '9% 9% 24%', boxSizing: 'border-box', boxShadow: '0 2px 8px rgba(0,0,0,.2)' }}><i style={{ display: 'block', height: '100%', background: photo }} /></span>;
    case 'showcase': return <span style={{ ...base, background: c, padding: '8%', boxSizing: 'border-box' }}><i style={{ display: 'block', height: '100%', background: photo, border: `2px solid ${accent}` }} /></span>;
    case 'holiday': return <span style={{ ...base, background: `repeating-linear-gradient(45deg,${c} 0 8px,${accent} 8px 16px)`, padding: '9%', boxSizing: 'border-box' }}><i style={{ display: 'block', height: '100%', background: photo }} /></span>;
    default: return <span style={{ ...base, background: photo, boxSizing: 'border-box', border: `3px solid ${c}`, borderRadius: 10 }} />;
  }
}
