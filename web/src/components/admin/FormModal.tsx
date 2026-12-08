'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/lib/toast';
import { Modal } from '../Modal';
import { FormFields, toBody, toForm, translateForm, type FieldSpec, type Values } from './form';

/** Fenêtre de formulaire prête à l'emploi : champs décrits par configuration, enregistrement et erreurs gérés. */
export function FormModal({ open, onClose, title, fields, row, defaults, onSubmit, wide, extra, submitLabel }: {
  open: boolean; onClose: () => void; title: ReactNode; fields: FieldSpec[]; row?: Values | null; defaults?: Values;
  onSubmit: (body: Values, raw: Values) => Promise<unknown>; wide?: boolean; extra?: ReactNode; submitLabel?: string;
}) {
  const { t, languages } = useI18n();
  const toast = useToast();
  const locales = languages.filter((l) => l.isActive).map((l) => l.code);
  const [values, setValues] = useState<Values>({});
  const [busy, setBusy] = useState(false);
  const initial = useRef<Values | null>(null);
  useEffect(() => {
    if (!open) return;
    const v = { ...toForm(fields, row || null, locales), ...(row ? {} : defaults || {}) };
    initial.current = v; setValues(v);
    /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [open, row]);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    try {
      const full = await translateForm(fields, values, initial.current, languages);
      await onSubmit(toBody(fields, full), full); toast.ok(t('common.saved')); onClose();
    } catch (err) { toast.error(errorText(err)); }
    setBusy(false);
  };
  return (
    <Modal open={open} onClose={onClose} title={title} wide={wide}>
      <form className="stack" onSubmit={submit}>
        <FormFields fields={fields} values={values} onChange={setValues} editing={!!row} />
        {extra}
        <button className="btn btn-block" disabled={busy}>{busy ? <span className="spinner" /> : submitLabel || t('common.save')}</button>
      </form>
    </Modal>
  );
}
