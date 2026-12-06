'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { get } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { Icon } from '@/components/Icon';
import { PageHead, Stat, StatusBadge, Tabs } from '@/components/admin/ui';

interface Dash {
  today: { orders: number; salesCents: number; averageCents: number }; week: { orders: number; salesCents: number }; month: { orders: number; salesCents: number };
  period: { orders: number; salesCents: number; averageCents: number }; previous: { orders: number; salesCents: number };
  goal: { targetCents: number; percent: number }; series: { day: string; orders: number; cents: number }[];
  todo: { toShip: number; late: number; unreadMessages: number; returns: number; pendingReviews: number; lowStock: number; expiringLots: number };
  recentOrders: { id: string; number: string; status: string; totalCents: number; paidAt: string; customer: string; state: string }[];
  topProducts: { productId: string; name: string; units: number; cents: number }[];
  newCustomers: number; searchesWithoutResult: { query: string; count: number }[];
}
interface Setup { done: number; total: number; steps: { key: string; label: string; done: boolean }[] }

export default function Dashboard() {
  const { t, href, money, date } = useI18n();
  const { user, can } = useSession();
  const [days, setDays] = useState<'7' | '30' | '90'>('30');
  const [d, setD] = useState<Dash | null>(null);
  const [setup, setSetup] = useState<Setup | null>(null);

  useEffect(() => { setD(null); void get<Dash>('/admin/dashboard', { days }).then(setD).catch(() => undefined); }, [days]);
  useEffect(() => { void get<Setup>('/admin/setup').then(setSetup).catch(() => undefined); }, []);

  const max = Math.max(1, ...(d?.series.map((s) => s.cents) || [1]));
  const delta = d && d.previous.salesCents > 0 ? Math.round(((d.period.salesCents - d.previous.salesCents) / d.previous.salesCents) * 100) : null;
  const todo = d ? [
    { k: 'toShip', icon: 'truck', label: t('adm.dash.toShip'), n: d.todo.toShip, to: '/admin/orders?toShip=1', tone: 'warn' as const },
    { k: 'late', icon: 'clock', label: t('adm.dash.late'), n: d.todo.late, to: '/admin/orders?late=1', tone: 'danger' as const },
    { k: 'msg', icon: 'chat', label: t('adm.dash.messages'), n: d.todo.unreadMessages, to: '/admin/messages', tone: 'warn' as const },
    { k: 'ret', icon: 'return', label: t('adm.dash.returns'), n: d.todo.returns, to: '/admin/returns', tone: 'warn' as const },
    { k: 'rev', icon: 'star', label: t('adm.dash.reviews'), n: d.todo.pendingReviews, to: '/admin/reviews', tone: 'warn' as const },
    { k: 'low', icon: 'box', label: t('adm.dash.lowStock'), n: d.todo.lowStock, to: '/admin/inventory?filter=low', tone: 'warn' as const },
    { k: 'exp', icon: 'calendar', label: t('adm.dash.expiring'), n: d.todo.expiringLots, to: '/admin/inventory?filter=expiring', tone: 'danger' as const },
  ] : [];

  return (
    <div className="stack">
      <PageHead title={t('adm.dash.hello', { name: user?.firstName || '' })} sub={t('adm.dash.sub')} actions={<Tabs value={days} onChange={setDays} items={[{ key: '7', label: t('adm.dash.d7') }, { key: '30', label: t('adm.dash.d30') }, { key: '90', label: t('adm.dash.d90') }]} />} />

      <div className="adm-quick rise">
        {[
          { to: '/admin/products/new', icon: 'plus', label: t('bar.newProduct'), perm: 'catalog.write', strong: true },
          { to: '/admin/products?express=1', icon: 'sparkles', label: t('bar.express'), perm: 'catalog.write' },
          { to: '/admin/categories', icon: 'grid', label: t('bar.categories'), perm: 'catalog.write' },
          { to: '/admin/orders', icon: 'bag', label: t('bar.orders'), perm: 'orders.read' },
          { to: '/admin/coupons', icon: 'ticket', label: t('adm.n.coupons'), perm: 'marketing.manage' },
          { to: '/', icon: 'store', label: t('adm.viewShop'), perm: 'dashboard.read' },
        ].filter((x) => can(x.perm)).map((x) => <Link key={x.to} href={href(x.to)} className={`adm-quick-btn ${x.strong ? 'strong' : ''}`}><Icon name={x.icon} size={18} />{x.label}</Link>)}
      </div>

      {setup && setup.done < setup.total && (
        <div className="card rise">
          <div className="spread"><div className="card-title" style={{ margin: 0 }}><Icon name="spark" size={18} />{t('adm.setup.title')}</div><b className="small">{setup.done}/{setup.total}</b></div>
          <div className="progress" style={{ margin: '10px 0' }}><i style={{ width: `${(setup.done / setup.total) * 100}%` }} /></div>
          <div className="row-wrap">{setup.steps.filter((s) => !s.done).slice(0, 6).map((s) => <span key={s.key} className="badge badge-warn"><Icon name="alert" size={11} />{s.label}</span>)}</div>
          <Link className="btn btn-soft btn-sm" style={{ marginTop: 12 }} href={href('/admin/settings')}>{t('adm.setup.go')}<Icon name="chev" size={15} /></Link>
        </div>
      )}

      {!d ? <div className="adm-stats">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: 100 }} />)}</div> : (
        <>
          <div className="adm-stats">
            <Stat icon="dollar" label={t('adm.dash.salesPeriod')} value={money(d.period.salesCents)} sub={delta !== null ? `${delta >= 0 ? '▲' : '▼'} ${Math.abs(delta)} % ${t('adm.dash.vsPrev')}` : undefined} tone={delta !== null && delta < 0 ? 'danger' : 'ok'} />
            <Stat icon="bag" label={t('adm.dash.ordersPeriod')} value={d.period.orders} sub={t('adm.dash.avg', { amount: money(d.period.averageCents) })} />
            <Stat icon="clock" label={t('adm.dash.today')} value={money(d.today.salesCents)} sub={t('adm.dash.nOrders', { n: d.today.orders })} />
            <Stat icon="users" label={t('adm.dash.newCustomers')} value={d.newCustomers} />
          </div>

          <div className="card">
            <div className="spread"><div className="card-title" style={{ margin: 0 }}><Icon name="chart" size={18} />{t('adm.dash.sales')}</div><span className="muted xs">{t('adm.dash.goal', { percent: d.goal.percent, amount: money(d.goal.targetCents) })}</span></div>
            <div className="progress" style={{ margin: '10px 0 16px' }}><i style={{ width: `${Math.min(100, d.goal.percent)}%` }} /></div>
            <div className="adm-bars" role="img" aria-label={t('adm.dash.sales')}>
              {d.series.slice(-Number(days)).map((s, i) => <i key={s.day} title={`${date(s.day)} — ${money(s.cents)} · ${s.orders}`} style={{ height: `${Math.max(3, (s.cents / max) * 100)}%`, animationDelay: `${i * 12}ms` }} />)}
            </div>
          </div>

          <div className="adm-stats">
            {todo.map((x) => <Stat key={x.k} icon={x.icon} label={x.label} value={x.n} tone={x.n > 0 ? x.tone : undefined} onClick={() => { window.location.href = href(x.to); }} />)}
          </div>

          <div className="adm-split">
            <div className="card">
              <div className="spread"><div className="card-title" style={{ margin: 0 }}><Icon name="bag" size={18} />{t('adm.dash.recent')}</div><Link className="small" href={href('/admin/orders')}>{t('common.seeMore')}</Link></div>
              {d.recentOrders.length === 0 ? <p className="muted small" style={{ marginTop: 12 }}>{t('adm.dash.noOrders')}</p> : d.recentOrders.map((o) => (
                <Link key={o.id} href={href(`/admin/orders/${o.id}`)} className="row" style={{ padding: '12px 0', borderTop: '1px solid var(--border)', color: 'inherit', textDecoration: 'none' }}>
                  <div className="grow" style={{ minWidth: 0 }}><b>{o.number}</b> <span className="muted small">· {o.customer} {o.state ? `(${o.state})` : ''}</span><div className="muted xs">{date(o.paidAt)}</div></div>
                  <div style={{ textAlign: 'right' }}><b>{money(o.totalCents)}</b><div><StatusBadge status={o.status} /></div></div>
                </Link>
              ))}
            </div>
            <div className="stack">
              <div className="card">
                <div className="card-title"><Icon name="flame" size={18} />{t('adm.dash.top')}</div>
                {d.topProducts.length === 0 ? <p className="muted small">{t('adm.dash.noOrders')}</p> : d.topProducts.map((p) => <div key={p.productId} className="kv small"><span className="truncate">{p.name}</span><b>{p.units} × · {money(p.cents)}</b></div>)}
              </div>
              {d.searchesWithoutResult.length > 0 && (
                <div className="card">
                  <div className="card-title"><Icon name="search" size={18} />{t('adm.dash.noResult')}</div>
                  <div className="row-wrap">{d.searchesWithoutResult.map((s) => <span key={s.query} className="badge badge-warn">{s.query} · {s.count}</span>)}</div>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
