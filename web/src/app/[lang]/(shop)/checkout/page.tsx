'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { ApiError, get, post, errorText } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { useCart } from '@/lib/cart';
import { useToast } from '@/lib/toast';
import { uid, cx } from '@/lib/format';
import { Pic } from '@/components/Pic';
import { SITE_URL } from '@/lib/config';
import { AddressForm, AddressView, EMPTY_ADDRESS } from '@/components/AddressForm';
import { Icon } from '@/components/Icon';
import { ProductArt } from '@/components/ProductArt';
import { SimPay, simDefault, simOutcome, type SimCard } from '@/components/SimPay';
import { useBootstrapClient } from '@/components/BootstrapContext';
import type { Address, Quote } from '@/lib/types';

interface Session { orderId: string; number: string; accessToken: string; totalCents: number; paid: boolean; payment: { provider: string; providerRef: string; clientSecret?: string; approveUrl?: string } | null }

function StripeBox({ amount, currency, onReady }: { amount: number; currency: string; onReady: (fn: (create: () => Promise<Session>, ret: string) => Promise<void>) => void }) {
  const stripe = useStripe();
  const elements = useElements();
  useEffect(() => {
    onReady(async (create, returnUrl) => {
      if (!stripe || !elements) throw new Error('Stripe');
      const sub = await elements.submit();
      if (sub.error) throw new Error(sub.error.message);
      const s = await create();
      const clientSecret = s.payment?.clientSecret;
      if (!clientSecret) throw new Error('Stripe');
      const res = await stripe.confirmPayment({ elements, clientSecret, confirmParams: { return_url: `${returnUrl}?order=${s.orderId}&token=${s.accessToken}` } });
      if (res.error) throw new Error(res.error.message);
    });
  }, [stripe, elements, onReady, amount, currency]);
  return <PaymentElement options={{ layout: 'tabs' }} />;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function CheckoutPage() {
  const { t, href, money, locale } = useI18n();
  const { user, ready } = useSession();
  const { cart, loading } = useCart();
  const toast = useToast();
  const router = useRouter();
  const boot = useBootstrapClient();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [addrId, setAddrId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Address>(EMPTY_ADDRESS);
  const [useNew, setUseNew] = useState(false);
  const [confirmedDraft, setConfirmedDraft] = useState<Address | null>(null);
  const [save, setSave] = useState(true);
  const [email, setEmail] = useState('');
  const [rateId, setRateId] = useState<string | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [provider, setProvider] = useState<string>('');
  const [terms, setTerms] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [note, setNote] = useState('');
  const [noteOpen, setNoteOpen] = useState(false);
  const [sim, setSim] = useState<SimCard>(simDefault);
  const [processing, setProcessing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const key = useRef(uid());
  const stripePay = useRef<((create: () => Promise<Session>, ret: string) => Promise<void>) | null>(null);

  const guest = !user && boot.settings.checkout.guestEnabled;
  const needLogin = ready && !user && !guest;

  useEffect(() => {
    if (!user) return;
    void get<Address[]>('/me/addresses').then((list) => {
      setAddresses(list);
      const def = list.find((a) => a.isDefaultShipping) || list[0];
      if (def?.id) setAddrId(def.id); else setUseNew(true);
    }).catch(() => setUseNew(true));
  }, [user]);
  useEffect(() => { if (guest) setUseNew(true); }, [guest]);

  const target = useMemo(() => {
    if (useNew) return confirmedDraft ? { address: confirmedDraft } : null;
    return addrId ? { addressId: addrId } : null;
  }, [useNew, confirmedDraft, addrId]);

  const quoteBody = useMemo(() => ({ ...(target || {}), ...(rateId ? { rateId } : {}), ...(provider ? { provider } : {}), ...(guest && email ? { email } : {}) }), [target, rateId, provider, guest, email]);

  const requote = useCallback(async () => {
    if (!target || !cart?.items.length) return;
    setQuoting(true); setError('');
    try {
      const q = await post<Quote>('/checkout/quote', quoteBody);
      setQuote(q);
      if (!rateId || !q.shippingOptions.some((o) => o.id === rateId)) setRateId(q.selectedRateId);
      if (!provider || !q.paymentProviders.includes(provider)) setProvider(q.paymentProviders[0] || '');
    } catch (e) {
      setQuote(null);
      setError(e instanceof ApiError ? e.message : errorText(e));
    } finally { setQuoting(false); }
  }, [target, cart?.items.length, quoteBody, rateId, provider]);

  useEffect(() => { void requote(); }, [requote]);
  useEffect(() => { key.current = uid(); }, [quote?.totals.totalCents, rateId, target]);

  const stripeKey = boot.settings.payments.stripePublishableKey;
  const stripePromise = useMemo(() => (stripeKey ? loadStripe(stripeKey) : null), [stripeKey]);
  const registerStripe = useCallback((fn: (create: () => Promise<Session>, ret: string) => Promise<void>) => { stripePay.current = fn; }, []);

  /** « 15 – 18 déc. » : plus court que deux dates complètes avec l'année. */
  const range = useCallback((from?: string | null, to?: string | null) => {
    if (!from || !to) return '';
    const a = new Date(from); const b = new Date(to);
    const dm = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' });
    if (a.toDateString() === b.toDateString()) return dm.format(b);
    return a.getMonth() === b.getMonth() ? `${a.getDate()} – ${dm.format(b)}` : `${dm.format(a)} – ${dm.format(b)}`;
  }, [locale]);

  const createSession = async (): Promise<Session> => post<Session>('/checkout/sessions', { ...quoteBody, provider, note: note || undefined, saveAddress: useNew && save && !!user, marketingConsent: marketing }, { headers: { 'Idempotency-Key': key.current } });
  const orderLink = (s: Pick<Session, 'orderId' | 'accessToken'>) => (user ? href(`/account/orders/${s.orderId}`) : href(`/orders/${s.accessToken}`));
  const goSuccess = (s: Pick<Session, 'orderId' | 'accessToken'>) => router.push(`${href('/checkout/success')}?order=${s.orderId}&token=${s.accessToken}`);

  /** Paiement simulé : on « contacte la banque », puis on applique la réponse choisie (acceptée / refusée…). */
  const paySimulated = async () => {
    const check = simOutcome(sim);
    if (!check.ok) throw new Error(t('pay.sim.invalid'));
    const s = await createSession();
    if (s.paid) { goSuccess(s); return; }
    setProcessing(true);
    try {
      await wait(1300);
      const r = await post<{ status: string; outcome: string; reason?: string }>(`/checkout/fake/${s.orderId}`, { accessToken: s.accessToken, outcome: check.outcome, reason: check.reason, card: check.card }, { auth: false });
      if (r.outcome === 'success' && r.status !== 'PENDING_PAYMENT') {
        toast.rich({ kind: 'ok', title: t('pay.okTitle'), text: t('pay.okText', { number: s.number, amount: money(s.totalCents) }), action: { label: t('pay.okAction'), href: orderLink(s) } });
        goSuccess(s);
        return;
      }
      const m = t(`pay.err.${r.reason || 'declined'}`);
      setError(`${m} ${t('pay.err.retry')}`);
      toast.rich({ kind: 'error', title: t('pay.failTitle'), text: m });
    } finally { setProcessing(false); }
  };

  const pay = async () => {
    if (!quote || !provider) return;
    setBusy(true); setError('');
    try {
      const successUrl = `${SITE_URL}${href('/checkout/success')}`;
      if (provider === 'stripe') {
        if (!stripePay.current) throw new Error('Stripe');
        await stripePay.current(createSession, typeof window !== 'undefined' ? `${window.location.origin}${href('/checkout/success')}` : successUrl);
        return;
      }
      if (provider === 'fake') { await paySimulated(); return; }
      const s = await createSession();
      if (s.paid) { goSuccess(s); return; }
      if (s.payment?.provider === 'paypal' && s.payment.approveUrl) { window.location.href = s.payment.approveUrl; return; }
      throw new Error(t('checkout.unavailable'));
    } catch (e) {
      // Le paiement précédent venait d'être accepté : on montre la commande au lieu de faire payer deux fois.
      if (e instanceof ApiError && e.code === 'ALREADY_PAID') {
        const d = (e.details || {}) as { orderId?: string; accessToken?: string };
        if (d.orderId && d.accessToken) { goSuccess({ orderId: d.orderId, accessToken: d.accessToken }); return; }
      }
      const m = e instanceof ApiError ? e.message : errorText(e);
      setError(m); toast.error(m);
    } finally { setBusy(false); }
  };

  if (loading || !ready) return <div className="container" style={{ paddingTop: 24 }}><div className="skeleton" style={{ height: 300 }} /></div>;
  if (needLogin) {
    return (
      <div className="container"><div className="auth-wrap"><div className="auth-card col center" style={{ alignItems: 'center' }}>
        <Icon name="lock" size={44} /><h2>{t('checkout.loginTitle')}</h2><p className="muted">{t('checkout.loginText')}</p>
        <Link className="btn btn-lg btn-block" href={`${href('/login')}?next=${encodeURIComponent(href('/checkout'))}`}>{t('auth.signIn')}</Link>
        <Link className="btn btn-ghost btn-block" href={`${href('/register')}?next=${encodeURIComponent(href('/checkout'))}`}>{t('auth.signUp')}</Link>
      </div></div></div>
    );
  }
  if (!cart || cart.items.length === 0) {
    return <div className="container"><div className="empty"><Icon name="bag" size={72} stroke={1.1} /><h2>{t('cart.empty')}</h2><Link className="btn btn-lg" href={href('/departments')}>{t('cart.keepShopping')}</Link></div></div>;
  }

  const draftOk = !!(draft.firstName && draft.lastName && draft.line1 && draft.city && draft.state && draft.zip && draft.phone);
  const providers = quote?.paymentProviders || [];
  const label = (p: string) => (p === 'stripe' ? t('checkout.card') : p === 'paypal' ? 'PayPal' : t('pay.sim.title'));
  const stripeReady = provider === 'stripe' && stripePromise && quote;
  const total = quote?.totals.totalCents ?? cart.goodsCents;
  const disabled = busy || !quote || !terms || (providers.length > 0 && !provider) || (guest && !email) || quote.shippingOptions.length === 0;

  return (
    <div className="container co-page">
      <h1 className="co-title">{t('checkout.title')}</h1>
      <div className="checkout">
        <div className="co-steps">
          {guest && <div className="card co-step"><h2><span className="num">0</span>{t('auth.email')}</h2><input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></div>}

          <section className="card co-step">
            <h2><span className="num">1</span>{t('checkout.address')}</h2>
            {addresses.map((a) => (
              <button key={a.id} className={cx('choice', !useNew && addrId === a.id && 'on')} onClick={() => { setUseNew(false); setAddrId(a.id!); }}>
                <span className="radio" /><span className="grow"><AddressView a={a} /></span>
                {a.label && <span className="badge">{a.label}</span>}
              </button>
            ))}
            {user && addresses.length > 0 && <button className={cx('choice', useNew && 'on')} onClick={() => setUseNew(true)}><span className="radio" /><b>{t('checkout.newAddress')}</b></button>}
            {useNew && (confirmedDraft ? (
              // Adresse confirmée : fiche fermée, modifiable seulement avec « Modifier »
              <div className="co-done fade-in">
                <span className="co-done-ic"><Icon name="check" size={16} stroke={2.6} /></span>
                <span className="grow"><AddressView a={confirmedDraft} /></span>
                <button className="btn btn-soft btn-sm" onClick={() => setConfirmedDraft(null)}><Icon name="pencil" size={14} />{t('checkout.change')}</button>
              </div>
            ) : (
              <div className="col fade-in co-form">
                <AddressForm value={draft} onChange={setDraft} />
                {user && <label className="check"><input type="checkbox" checked={save} onChange={(e) => setSave(e.target.checked)} />{t('checkout.saveAddress')}</label>}
                <button className="btn btn-soft" disabled={!draftOk || (guest && !email)} onClick={() => setConfirmedDraft({ ...draft })}>{t('checkout.useAddress')}</button>
              </div>
            ))}
          </section>

          <section className="card co-step" aria-busy={quoting}>
            <h2><span className="num">2</span>{t('checkout.method')}</h2>
            {!quote ? <p className="muted small">{error ? '' : t('checkout.needAddress')}</p> : quote.shippingOptions.length === 0 ? <div className="alert alert-danger"><Icon name="alert" size={18} />{t('checkout.noShipping')}</div> : (
              <div className="co-rates">
                {quote.shippingOptions.map((o) => (
                  <button key={o.id} className={cx('choice', rateId === o.id && 'on')} onClick={() => setRateId(o.id)}>
                    <span className="radio" />
                    <span className="grow co-rate"><b>{o.name}</b><span className="muted"><Icon name="truck" size={13} />{t('checkout.arrives', { range: range(o.estimatedFrom, o.estimatedTo) })}</span></span>
                    <b className="co-price">{o.priceCents === 0 ? t('cart.free') : money(o.priceCents)}</b>
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="card co-step">
            <h2><span className="num">3</span>{t('checkout.payment')}</h2>
            {!quote ? <p className="muted small">{t('checkout.needAddress')}</p> : providers.length === 0 && quote.totals.totalCents > 0 ? <div className="alert alert-danger"><Icon name="alert" size={18} />{t('checkout.unavailable')}</div> : (
              <>
                {providers.length > 1 && <div className="row-wrap">{providers.map((p) => <button key={p} className={cx('chip', provider === p && 'active')} onClick={() => setProvider(p)}>{label(p)}</button>)}</div>}
                {provider === 'fake' && (
                  <div className={cx('sim-wrap', processing && 'is-busy')}>
                    <SimPay value={sim} onChange={setSim} disabled={busy} />
                    {processing && <div className="sim-processing"><span className="spinner" /><b>{t('pay.sim.processing')}</b></div>}
                  </div>
                )}
                {provider === 'paypal' && <div className="alert"><Icon name="info" size={18} />{t('checkout.paypalNote')}</div>}
                {stripeReady && (
                  <Elements key={quote.totals.totalCents} stripe={stripePromise} options={{ mode: 'payment', amount: Math.max(50, quote.totals.totalCents), currency: (cart.currency || 'USD').toLowerCase(), appearance: { variables: { colorPrimary: '#531b24', borderRadius: '12px', fontFamily: 'Inter, system-ui, sans-serif' } } }}>
                    <StripeBox amount={quote.totals.totalCents} currency={cart.currency} onReady={registerStripe} />
                  </Elements>
                )}
                {provider === 'stripe' && !stripePromise && <div className="alert alert-warn"><Icon name="alert" size={18} />{t('checkout.stripeKey')}</div>}
              </>
            )}
            {noteOpen || note
              ? <textarea className="textarea co-note fade-in" rows={2} autoFocus={noteOpen && !note} placeholder={t('checkout.note')} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
              : <button type="button" className="link-btn co-addnote" onClick={() => setNoteOpen(true)}><Icon name="chat" size={15} />{t('checkout.addNote')}</button>}
            <div className="co-checks">
              <label className="check"><input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} />{t('checkout.marketing')}</label>
              <label className="check"><input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} /><span>{t('checkout.terms')} <Link href={href('/pages/terms')}>↗</Link></span></label>
            </div>
          </section>
        </div>

        <aside className="summary card co-summary">
          <h3>{t('cart.summary')}</h3>
          <div className="co-lines">
            {cart.items.map((i) => (
              <div className="mini-line" key={i.variantId}>
                <span className="thumb"><Pic image={i.image} sizes="52px" fallback={<ProductArt name={i.name} id={i.productId} />} /><span className="q">{i.quantity}</span></span>
                <span className="grow small"><b className="clamp-2">{i.name}</b>{Object.keys(i.options || {}).length > 0 && <div className="muted xs">{Object.values(i.options || {}).join(' · ')}</div>}</span>
                <b className="small">{money(i.lineCents)}</b>
              </div>
            ))}
          </div>
          <div className="co-totals">
            <div className="kv"><span>{t('cart.subtotal')}</span><span>{money(quote?.totals.subtotalCents ?? cart.subtotalCents)}</span></div>
            {(quote?.totals.discountCents ?? cart.discountCents) > 0 && <div className="kv" style={{ color: 'var(--ok)' }}><span>{t('cart.discount')}</span><span>-{money(quote?.totals.discountCents ?? cart.discountCents)}</span></div>}
            <div className="kv"><span>{t('cart.shipping')}</span><span>{quote ? (quote.totals.shippingCents === 0 ? t('cart.free') : money(quote.totals.shippingCents)) : '—'}</span></div>
            <div className="kv"><span>{t('cart.tax')}</span><span>{quote ? money(quote.totals.taxCents) : '—'}</span></div>
            {quote && quote.totals.giftCardCents > 0 && <div className="kv" style={{ color: 'var(--ok)' }}><span>{t('cart.giftCard')}</span><span>-{money(quote.totals.giftCardCents)}</span></div>}
            <div className="kv total"><span>{t('cart.total')}</span><span>{money(total)}</span></div>
          </div>
          {error && <div className="alert alert-danger" role="alert"><Icon name="alert" size={18} />{error}</div>}
          <button className="btn btn-lg btn-block co-pay" disabled={disabled} onClick={pay}>
            {busy ? <span className="spinner" /> : <><Icon name="lock" size={18} />{t('checkout.pay', { amount: money(total) })}</>}
          </button>
          <p className="hint center xs">{t('checkout.secureNote')}</p>
        </aside>
      </div>
    </div>
  );
}
