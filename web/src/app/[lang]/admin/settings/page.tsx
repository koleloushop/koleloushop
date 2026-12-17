'use client';
import { useCallback, useEffect, useState } from 'react';
import { get, patch, post, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/lib/toast';
import { useSession } from '@/lib/session';
import { Icon } from '@/components/Icon';
import { Fiche, type FicheField } from '@/components/Fiche';
import { PageHead } from '@/components/admin/ui';
import { SetupCard, refreshSetup } from '@/components/admin/Setup';
import { autoTranslate, contentLocales } from '@/lib/content-locale';
import { useTheme, type ThemeMode } from '@/lib/theme';
import type { User } from '@/lib/types';

type Obj = Record<string, unknown>;
type Settings = Record<string, Obj>;
interface Flag { key: string; enabled: boolean; label: string; version: string }
const JOBS = ['release-reservations', 'publish', 'campaigns', 'abandoned-carts', 'review-requests', 'back-in-stock', 'price-drops', 'unshipped', 'daily-summary', 'clearance', 'compliance', 'cleanup'];
const dollars = (c: unknown) => (c === null || c === undefined || c === '' ? '' : Number((Number(c) / 100).toFixed(2)));
const cents = (d: unknown) => Math.round(Number(d || 0) * 100);
const str = (v: unknown) => String(v ?? '');

/** Un groupe de réglages = une fiche fermée par défaut ; « Modifier » ouvre les champs. */
function Group({ group, title, icon, settings, fields, read, write, reload, canEdit }: {
  group: string; title: string; icon: string; settings: Settings; fields: FicheField[]; read: (v: Obj) => Obj; write: (flat: Obj, current: Obj) => Obj | Promise<Obj>; reload: () => void; canEdit: boolean;
}) {
  const cur = settings[group] || {};
  return (
    <div id={`g-${group}`} style={{ scrollMarginTop: 80 }}>
      <Fiche title={title} icon={icon} canEdit={canEdit} fields={fields} values={read(cur)} onSave={async (flat) => { await patch(`/admin/settings/${group}`, await write(flat, cur)); reload(); void refreshSetup(); }} />
    </div>
  );
}

/**
 * Préférences d'affichage de la personne connectée (thème, langue) : accessibles à toute l'équipe.
 * Fiche fermée par défaut, comme les autres réglages.
 */
function DisplayPrefs() {
  const { t, languages, locale, switchLocale } = useI18n();
  const { mode, setMode } = useTheme();
  const { user, setUser } = useSession();
  const save = async (v: Obj) => {
    const theme = (['light', 'dark', 'system'].includes(String(v.theme)) ? v.theme : 'system') as ThemeMode;
    const lang = String(v.locale || locale);
    setMode(theme);
    try { const next = await patch<User>('/me', { theme, locale: lang }); if (user) setUser({ ...user, ...next }); } catch { /* le choix reste enregistré sur cet appareil */ }
    if (lang !== locale) switchLocale(lang);
  };
  return (
    <div id="prefs" style={{ scrollMarginTop: 80 }}>
      <Fiche title={t('adm.prefs.title')} icon="paint" canEdit values={{ theme: mode, locale }} onSave={save} fields={[
        { key: 'theme', label: t('adm.prefs.theme'), type: 'select', hint: t('adm.prefs.themeHint'), options: (['light', 'dark', 'system'] as const).map((m) => ({ value: m, label: t(`adm.prefs.${m}`) })) },
        { key: 'locale', label: t('adm.prefs.lang'), type: 'select', hint: t('adm.prefs.langHint'), options: languages.filter((l) => l.isActive !== false).map((l) => ({ value: l.code, label: l.name })) },
      ]} />
    </div>
  );
}

export default function SettingsPage() {
  const { t, languages } = useI18n();
  const toast = useToast();
  const { can } = useSession();
  const canEdit = can('settings.manage');
  const [s, setS] = useState<Settings | null>(null);
  const [flags, setFlags] = useState<Flag[]>([]);
  const [running, setRunning] = useState('');
  const load = useCallback(() => { if (!canEdit) return; get<Settings>('/admin/settings').then(setS).catch((e) => toast.error(errorText(e))); }, [toast, canEdit]);
  useEffect(() => { load(); if (canEdit) get<Flag[]>('/admin/features').then(setFlags).catch(() => undefined); }, [load, canEdit]);
  /* Ancres #prefs, #setup, #g-store... : défilement doux une fois la page chargée. */
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
  }, [s]);
  const toggle = async (f: Flag) => { try { await patch(`/admin/features/${f.key}`, { enabled: !f.enabled }); setFlags((x) => x.map((y) => (y.key === f.key ? { ...y, enabled: !f.enabled } : y))); } catch (e) { toast.error(errorText(e)); } };
  const run = async (name: string) => { setRunning(name); try { await post(`/admin/jobs/${name}/run`); toast.ok(t('adm.settings.jobDone')); } catch (e) { toast.error(errorText(e)); } setRunning(''); };
  if (!canEdit) return <div className="stack"><PageHead title={t('adm.settings.title')} sub={t('adm.prefs.sub')} /><div style={{ maxWidth: 640 }}><DisplayPrefs /></div></div>;
  if (!s) return <div className="skeleton" style={{ height: 360, borderRadius: 20 }} />;
  const codes = languages.filter((l) => l.isActive).map((l) => l.code);
  const { main: mainLang, others: otherLangs } = contentLocales(languages);
  const p = { settings: s, reload: load, canEdit };

  return (
    <div className="stack">
      <PageHead title={t('adm.settings.title')} sub={t('adm.settings.sub')} />
      <SetupCard />
      <div className="adm-split">
        <div className="stack">
          <DisplayPrefs />
          <Group {...p} group="store" title={t('adm.settings.store')} icon="store"
            fields={[
              { key: 'name', label: t('adm.settings.storeName'), required: true }, { key: 'legalName', label: t('adm.settings.legalName') },
              { key: 'email', label: t('adm.email'), type: 'email' }, { key: 'phone', label: t('adm.phone'), type: 'tel' },
              { key: 'postalAddress', help: 'sPostal', label: t('adm.settings.postal'), type: 'textarea', span2: true, hint: t('adm.settings.postalHint') },
              { key: 'logoUrl', label: t('adm.settings.logo'), type: 'image' }, { key: 'logoDarkUrl', help: 'sLogos', label: t('adm.settings.logoDark'), type: 'image' }, { key: 'iconUrl', label: t('adm.settings.icon'), type: 'image' },
              { key: 'instagram', label: 'Instagram', type: 'url' }, { key: 'facebook', label: 'Facebook', type: 'url' }, { key: 'tiktok', label: 'TikTok', type: 'url' }, { key: 'whatsapp', label: 'WhatsApp', type: 'tel' },
            ]}
            read={(v) => ({ ...v, ...((v.socials as Obj) || {}) })}
            write={(f, c) => ({ name: f.name, legalName: f.legalName, email: f.email, phone: f.phone, postalAddress: f.postalAddress, logoUrl: f.logoUrl, logoDarkUrl: f.logoDarkUrl, iconUrl: f.iconUrl, socials: { ...((c.socials as Obj) || {}), instagram: str(f.instagram), facebook: str(f.facebook), tiktok: str(f.tiktok), whatsapp: str(f.whatsapp) } })} />

          <Group {...p} group="payments" title={t('adm.settings.payments')} icon="dollar"
            fields={[
              { key: 'stripeEnabled', label: t('adm.settings.stripe'), type: 'switch' }, { key: 'stripePublishableKey', help: 'sStripe', label: t('adm.settings.stripeKey'), placeholder: 'pk_live_…', hint: t('adm.settings.stripeHint') },
              { key: 'paypalEnabled', label: t('adm.settings.paypal'), type: 'switch' }, { key: 'paypalClientId', help: 'sPaypal', label: t('adm.settings.paypalId'), hint: t('adm.settings.paypalHint') },
            ]} read={(v) => v} write={(f) => ({ stripeEnabled: !!f.stripeEnabled, stripePublishableKey: str(f.stripePublishableKey).trim(), paypalEnabled: !!f.paypalEnabled, paypalClientId: str(f.paypalClientId).trim() })} />

          <Group {...p} group="shipping" title={t('adm.settings.shipping')} icon="truck"
            fields={[
              { key: 'handlingDays', help: 'pHandling', label: t('adm.settings.handling'), type: 'number', hint: t('adm.settings.handlingHint') }, { key: 'freeShippingBar', help: 'sFreeBar', label: t('adm.settings.freeBar'), type: 'number', hint: t('adm.settings.freeBarHint') },
              { key: 'originState', help: 'sOrigin', label: t('adm.settings.origin'), hint: t('adm.settings.originHint') },
              { key: 'vacOn', help: 'sVacation', label: t('adm.settings.vacation'), type: 'switch', hint: t('adm.settings.vacationHint') }, { key: 'vacUntil', label: t('adm.settings.vacUntil'), type: 'text', placeholder: 'YYYY-MM-DD' }, { key: 'vacExtra', label: t('adm.settings.vacExtra'), type: 'number' },
              { key: 'vacMsg', label: t('adm.settings.vacMsg'), type: 'text' as const, span2: true, hint: t('adm.i18n.autoHint') },
            ]}
            read={(v) => { const vac = (v.vacation as Obj) || {}; const msg = (vac.message as Obj) || {}; return { handlingDays: v.handlingDays, freeShippingBar: dollars(v.freeShippingBarCents), originState: v.originState, vacOn: vac.enabled, vacUntil: vac.until ? str(vac.until).slice(0, 10) : '', vacExtra: vac.extraDays, vacMsg: str(msg[mainLang]) }; }}
            write={async (f, current) => {
              // Message de vacances saisi en français, traduit dans les autres langues actives.
              const old = (((current.vacation as Obj) || {}).message || {}) as Record<string, string>;
              const msg = (await autoTranslate({ m: { value: { ...old, [mainLang]: str(f.vacMsg) }, initial: old } }, mainLang, otherLangs)).m;
              return { handlingDays: Number(f.handlingDays || 0), freeShippingBarCents: cents(f.freeShippingBar), originState: str(f.originState).toUpperCase(), vacation: { enabled: !!f.vacOn, until: f.vacUntil ? new Date(`${f.vacUntil}T23:59:59`).toISOString() : null, extraDays: Number(f.vacExtra || 0), message: str(f.vacMsg) ? Object.fromEntries(Object.entries(msg).filter(([l, m]) => m && codes.includes(l))) : {} } };
            }} />

          <Group {...p} group="checkout" title={t('adm.settings.checkout')} icon="bag"
            fields={[
              { key: 'guestEnabled', help: 'sGuest', label: t('adm.settings.guest'), type: 'switch', hint: t('adm.settings.guestHint') }, { key: 'requireVerifiedEmail', label: t('adm.settings.verifyEmail'), type: 'switch' },
              { key: 'reservationMinutes', help: 'sReservation', label: t('adm.settings.reservation'), type: 'number', hint: t('adm.settings.reservationHint') }, { key: 'minOrder', help: 'sMinOrder', label: t('adm.settings.minOrder'), type: 'number' },
            ]} read={(v) => ({ ...v, minOrder: dollars(v.minOrderCents) })}
            write={(f) => ({ guestEnabled: !!f.guestEnabled, requireVerifiedEmail: !!f.requireVerifiedEmail, reservationMinutes: Number(f.reservationMinutes || 30), minOrderCents: cents(f.minOrder) })} />

          <Group {...p} group="returns" title={t('adm.settings.returns')} icon="return"
            fields={[
              { key: 'windowDays', help: 'sReturns', label: t('adm.settings.window'), type: 'number' }, { key: 'allowOpenedCosmetics', label: t('adm.settings.opened'), type: 'switch', hint: t('adm.settings.openedHint') },
              { key: 'address', label: t('adm.settings.returnAddress'), type: 'textarea', span2: true, hint: t('adm.settings.returnAddressHint') },
            ]} read={(v) => v} write={(f) => ({ windowDays: Number(f.windowDays || 0), allowOpenedCosmetics: !!f.allowOpenedCosmetics, address: str(f.address) })} />
        </div>

        <div className="stack">
          <Group {...p} group="notifications" title={t('adm.settings.notifications')} icon="bell"
            fields={[
              { key: 'adminEmailsText', help: 'sAdminEmails', label: t('adm.settings.adminEmails'), type: 'textarea', span2: true, hint: t('adm.settings.adminEmailsHint') },
              { key: 'weeklySummaryDay', label: t('adm.settings.summaryDay'), type: 'select', options: [1, 2, 3, 4, 5, 6, 7].map((d) => ({ value: String(d), label: t(`adm.settings.wd${d}`) })) }, { key: 'weeklySummaryHour', label: t('adm.settings.summaryHour'), type: 'number' }, { key: 'abandonedCartHours', label: t('adm.settings.abandoned'), type: 'number' }, { key: 'unshippedAlertHours', label: t('adm.settings.unshipped'), type: 'number' },
            ]} read={(v) => ({ ...v, adminEmailsText: ((v.adminEmails as string[]) || []).join(', '), weeklySummaryDay: String(v.weeklySummaryDay ?? 1), weeklySummaryHour: v.weeklySummaryHour ?? 8 })}
            write={(f) => ({ adminEmails: str(f.adminEmailsText).split(/[,;\s]+/).filter(Boolean), weeklySummaryDay: Math.min(7, Math.max(1, Number(f.weeklySummaryDay || 1))), weeklySummaryHour: Math.min(23, Math.max(0, Number(f.weeklySummaryHour ?? 8))), abandonedCartHours: Number(f.abandonedCartHours || 0), unshippedAlertHours: Number(f.unshippedAlertHours || 0) })} />

          <Group {...p} group="inventory" title={t('adm.settings.clearance')} icon="percent"
            fields={[
              { key: 'clearanceEnabled', label: t('adm.settings.clearanceOn'), type: 'switch' },
              { key: 'rulesText', help: 'sClearance', label: t('adm.settings.clearanceRules'), type: 'textarea', span2: true, hint: t('adm.settings.clearanceHint'), placeholder: '90:40\n30:60' },
            ]} read={(v) => ({ clearanceEnabled: v.clearanceEnabled, rulesText: ((v.clearanceRules as { pct: number; days: number }[]) || []).map((r) => `${r.days}:${r.pct}`).join('\n') })}
            write={(f) => ({ clearanceEnabled: !!f.clearanceEnabled, clearanceRules: str(f.rulesText).split(/\n+/).map((l) => l.trim().split(':').map(Number)).filter((a) => a.length === 2 && a.every((n) => Number.isFinite(n) && n > 0)).map(([days, pct]) => ({ days, pct: Math.min(90, pct) })) })} />

          <Group {...p} group="dashboard" title={t('adm.settings.goal')} icon="chart" fields={[{ key: 'goal', label: t('adm.settings.monthlyGoal'), type: 'number', hint: t('adm.settings.goalHint') }]}
            read={(v) => ({ goal: dollars(v.monthlyGoalCents) })} write={(f) => ({ monthlyGoalCents: cents(f.goal) })} />
          <Group {...p} group="loyalty" title={t('adm.settings.loyalty')} icon="gift" fields={[{ key: 'pointsPerDollar', help: 'sLoyalty', label: t('adm.settings.ppd'), type: 'number', hint: t('adm.settings.ppdHint') }]}
            read={(v) => v} write={(f) => ({ pointsPerDollar: Number(f.pointsPerDollar || 0) })} />
          <Group {...p} group="media" title={t('adm.settings.mediaGroup')} icon="image" fields={[{ key: 'watermarkText', help: 'sWatermark', label: t('adm.settings.watermark'), hint: t('adm.settings.watermarkHint') }]}
            read={(v) => v} write={(f) => ({ watermarkText: str(f.watermarkText).slice(0, 40) })} />

          <div className="card" style={{ padding: 16 }}>
            <h3 className="card-title"><Icon name="bolt" size={18} /> {t('adm.settings.features')}</h3>
            <p className="muted small">{t('adm.settings.featuresHint')}</p>
            <div className="stack" style={{ gap: 8 }}>
              {flags.map((f) => (
                <div key={f.key} className="spread" style={{ gap: 10 }}>
                  <span style={{ minWidth: 0 }}><b className="small">{f.label || f.key}</b> <span className="badge">{f.version}</span></span>
                  <label className="switch"><input type="checkbox" checked={f.enabled} disabled={!canEdit} onChange={() => void toggle(f)} /><span /></label>
                </div>
              ))}
            </div>
          </div>

          {canEdit && <div className="card" style={{ padding: 16 }}>
            <h3 className="card-title"><Icon name="refresh" size={18} /> {t('adm.settings.jobs')}</h3>
            <p className="muted small">{t('adm.settings.jobsHint')}</p>
            <div className="row-wrap">{JOBS.map((j) => <button key={j} className="btn btn-sm btn-soft" disabled={!!running} onClick={() => void run(j)}>{running === j ? <span className="spinner" /> : t(`adm.job.${j}`)}</button>)}</div>
          </div>}
        </div>
      </div>
    </div>
  );
}
