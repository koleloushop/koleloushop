'use client';
import { useEffect, type ReactNode } from 'react';
import { useI18n } from '@/lib/i18n';
import { Icon } from './Icon';

/** Fenêtre modale : feuille glissante sur mobile, boîte centrée sur ordinateur. Échap et clic extérieur pour fermer. */
export function Modal({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const { t } = useI18n();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="overlay sheet" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true">
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="btn btn-icon btn-sm btn-ghost" onClick={onClose} aria-label={t('common.close')}><Icon name="x" size={18} /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

/** Demande de confirmation avant une action sensible. */
export function ConfirmModal({ open, onClose, onConfirm, title, text, confirmLabel, danger, busy }: {
  open: boolean; onClose: () => void; onConfirm: () => void; title: string; text?: ReactNode; confirmLabel: string; danger?: boolean; busy?: boolean;
}) {
  const { t } = useI18n();
  return (
    <Modal open={open} onClose={onClose} title={title} footer={<>
      <button className="btn btn-ghost" onClick={onClose}>{t('common.cancel')}</button>
      <button className={`btn ${danger ? 'btn-danger' : ''}`} onClick={onConfirm} disabled={busy}>{busy ? <span className="spinner" /> : confirmLabel}</button>
    </>}>
      {text && <p className="muted">{text}</p>}
    </Modal>
  );
}
