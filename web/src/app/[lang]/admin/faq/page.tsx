'use client';
import { useMemo } from 'react';
import { useI18n } from '@/lib/i18n';
import { Crud, type CrudConfig } from '@/components/admin/Crud';
import { ActiveBadge } from '@/components/admin/cells';
import { pick } from '@/lib/admin';

const TOPICS = ['general', 'orders', 'shipping', 'returns', 'payment', 'account'];

export default function FaqPage() {
  const { t, locale } = useI18n();
  const cfg: CrudConfig = useMemo(() => ({
    title: t('adm.faq.title'), sub: t('adm.faq.sub'), path: '/admin/faq', perm: 'content.manage', paged: false, search: false, wide: true,
    cols: [
      { key: 'q', label: t('adm.faq.question'), render: (r) => <b>{pick({ ...(r.content as object) }, locale, 'question')}</b> },
      { key: 'topic', label: t('adm.faq.topic'), render: (r) => <span className="badge">{t(`adm.faq.topic.${r.topic}`)}</span> },
      { key: 'active', label: t('adm.status'), render: (r) => <ActiveBadge on={r.isActive} yes={t('adm.active')} no={t('adm.inactive')} /> },
    ],
    fields: [
      { key: 'topic', label: t('adm.faq.topic'), type: 'select', options: TOPICS.map((x) => ({ value: x, label: t(`adm.faq.topic.${x}`) })) },
      { key: 'question', label: t('adm.faq.question'), type: 'i18n', required: true },
      { key: 'answer', label: t('adm.faq.answer'), type: 'i18n-area', required: true },
      { key: 'position', label: t('adm.position'), type: 'number' },
      { key: 'isActive', label: t('adm.active'), type: 'switch' },
    ],
    defaults: { topic: 'general', isActive: true },
    prepare: (r) => {
      const c = (r.content || {}) as Record<string, { question?: string; answer?: string }>;
      const question: Record<string, string> = {}; const answer: Record<string, string> = {};
      for (const [l, v] of Object.entries(c)) { question[l] = v.question || ''; answer[l] = v.answer || ''; }
      return { ...r, question, answer };
    },
    beforeSave: (b) => {
      const q = (b.question || {}) as Record<string, string>; const a = (b.answer || {}) as Record<string, string>;
      const content: Record<string, { question: string; answer: string }> = {};
      for (const l of new Set([...Object.keys(q), ...Object.keys(a)])) content[l] = { question: q[l] || '', answer: a[l] || '' };
      const o: Record<string, unknown> = { ...b, content }; delete o.question; delete o.answer; return o;
    },
  }), [t, locale]);
  return <Crud cfg={cfg} />;
}
