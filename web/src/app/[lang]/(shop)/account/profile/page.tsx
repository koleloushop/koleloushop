'use client';
import Link from 'next/link';
import { patch } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { Fiche } from '@/components/Fiche';
import { Icon } from '@/components/Icon';
import type { User } from '@/lib/types';

/** Profil : toutes les fiches sont fermées tant qu'on n'a pas appuyé sur « Modifier ». */
export default function ProfilePage() {
  const { t, href } = useI18n();
  const { user, setUser } = useSession();
  if (!user) return null;
  const save = async (v: Record<string, unknown>) => {
    const body = { ...v, phone: v.phone ? String(v.phone) : undefined };
    const next = await patch<User>('/me', body);
    setUser({ ...user, ...next });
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
      <Link href={href('/account/preferences')} className="pref-link lift">
        <span className="fiche-icon"><Icon name="gear" size={19} /></span>
        <span className="grow" style={{ minWidth: 0 }}><b className="small">{t('menu.prefs')}</b><span className="muted xs" style={{ display: 'block' }}>{t('menu.prefsSub')}</span></span>
        <Icon name="chev" size={17} />
      </Link>
    </div>
  );
}
