'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { post, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { AuthCard } from '@/components/AuthCard';
import { Icon } from '@/components/Icon';

function Magic() {
  const sp = useSearchParams();
  const router = useRouter();
  const { t, href } = useI18n();
  const { adopt } = useSession();
  const [error, setError] = useState('');
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    const email = sp.get('email') || '';
    const code = sp.get('code') || '';
    post<{ accessToken: string }>('/auth/magic-link/consume', { email, code }, { auth: false }).then(async (r) => { const me = await adopt(r, 'magic'); router.replace(href(me?.isStaff ? '/admin' : '/account')); }).catch((e) => setError(errorText(e)));
  }, [sp, adopt, router, href]);
  return (
    <AuthCard title={t('auth.magicTitle')} icon="sparkles">
      {error ? <div className="alert alert-danger"><Icon name="alert" size={18} />{error}</div> : <div className="center"><span className="spinner" style={{ width: 36, height: 36 }} /></div>}
    </AuthCard>
  );
}
export default function MagicPage() { return <Suspense fallback={null}><Magic /></Suspense>; }
