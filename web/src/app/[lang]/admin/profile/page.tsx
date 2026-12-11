'use client';
import { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useI18n } from '@/lib/i18n';
import { Icon } from '@/components/Icon';
import ProfilePage from '@/app/[lang]/(shop)/account/profile/page';
import SecurityPage from '@/app/[lang]/(shop)/account/security/page';
import NotificationsPage from '@/app/[lang]/(shop)/account/notifications/page';

const TABS = [
  { id: 'profile', icon: 'user', key: 'adm.profile.tab.profile' },
  { id: 'security', icon: 'shield', key: 'adm.profile.tab.security' },
  { id: 'notifications', icon: 'bell', key: 'adm.profile.tab.notifications' },
] as const;

function Inner() {
  const { t, href } = useI18n();
  const router = useRouter();
  const q = useSearchParams().get('tab');
  const tab = TABS.some((x) => x.id === q) ? (q as (typeof TABS)[number]['id']) : 'profile';
  return (
    <div className="adm-profile">
      <h1 style={{ marginBottom: 12 }}>{t('adm.profile.title')}</h1>
      <div className="tabs" role="tablist">
        {TABS.map((x) => (
          <button key={x.id} role="tab" aria-selected={tab === x.id} className={`tab ${tab === x.id ? 'active' : ''}`}
            onClick={() => router.replace(`${href('/admin/profile')}?tab=${x.id}`, { scroll: false })}>
            <Icon name={x.icon} size={17} /><span>{t(x.key)}</span>
          </button>
        ))}
      </div>
      {tab === 'profile' && <ProfilePage />}
      {tab === 'security' && <SecurityPage />}
      {tab === 'notifications' && <NotificationsPage />}
    </div>
  );
}

/** Profil du personnel : l'administration a son propre espace personnel, sans passer par le compte client. */
export default function AdminProfilePage() {
  return <Suspense fallback={null}><Inner /></Suspense>;
}
