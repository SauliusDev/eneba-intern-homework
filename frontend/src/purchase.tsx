import { useAuth } from '@clerk/react'
import { ArrowRight, CheckCircle2, Copy, KeyRound, LockKeyhole, PackageOpen, ShoppingCart, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { api, APIError, money, orderDate, useResource, type Line, type Order, type Quote } from './api'
import { useCart } from './cart'
import { Breadcrumb, BrowseButton, LoadState, ShellMessage } from './ui'

function useQuote() {
  const cart = useCart()
  return useResource<Quote>(cart.ids.length ? '/cart/quote' : null, undefined, JSON.stringify({ offerIds: cart.ids }))
}

function CartLine({ item, removable }: { item: Line; removable: boolean }) {
  const cart = useCart()
  return <li className="cart-line">
    {item.artwork && <img src={item.artwork} alt="" width="60" height="84" />}
    <div>
      {item.slug ? <Link to={`/game/${item.slug}`}><strong>{item.title}</strong></Link> : <strong>{item.title}</strong>}
      <small>{item.platform} · {item.region}</small>
      <small>Sold by {item.seller}</small>
    </div>
    <strong className="line-price">{money(item.priceCents)}</strong>
    {removable && <button className="icon-button" aria-label={`Remove ${item.title} from ${item.seller}`}
      onClick={() => cart.remove([item.offerId])}><Trash2 size={19} /></button>}
  </li>
}

function PurchaseFlow({ checkout }: { checkout: boolean }) {
  const cart = useCart()
  const quote = useQuote()
  const { getToken, userId } = useAuth()
  const payment = useResource<{ mode: 'stripe' | 'simulation' }>(checkout ? '/checkout/config' : null)
  const stripe = payment.data?.mode === 'stripe'
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const activePurchase = useRef(false)
  const lastAttempt = useRef<{ key: string; requestId: string } | null>(null)
  const title = checkout ? 'Checkout' : 'Shopping cart'

  async function pay() {
    if (!quote.data || activePurchase.current || !confirmed || !payment.data) return
    activePurchase.current = true
    setError('')
    setPending(true)
    const ids = [...cart.ids].sort((a, b) => a - b)
    const key = checkoutStorageKey(userId, ids, quote.data.totalCents)
    let requestId = lastAttempt.current?.key === key ? lastAttempt.current.requestId : crypto.randomUUID()
    try {
      const saved = sessionStorage.getItem(key)
      if (saved) requestId = saved
      else sessionStorage.setItem(key, requestId)
    } catch { /* A blocked storage policy still permits this checkout attempt. */ }
    lastAttempt.current = { key, requestId }
    try {
      const body = { requestId, offerIds: ids, expectedTotalCents: quote.data.totalCents }
      if (stripe) {
        const result = await api<{ url?: string; checkoutId: string }>('/checkout/stripe', { body, getToken })
        if (result.url) window.location.assign(result.url)
        else navigate(`/checkout/result/${result.checkoutId}`, { replace: true })
        return
      }
      const order = await api<Order>('/checkout/simulate', {
        body, getToken,
      })
      try { sessionStorage.removeItem(key) } catch { /* The order was saved by the API. */ }
      navigate(`/orders/${order.id}`, { replace: true })
      cart.remove(ids)
    } catch (cause) {
      if (cause instanceof APIError && cause.status === 409) {
        try { sessionStorage.removeItem(key) } catch { /* Storage is optional. */ }
        lastAttempt.current = null
        setConfirmed(false)
        quote.retry()
      }
      setError(cause instanceof Error ? cause.message : 'The payment could not be completed.')
    } finally {
      setPending(false)
      activePurchase.current = false
    }
  }

  return <div className="container interior">
    <Breadcrumb items={checkout ? [{ label: 'Cart', to: '/cart' }, { label: 'Checkout' }] : [{ label: 'Cart' }]} />
    <div className="page-top"><h1>{title}</h1><p>{checkout
      ? 'Review your order before making a test purchase.'
      : `${cart.ids.length} ${cart.ids.length === 1 ? 'item' : 'items'} in your cart`}</p></div>
    {checkout && searchParams.has('canceled') && <p className="notice" role="status">You returned from Stripe. Your items are still in the cart.</p>}
    {cart.ids.length === 0 ? <div className="empty-state"><ShoppingCart size={37} /><h2>Your cart is empty</h2>
      <p>Browse the marketplace and choose an offer to get started.</p><BrowseButton /></div>
      : !quote.data ? <><LoadState {...quote} label="Checking your cart…" />{error && <p role="alert">{error}</p>}</>
      : <div className="purchase-layout">
        <div>
          <ul className="cart-list">{quote.data.items.map(item => <CartLine item={item} key={item.offerId} removable={!checkout} />)}</ul>
          {!!quote.data.missingOfferIds.length && <div className="notice" role="status">
            An offer is no longer available. <button className="button outline" onClick={() => cart.remove(quote.data!.missingOfferIds)}>Remove unavailable offers</button>
          </div>}
          {checkout && <section className="payment">
            <h2>Payment method</h2>
            {!payment.data ? <LoadState {...payment} label="Loading payment options…" /> :
              <div className="payment-mode"><LockKeyhole size={22} /><div><strong>{stripe ? 'Stripe Sandbox' : 'Simulated payment'}</strong>
                <p>{stripe ? 'Use Stripe’s test card 4242 4242 4242 4242, any future expiry and any three-digit CVC. No real charges.' :
                  'No card details are needed. You won’t be charged, and the key is for demonstration only.'}</p></div></div>}
            <label className="confirm-payment"><input type="checkbox" checked={confirmed}
              disabled={pending} onChange={event => setConfirmed(event.target.checked)} /> I understand this is a demo purchase.</label>
          </section>}
        </div>
        <section className="summary" aria-label="Order summary">
          <h2>Order summary</h2>
          <div><span>Total</span><strong>{money(quote.data.totalCents)}</strong></div>
          {checkout ? <button className="button yellow" onClick={pay}
            disabled={!payment.data || pending || !confirmed || !!quote.data.missingOfferIds.length}>
            {pending ? 'Starting checkout…' : stripe ? 'Continue to Stripe' : 'Simulate payment'} <ArrowRight size={18} />
          </button> : quote.data.missingOfferIds.length ? <p>Remove unavailable offers to continue.</p>
            : <Link className="button yellow" to="/checkout">Continue to checkout <ArrowRight size={18} /></Link>}
          {error && <p className="payment-error" role="alert">{error}</p>}
          <small><LockKeyhole size={15} /> Demo checkout · No real charges</small>
        </section>
      </div>}
  </div>
}

export function CartPage() { return <PurchaseFlow checkout={false} /> }
export function Checkout() { return <PurchaseFlow checkout /> }

function checkoutStorageKey(userId: string | null | undefined, ids: number[], total: number) {
  return `eneba-checkout:${userId}:${ids.join(',')}:${total}`
}

export function CheckoutResult() {
  const { id } = useParams()
  const { getToken, userId } = useAuth()
  const { remove } = useCart()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    let timer: ReturnType<typeof setTimeout>
    let remaining = 15
    async function check() {
      try {
        const status = await api<{ orderId: string; offerIds: number[]; totalCents: number }>(
          `/checkout/stripe/${encodeURIComponent(id ?? '')}`, { getToken, signal: controller.signal })
        if (controller.signal.aborted) return
        if (status.orderId) {
          try { sessionStorage.removeItem(checkoutStorageKey(userId, status.offerIds, status.totalCents)) } catch { /* Optional storage. */ }
          remove(status.offerIds)
          navigate(`/orders/${status.orderId}`, { replace: true })
        } else if (--remaining > 0) {
          timer = setTimeout(check, 2000)
        } else {
          setError('We’re still waiting for Stripe to confirm the payment.')
        }
      } catch (cause) {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Could not check this payment.')
      }
    }
    void check()
    return () => { controller.abort(); clearTimeout(timer) }
  }, [id, attempt, getToken, userId, remove, navigate])
  return <ShellMessage title={error || 'Confirming your Stripe payment…'}
    text="Your keys will appear in order history once payment is confirmed."
    action={error && <button className="button yellow" onClick={() => { setError(''); setAttempt(n => n + 1) }}>Check again</button>} />
}

