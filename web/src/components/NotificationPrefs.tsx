'use client';
import { useEffect, useState } from 'react';
import { get, put, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/lib/toast';
import { useBootstrapClient } from './BootstrapContext';
import { Icon } from './Icon';
import { pushSupported, pushState, subscribePush, unsubscribePush } from '@/lib/push';

interface Pref { event: string; essential: boolean; marketing: boolean; email: boolean; push: boolean }

/** Réglages des notifications : alertes sur cet appareil + choix par type d'événement (e-mail / notification). */
export function NotificationPrefs() {
  const { t } = useI18n();
  const toast = useToast();
  const boot = useBootstrapClient();
  const [prefs, setPrefs] = useState<Pref[] | null>(null);
  const [push, setPush] = useState<'unsupported' | 'denied' | 'off' | 'on'>('off');

  useEffect(() => { void get<Pref[]>('/me/notification-preferences').then(setPrefs).catch(() => setPrefs([])); }, []);
  useEffect(() => { void pushState().then(setPush); }, []);

  const groups = (() => {
    const m = new Map<string, Pref[]>();
    for (const p of prefs || []) if (!p.essential) { const c = p.event.split('.')[0]; (m.get(c) || m.set(c, []).get(c)!).push(p); }
    return [...m.entries()];
  })();
  const toggle = async (p: Pref, key: 'email' | 'push') => {
    if (!prefs || (p.essential && key === 'email')) return;
    const next = prefs.map((x) => (x.event === p.event ? { ...x, [key]: !x[key] } : x));
    setPrefs(next);
    try { await put('/me/notification-preferences', { items: next.map((x) => ({ event: x.event, email: x.email, push: x.push })) }); } catch (e) { toast.error(errorText(e)); setPrefs(prefs); }
  };
  const setGroup = async (rows: Pref[], key: 'email' | 'push', value: boolean) => {
    if (!prefs) return;
    const ids = new Set(rows.filter((r) => !(r.essential && key === 'email')).map((r) => r.event));
    const next = prefs.map((x) => (ids.has(x.event) ? { ...x, [key]: value } : x));
    setPrefs(next);
    try { await put('/me/notification-preferences', { items: next.map((x) => ({ event: x.event, email: x.email, push: x.push })) }); } catch (e) { toast.error(errorText(e)); setPrefs(prefs); }
  };
  const enablePush = async () => {
    try { await subscribePush(boot.pushPublicKey); setPush('on'); toast.ok(t('acc.notif.pushOn')); } catch (e) { toast.error(errorText(e)); void pushState().then(setPush); }
  };
  const disablePush = async () => { try { await unsubscribePush(); setPush('off'); } catch (e) { toast.error(errorText(e)); } };

  return (
    <div className="stack">
      <div className="card">
        <div className="spread"><div className="row"><span className="fiche-icon"><Icon name="bell" size={19} /></span><div><b>{t('acc.notif.pushTitle')}</b><div className="muted xs">{push === 'unsupported' ? t('acc.notif.pushUnsupported') : push === 'denied' ? t('acc.notif.pushDenied') : t('acc.notif.pushText')}</div></div></div>
          {pushSupported() && push !== 'denied' && push !== 'unsupported' && (push === 'on' ? <button className="btn btn-ghost btn-sm" onClick={disablePush}>{t('acc.notif.pushOff')}</button> : <button className="btn btn-sm" onClick={enablePush}>{t('acc.notif.pushEnable')}</button>)}
        </div>
      </div>
      {!prefs ? <div className="skeleton" style={{ height: 200 }} /> : (
        <>
          <div className="spread muted xs" style={{ padding: '0 6px', fontWeight: 800 }}><span />
            <span className="row" style={{ gap: 18, paddingRight: 18 }}><span className="row" style={{ gap: 4 }}><Icon name="mail" size={14} />E-mail</span><span className="row" style={{ gap: 4 }}><Icon name="bell" size={14} />Push</span></span>
          </div>
          {groups.map(([cat, rows]) => {
            const all = (k: 'email' | 'push') => rows.every((r) => r[k]);
            return (
              <div key={cat} className="card card-pad-0 pref-grp">
                {rows.length > 1 && <div className="spread pref-grp-head" style={{ flexWrap: 'nowrap', gap: 12 }}>
                  <b className="small">{t(`notif.cat.${cat}`)}</b>
                  <div className="row" style={{ gap: 18, flex: 'none' }}>
                    <span className="switch" title={t('pref.notifAll')}><input type="checkbox" aria-label={`${t(`notif.cat.${cat}`)} e-mail — ${t('pref.notifAll')}`} checked={all('email')} onChange={() => setGroup(rows, 'email', !all('email'))} /><span /></span>
                    <span className="switch" title={t('pref.notifAll')}><input type="checkbox" aria-label={`${t(`notif.cat.${cat}`)} push — ${t('pref.notifAll')}`} checked={all('push')} onChange={() => setGroup(rows, 'push', !all('push'))} /><span /></span>
                  </div>
                </div>}
                {rows.map((p) => <Row key={p.event} p={p} toggle={toggle} />)}
              </div>
            );
          })}
          {prefs.some((p) => p.essential) && (
            <details className="card card-pad-0 pref-ess">
              <summary><Icon name="shield" size={17} /><span className="grow"><b className="small">{t('pref.notifEssential', { count: prefs.filter((p) => p.essential).length })}</b><span className="muted xs" style={{ display: 'block' }}>{t('pref.notifEssentialHint')}</span></span><Icon name="down" size={16} /></summary>
              {prefs.filter((p) => p.essential).map((p) => <Row key={p.event} p={p} toggle={toggle} />)}
            </details>
          )}
        </>
      )}
    </div>
  );
}

function Row({ p, toggle }: { p: Pref; toggle: (p: Pref, k: 'email' | 'push') => void }) {
  const { t } = useI18n();
  return (
    <div className="spread" style={{ padding: '14px 18px', borderTop: '1px solid var(--border)', flexWrap: 'nowrap', gap: 12 }}>
      <div style={{ minWidth: 0, flex: 1 }}><b className="small">{t(`notif.${p.event}`)}</b>{p.marketing && <div className="muted xs">{t('acc.notif.marketing')}</div>}</div>
      <div className="row" style={{ gap: 18, flex: 'none' }}>
        <span className="switch"><input type="checkbox" aria-label={`${t(`notif.${p.event}`)} e-mail`} checked={p.email} disabled={p.essential} onChange={() => toggle(p, 'email')} /><span /></span>
        <span className="switch"><input type="checkbox" aria-label={`${t(`notif.${p.event}`)} push`} checked={p.push} onChange={() => toggle(p, 'push')} /><span /></span>
      </div>
    </div>
  );
}
