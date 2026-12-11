'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useI18n } from '@/lib/i18n';
import { usePwa } from '@/lib/pwa';
import { COOKIE_CONSENT } from '@/lib/config';
import { useBootstrapClient } from './BootstrapContext';
import { Icon } from './Icon';
import { Modal } from './Modal';

/** Étapes d'installation sur iPhone / iPad (Safari n'a pas de bouton d'installation automatique). */
function IosSteps({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const steps = [['share', t('pwa.ios.1')], ['plus', t('pwa.ios.2')], ['check', t('pwa.ios.3')]] as const;
  return (
    <Modal open={open} onClose={onClose} title={t('pwa.ios.title')}>
      <ol className="stack" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
        {steps.map(([icon, text], i) => (
          <li key={i} className="row rise" style={{ gap: 14, ['--i' as string]: i }}>
            <span className="fiche-icon"><Icon name={icon} size={20} /></span><span>{text}</span>
          </li>
        ))}
      </ol>
    </Modal>
  );
}

/** Bouton « Installer l'application » (pied de page) : visible seulement si l'installation est possible. */
export function InstallButton({ className = 'link-btn small' }: { className?: string }) {
  const { t } = useI18n();
  const pwa = usePwa();
  const [steps, setSteps] = useState(false);
  if (!pwa.installable) return null;
  return (
    <>
      <button type="button" className={className} onClick={async () => { if ((await pwa.install()) === 'ios') setSteps(true); }}><Icon name="download" size={15} /> {t('pwa.install')}</button>
      <IosSteps open={steps} onClose={() => setSteps(false)} />
    </>
  );
}

/** Invitation flottante : apparaît après quelques secondes sur la boutique, « plus tard » est mémorisé 14 jours. */
export function InstallPrompt() {
  const { t } = useI18n();
  const boot = useBootstrapClient();
  const pwa = usePwa();
  const path = usePathname();
  const [ready, setReady] = useState(false);
  const [steps, setSteps] = useState(false);
  const [consented, setConsented] = useState(false);
  useEffect(() => { const id = setTimeout(() => setReady(true), 20_000); return () => clearTimeout(id); }, []);
  // Ne se superpose jamais à la bannière de cookies : on attend que le visiteur l'ait traitée.
  useEffect(() => {
    const check = () => { try { setConsented(!!localStorage.getItem(COOKIE_CONSENT)); } catch { setConsented(true); } };
    check();
    const id = setInterval(check, 1500);
    return () => clearInterval(id);
  }, []);
  const hidden = /\/(admin|checkout|login|register)(\/|$)/.test(path);
  const show = ready && consented && pwa.installable && !pwa.snoozed && !hidden;
  const name = boot.settings.store.name;
  return (
    <>
      {show && (
        <aside className="install-card pop-in" role="dialog" aria-label={t('pwa.install')}>
          <button type="button" className="install-x" aria-label={t('pwa.later')} onClick={pwa.snooze}><Icon name="x" size={16} /></button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/icon-192.png" alt="" width={52} height={52} />
          <div className="grow"><b>{t('pwa.title', { name })}</b><p className="muted small">{t('pwa.text')}</p></div>
          <button type="button" className="btn btn-sm" onClick={async () => { if ((await pwa.install()) === 'ios') setSteps(true); pwa.snooze(); }}>{t('pwa.go')}</button>
        </aside>
      )}
      <IosSteps open={steps} onClose={() => setSteps(false)} />
    </>
  );
}