export function Orders() {
  const { getToken } = useAuth()
  const data = useResource<Order[]>('/orders', getToken)
  return <div className="container interior">
    <Breadcrumb items={[{ label: 'Orders' }]} />
    <div className="page-top"><h1>Order history</h1><p>View your demo purchases and access your game keys.</p></div>
    {!data.data ? <LoadState {...data} label="Loading your orders…" />
      : !data.data.length ? <div className="empty-state"><PackageOpen size={38} /><h2>No orders yet</h2><p>Your purchases will appear here.</p><BrowseButton /></div>
      : <ul className="order-list">{data.data.map(order => <li key={order.id}><Link to={`/orders/${order.id}`}>
        <span className="seller-icon"><PackageOpen size={24} /></span><div><strong>Order #{order.id.slice(0, 8).toUpperCase()}</strong>
          <small>{orderDate(order.createdAt)} · {order.itemCount} {order.itemCount === 1 ? 'item' : 'items'}</small></div>
        <strong>{money(order.totalCents)}</strong><ArrowRight size={19} />
      </Link></li>)}</ul>}
  </div>
}

function KeyItem({ item }: { item: Line }) {
  const [status, setStatus] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(item.key ?? '')
      setStatus('Copied')
    } catch {
      setStatus('Select the key to copy it.')
    }
  }
  return <li className="key-item"><div className="key-title"><KeyRound size={22} /><div>
    <strong>{item.title}</strong><small>{item.platform} · {item.region} · {item.seller}</small></div></div>
    <div className="key-code"><code>{item.key}</code><button className="button outline" onClick={copy}><Copy size={16} /> Copy</button></div>
    <span className="copy-status" role="status">{status}</span>
  </li>
}

export function OrderDetails() {
  const { id } = useParams()
  const { getToken } = useAuth()
  const order = useResource<Order>(`/orders/${encodeURIComponent(id ?? '')}`, getToken)
  if (!order.data) return order.error
    ? <ShellMessage title={order.error} action={<Link className="button outline" to="/orders">Back to orders</Link>} />
    : <ShellMessage title="Loading your order…" />
  return <div className="container interior">
    <Breadcrumb items={[{ label: 'Orders', to: '/orders' }, { label: `#${order.data.id.slice(0, 8).toUpperCase()}` }]} />
    <div className="receipt-heading"><CheckCircle2 size={38} /><div className="page-top">
      <h1>Your game keys are ready</h1><p>{orderDate(order.data.createdAt)} · {money(order.data.totalCents)} · {order.data.paymentMethod === 'stripe' ? 'Stripe Sandbox payment' : 'Simulated payment'}</p>
    </div></div>
    <p className="notice">These demo keys can’t be redeemed. They’ll remain available in your order history.</p>
    <ul className="keys-list">{order.data.items?.map(item => <KeyItem key={item.offerId} item={item} />)}</ul>
    <Link className="button outline" to="/orders">Back to order history</Link>
  </div>
}
