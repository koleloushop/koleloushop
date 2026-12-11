import type { TFn } from '@/lib/translate';
import type { Bootstrap, User } from '@/lib/types';

export interface NavItem { to: string; icon: string; label: string; sub?: string; badge?: number; exact?: boolean }
export interface NavGroup { key: string; title: string; items: NavItem[] }

/** Rubriques de l'espace client, groupées : achats · mon espace · mon compte. Même liste dans le menu burger, le menu du bureau et la coque du compte. */
export function accountGroups(t: TFn, boot: Pick<Bootstrap, 'features'>, user: Pick<User, 'unreadNotifications'>): NavGroup[] {
  return [
    {
      key: 'shop', title: t('acc.grp.shop'), items: [
        { to: '/account/orders', icon: 'bag', label: t('account.orders') },
        { to: '/account/payments', icon: 'dollar', label: t('pay.tx.title') },
        { to: '/account/returns', icon: 'return', label: t('account.returns') },
        ...(boot.features.wishlist ? [{ to: '/wishlist', icon: 'heart', label: t('nav.favorites') }] : []),
        ...(boot.features.loyalty ? [{ to: '/account/rewards', icon: 'gift', label: t('acc.nav.rewards') }] : []),
      ],
    },
    {
      key: 'space', title: t('acc.grp.space'), items: [
        { to: '/account/messages', icon: 'chat', label: t('account.messages') },
        { to: '/account/notifications', icon: 'bell', label: t('account.notifications'), badge: user.unreadNotifications || 0 },
        { to: '/account/addresses', icon: 'pin', label: t('account.addresses') },
      ],
    },
    {
      key: 'account', title: t('acc.grp.account'), items: [
        { to: '/account/profile', icon: 'user', label: t('account.profile') },
        { to: '/account/security', icon: 'shield', label: t('account.security') },
        { to: '/account/preferences', icon: 'gear', label: t('acc.nav.prefs') },
        { to: '/account/privacy', icon: 'lock', label: t('acc.nav.privacy') },
      ],
    },
  ];
}
