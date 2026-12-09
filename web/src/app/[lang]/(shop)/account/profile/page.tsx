'use client';
import { patch } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { Fiche } from '@/components/Fiche';
import type { User } from '@/lib/types';

/** Profil : toutes les fiches sont fermées tant qu'on n'a pas appuyé sur « Modifier ». */
export default function ProfilePage() {
  const { t, languages, locale, switchLocale } = useI18n();
  const { user, setUser } = useSession();
  if (!user) return null;
  const save = async (v: Record<string, unknown>) => {
    const body = { ...v, phone: v.phone ? String(v.phone) : undefined };
    const next = await patch<User>('/me', body);
    setUser({ ...user, ...next });
    if (typeof v.locale === 'string' && v.locale !== locale) switchLocale(v.locale);
  };
  return (
    <div className="stack">
      <h1>{t('account.profile')}</h1>
      <Fiche title={t('acc.profile.identity')} icon="user" values={{ ...user }} onSave={save} fields={[
        { key: 'firstName', label: t('address.firstName'), required: true, half: true },
        { key: 'lastName', label: t('address.lastName'), required: true, half: true },
        { key: 'email', label: t('auth.email'), readOnly: true, span2: true },
        { key: 'phone', label: t('address.phone'), type: 'tel', span2: true },
      ]} />
      <Fiche title={t('acc.profile.prefs')} icon="gear" values={{ ...user }} onSave={save} fields={[
        { key: 'locale', label: t('account.language'), type: 'select', options: languages.map((l) => ({ value: l.code, label: l.name })) },
        { key: 'theme', label: t('account.theme'), type: 'select', options: ['light', 'dark', 'system'].map((m) => ({ value: m, label: t(`account.theme.${m}`) })) },
        { key: 'unitSystem', label: t('acc.profile.units'), type: 'select', options: [{ value: 'imperial', label: t('acc.profile.imperial') }, { value: 'metric', label: t('acc.profile.metric') }] },
      ]} />
    </div>
  );
}
