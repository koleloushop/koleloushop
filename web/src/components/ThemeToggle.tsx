'use client';
import { useTheme } from '@/lib/theme';
import { useT } from '@/lib/i18n';
import { Icon } from './Icon';

export function ThemeToggle() {
  const { resolved, toggle } = useTheme();
  const t = useT();
  return (
    <button className="hbtn" onClick={toggle} aria-label={resolved === 'dark' ? t('account.theme.light') : t('account.theme.dark')}>
      <Icon name={resolved === 'dark' ? 'sun' : 'moon'} size={21} />
    </button>
  );
}
