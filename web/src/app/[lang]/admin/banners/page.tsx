'use client';
import { useMemo } from 'react';
import { useI18n } from '@/lib/i18n';
import { Crud, type CrudConfig } from '@/components/admin/Crud';
import { ActiveBadge } from '@/components/admin/cells';
import { pick } from '@/lib/admin';
import { fileUrl } from '@/lib/format';

export default function BannersPage() {
  const { t, locale } = useI18n();
  const cfg: CrudConfig = useMemo(() => ({
    title: t('adm.banners.title'), sub: t('adm.banners.sub'), path: '/admin/banners', perm: 'content.manage', paged: false, search: false, wide: true,
    cols: [
      { key: 'img', label: t('adm.image'), render: (r) => (r.imageUrl ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={fileUrl(String(r.imageUrl)) || ''} alt="" style={{ height: 44, borderRadius: 8 }} /> : '—') },
      { key: 'title', label: t('adm.banners.titleField'), render: (r) => <b>{pick(r.content, locale, 'title') || '—'}</b> },
      { key: 'placement', label: t('adm.banners.placement'), hideMobile: true, render: (r) => t(`adm.banners.place.${r.placement}`) },
      { key: 'active', label: t('adm.status'), render: (r) => <ActiveBadge on={r.isActive} yes={t('adm.active')} no={t('adm.inactive')} /> },
    ],
    fields: [
      { key: 'placement', help: 'bannerPlacement', label: t('adm.banners.placement'), type: 'select', options: ['home', 'category', 'cart'].map((x) => ({ value: x, label: t(`adm.banners.place.${x}`) })) },
      { key: 'title', label: t('adm.banners.titleField'), type: 'i18n' },
      { key: 'subtitle', label: t('adm.banners.subtitle'), type: 'i18n' },
      { key: 'cta', label: t('adm.banners.cta'), type: 'i18n' },
      { key: 'url', label: t('adm.banners.link'), placeholder: '/c/cosmetics' },
      { key: 'imageUrl', label: t('adm.banners.imageDesktop'), type: 'image' },
      { key: 'mobileImageUrl', help: 'bannerImages', label: t('adm.banners.imageMobile'), type: 'image' },
      { key: 'background', label: t('adm.color'), type: 'color' },
      { key: 'position', label: t('adm.position'), type: 'number' },
      { key: 'startsAt', label: t('adm.startsAt'), type: 'datetime' },
      { key: 'endsAt', label: t('adm.endsAt'), type: 'datetime' },
      { key: 'isActive', label: t('adm.active'), type: 'switch' },
    ],
    defaults: { placement: 'home', isActive: true },
    prepare: (r) => {
      const c = (r.content || {}) as Record<string, Record<string, string>>;
      const f = (k: string) => Object.fromEntries(Object.entries(c).map(([l, v]) => [l, v?.[k] || '']));
      return { ...r, title: f('title'), subtitle: f('subtitle'), cta: f('cta') };
    },
    beforeSave: (b) => {
      const t0 = (b.title || {}) as Record<string, string>; const s = (b.subtitle || {}) as Record<string, string>; const c = (b.cta || {}) as Record<string, string>;
      const content: Record<string, Record<string, string>> = {};
      for (const l of new Set([...Object.keys(t0), ...Object.keys(s), ...Object.keys(c)])) content[l] = { title: t0[l] || '', subtitle: s[l] || '', cta: c[l] || '' };
      const o: Record<string, unknown> = { ...b, content }; delete o.title; delete o.subtitle; delete o.cta; return o;
    },
  }), [t, locale]);
  return <Crud cfg={cfg} />;
}
