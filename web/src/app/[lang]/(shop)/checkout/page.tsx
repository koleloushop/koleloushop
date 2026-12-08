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

export default function CheckoutPage() {
  const { t, href, money, locale, date } = useI18n();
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

  const createSession = async (): Promise<Session> => post<Session>('/checkout/sessions', { ...quoteBody, provider, note: note || undefined, saveAddress: useNew && save && !!user, marketingConsent: marketing }, { headers: { 'Idempotency-Key': key.current } });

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
      const s = await createSession();
      if (s.paid) { router.push(`${href('/checkout/success')}?order=${s.orderId}&token=${s.accessToken}`); return; }
      if (s.payment?.provider === 'paypal' && s.payment.approveUrl) { window.location.href = s.payment.approveUrl; return; }
      if (s.payment?.provider === 'fake') {
        await post(`/checkout/fake/${s.orderId}`, { accessToken: s.accessToken, outcome: 'success' }, { auth: false });
        router.push(`${href('/checkout/success')}?order=${s.orderId}&token=${s.accessToken}`);
        return;
      }
      throw new Error(t('checkout.unavailable'));
    } catch (e) {
      // Le paiement précédent venait d'être accepté : on montre la commande au lieu de faire payer deux fois.
      if (e instanceof ApiError && e.code === 'ALREADY_PAID') {
        const d = (e.details || {}) as { orderId?: string; accessToken?: string };
        if (d.orderId && d.accessToken) { router.push(`${href('/checkout/success')}?order=${d.orderId}&token=${d.accessToken}`); return; }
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
  const label = (p: string) => (p === 'stripe' ? t('checkout.card') : p === 'paypal' ? 'PayPal' : t('checkout.test'));
  const stripeReady = provider === 'stripe' && stripePromise && quote;

  return (
    <div className="container" style={{ paddingTop: 18 }}>
      <h1 style={{ marginBottom: 16 }}>{t('checkout.title')}</h1>
      <div className="checkout">
        <div className="col" style={{ gap: 22 }}>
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
            {useNew && (
              <div className="col fade-in">
                <AddressForm value={draft} onChange={(a) => { setDraft(a); setConfirmedDraft(null); }} />
                {user && <label className="check"><input type="checkbox" checked={save} onChange={(e) => setSave(e.target.checked)} />{t('checkout.saveAddress')}</label>}
                <button className="btn btn-soft" disabled={!draftOk || (guest && !email)} onClick={() => setConfirmedDraft({ ...draft })}>{confirmedDraft ? <><Icon name="check" size={16} />{t('checkout.addressOk')}</> : t('checkout.useAddress')}</button>
              </div>
            )}
          </section>

          <section className="card co-step" aria-busy={quoting}>
            <h2><span className="num">2</span>{t('checkout.method')}</h2>
            {!quote ? <p className="muted">{error ? '' : t('checkout.needAddress')}</p> : quote.shippingOptions.length === 0 ? <div className="alert alert-danger"><Icon name="alert" size={18} />{t('checkout.noShipping')}</div> : quote.shippingOptions.map((o) => (
              <button key={o.id} className={cx('choice', rateId === o.id && 'on')} onClick={() => setRateId(o.id)}>
                <span className="radio" />
                <span className="grow"><b>{o.name}</b><div className="muted small">{t('checkout.delivery', { from: date(o.estimatedFrom), to: date(o.estimatedTo) })}</div></span>
                <b>{o.priceCents === 0 ? t('cart.free') : money(o.priceCents)}</b>
              </button>
            ))}
          </section>

          <section className="card co-step">
            <h2><span className="num">3</span>{t('checkout.payment')}</h2>
            {!quote ? <p className="muted">{t('checkout.needAddress')}</p> : providers.length === 0 && quote.totals.totalCents > 0 ? <div className="alert alert-danger"><Icon name="alert" size={18} />{t('checkout.unavailable')}</div> : (
              <>
                {providers.length > 1 && <div className="row-wrap">{providers.map((p) => <button key={p} className={cx('chip', provider === p && 'active')} onClick={() => setProvider(p)}>{label(p)}</button>)}</div>}
                {provider === 'fake' && <div className="alert alert-warn"><Icon name="info" size={18} />{t('checkout.testNote')}</div>}
                {provider === 'paypal' && <div className="alert"><Icon name="info" size={18} />{t('checkout.paypalNote')}</div>}
                {stripeReady && (
                  <Elements key={quote.totals.totalCents} stripe={stripePromise} options={{ mode: 'payment', amount: Math.max(50, quote.totals.totalCents), currency: (cart.currency || 'USD').toLowerCase(), appearance: { variables: { colorPrimary: '#531b24', borderRadius: '12px', fontFamily: 'Inter, system-ui, sans-serif' } } }}>
                    <StripeBox amount={quote.totals.totalCents} currency={cart.currency} onReady={registerStripe} />
                  </Elements>
                )}
                {provider === 'stripe' && !stripePromise && <div className="alert alert-warn"><Icon name="alert" size={18} />{t('checkout.stripeKey')}</div>}
              </>
            )}
            <textarea className="textarea" style={{ minHeight: 70 }} placeholder={t('checkout.note')} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
            <label className="check"><input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} />{t('checkout.marketing')}</label>
            <label className="check"><input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} /><span>{t('checkout.terms')} <Link href={href('/pages/terms')}>↗</Link></span></label>
          </section>
        </div>

        <aside className="summary card col">
          <h3>{t('cart.summary')}</h3>
          {cart.items.map((i) => (
            <div className="mini-line" key={i.variantId}>
              <span className="thumb"><Pic image={i.image} sizes="52px" fallback={<ProductArt name={i.name} id={i.productId} />} /><span className="q">{i.quantity}</span></span>
              <span className="grow small"><b>{i.name}</b><div className="muted xs">{Object.values(i.options || {}).join(' · ')}</div></span>
              <b className="small">{money(i.lineCents)}</b>
            </div>
          ))}
          <hr />
          <div>
            <div className="kv"><span>{t('cart.subtotal')}</span><span>{money(quote?.totals.subtotalCents ?? cart.subtotalCents)}</span></div>
            {(quote?.totals.discountCents ?? cart.discountCents) > 0 && <div className="kv" style={{ color: 'var(--ok)' }}><span>{t('cart.discount')}</span><span>-{money(quote?.totals.discountCents ?? cart.discountCents)}</span></div>}
            <div className="kv"><span>{t('cart.shipping')}</span><span>{quote ? (quote.totals.shippingCents === 0 ? t('cart.free') : money(quote.totals.shippingCents)) : '—'}</span></div>
            <div className="kv"><span>{t('cart.tax')}</span><span>{quote ? money(quote.totals.taxCents) : '—'}</span></div>
            {quote && quote.totals.giftCardCents > 0 && <div className="kv" style={{ color: 'var(--ok)' }}><span>{t('cart.giftCard')}</span><span>-{money(quote.totals.giftCardCents)}</span></div>}
            <div className="kv total"><span>{t('cart.total')}</span><span>{money(quote?.totals.totalCents ?? cart.goodsCents)}</span></div>
          </div>
          {error && <div className="alert alert-danger" role="alert"><Icon name="alert" size={18} />{error}</div>}
          <button className="btn btn-lg btn-block" disabled={busy || !quote || !terms || (providers.length > 0 && !provider) || (guest && !email) || quote.shippingOptions.length === 0} onClick={pay}>
            {busy ? <span className="spinner" /> : <><Icon name="lock" size={18} />{t('checkout.pay', { amount: money(quote?.totals.totalCents ?? cart.goodsCents) })}</>}
          </button>
          <p className="hint center">{t('checkout.secureNote')}</p>
        </aside>
      </div>
      <span hidden>{locale}</span>
    </div>
  );
}
