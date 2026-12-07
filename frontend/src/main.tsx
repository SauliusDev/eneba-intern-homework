import '@fontsource-variable/rubik'
import './styles.css'
import { ClerkProvider, SignIn, SignUp, UserButton, useAuth } from '@clerk/react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { ArrowUpRight, Gamepad2, Globe2, Grid2X2, ShieldCheck, ShoppingCart, Tag, UserRound } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { CartProvider, useCart } from './cart'
import { Home, ProductPage, Store } from './shop'
import { CartPage, Checkout, CheckoutResult, OrderDetails, Orders } from './purchase'
import { ShellMessage } from './ui'
import { GlobalSearch } from './search'

export function Brand() {
  return <Link className="brand" to="/" aria-label="Eneba demo home">
    <svg className="brand-mark" width="38" height="38" viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <path d="M19 2C10 1 3 7 2 16c6 0 13-1 19-6 4-3 3-7-2-8Z" fill="#ffcf32" />
      <path d="M2 17c-1 8 3 15 9 19 0-5 1-10 4-14-4-3-9-5-13-5Z" fill="#ff5a73" />
      <path d="M38 18C37 9 30 4 24 3c3 5 4 10 2 15 4 2 8 2 12 0Z" fill="#8be94c" />
      <path d="M38 19c0 10-8 19-18 19-2 0-5-1-7-2 2-8 7-14 13-16 4 2 8 2 12-1Z" fill="#62e9e3" />
    </svg>
    <span>eneba<span className="brand-demo">DEMO</span></span>
  </Link>
}

function Header() {
  const cart = useCart()
  const { isSignedIn } = useAuth()

  return <header className="site-header">
    <div className="container masthead">
      <Brand />
      <GlobalSearch />
      <div className="header-actions">
        <span className="currency"><Globe2 size={17} /> EUR</span>
        <Link className="cart-link" to="/cart" aria-label={`Cart, ${cart.ids.length} ${cart.ids.length === 1 ? 'item' : 'items'}`}>
          <ShoppingCart size={22} aria-hidden="true" /><span className="cart-count">{cart.ids.length}</span>
        </Link>
        {isSignedIn
          ? <><Link className="orders-link" to="/orders">Orders</Link><UserButton /></>
          : <Link className="login-link" to="/sign-in" aria-label="Log in"><UserRound size={19} /><span>Log in</span></Link>}
      </div>
    </div>
    <nav className="container primary-nav" aria-label="Main navigation">
      <NavLink to="/store"><Grid2X2 size={17} /> Store</NavLink>
      <Link to="/store?platform=Steam"><Gamepad2 size={18} /> Steam</Link>
      <Link to="/store?platform=Xbox">Xbox</Link>
      <Link to="/store?platform=GOG">GOG</Link>
      <Link to="/store?sort=deals"><Tag size={17} /> Deals</Link>
      <span className="nav-note"><ShieldCheck size={16} /> Internship demo</span>
    </nav>
  </header>
}

function Footer() {
  const socials = [
    ['Facebook', 'https://www.facebook.com/enebaglobal/'],
    ['Instagram', 'https://www.instagram.com/enebagames/'],
    ['Discord', 'https://discord.gg/enebagames'],
    ['Reddit', 'https://www.reddit.com/r/Enebagames/'],
    ['X', 'https://x.com/eneba_games'],
  ]
  return <footer className="site-footer">
    <div className="container footer-columns">
      <div><Brand /><p>An independent Eneba internship assignment. All purchases and keys are for demonstration.</p></div>
      <nav aria-label="Marketplace">
        <h2>Marketplace</h2><Link to="/store">Browse games</Link><Link to="/store?sort=deals">Top deals</Link>
        <Link to="/cart">Shopping cart</Link><Link to="/orders">Order history</Link>
      </nav>
      <nav aria-label="Official Eneba resources">
        <h2>Official Eneba</h2>
        <a href="https://www.eneba.com/support">Help center <ArrowUpRight size={14} /></a>
        <a href="https://www.eneba.com/#:~:text=Get%20personalized%20game%20deals">Get personalized game deals <ArrowUpRight size={14} /></a>
        <a href="https://www.trustpilot.com/review/eneba.com">Eneba reviews on Trustpilot <ArrowUpRight size={14} /></a>
        <a href="https://www.eneba.com/about-us">About Eneba <ArrowUpRight size={14} /></a>
      </nav>
      <nav aria-label="Follow Eneba"><h2>Follow Eneba</h2>
        {socials.map(([name, href]) => <a key={name} href={href}>{name} <ArrowUpRight size={14} /></a>)}
      </nav>
    </div>
  </footer>
}

function RequireAccount({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn, userId } = useAuth()
  const { pathname, search } = useLocation()
  if (!isLoaded) return <ShellMessage title="Checking your session…" />
  if (!isSignedIn) return <Navigate replace to={`/sign-in?returnTo=${encodeURIComponent(pathname + search)}`} />
  return <div key={userId}>{children}</div>
}

function AuthPage({ mode }: { mode: 'sign-in' | 'sign-up' }) {
  const { search } = useLocation()
  const candidate = new URLSearchParams(search).get('returnTo')
  const destination = candidate && /^\/(?:checkout(?:\/result\/[a-f0-9-]+|\?canceled=1)?|orders(?:\/[a-f0-9-]+)?)$/.test(candidate) ? candidate : '/store'
  const redirect = `?returnTo=${encodeURIComponent(destination)}`
  const appearance = { variables: { colorPrimary: '#5424c5', borderRadius: '0.45rem' } }
  return <section className="container auth-page">
    <div className="auth-copy">
      <h2>{mode === 'sign-in' ? 'Welcome back.' : 'Join the marketplace.'}</h2>
      <p>Sign in to complete demo purchases and find your keys in order history.</p>
    </div>
    {mode === 'sign-in'
      ? <SignIn routing="path" path="/sign-in" signUpUrl={`/sign-up${redirect}`} forceRedirectUrl={destination} appearance={appearance} />
      : <SignUp routing="path" path="/sign-up" signInUrl={`/sign-in${redirect}`} forceRedirectUrl={destination} appearance={appearance} />}
  </section>
}

function PageNavigation() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return null
}

function App() {
  return <CartProvider>
    <a className="skip-link" href="#main">Skip to content</a>
    <PageNavigation />
    <Header />
    <main id="main" tabIndex={-1}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/store" element={<Store />} />
        <Route path="/game/:slug" element={<ProductPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/checkout" element={<RequireAccount><Checkout /></RequireAccount>} />
        <Route path="/checkout/result/:id" element={<RequireAccount><CheckoutResult /></RequireAccount>} />
        <Route path="/orders" element={<RequireAccount><Orders /></RequireAccount>} />
        <Route path="/orders/:id" element={<RequireAccount><OrderDetails /></RequireAccount>} />
        <Route path="/sign-in/*" element={<AuthPage mode="sign-in" />} />
        <Route path="/sign-up/*" element={<AuthPage mode="sign-up" />} />
        <Route path="*" element={<ShellMessage title="We couldn’t find that page." action={<Link className="button yellow" to="/store">Browse games</Link>} />} />
      </Routes>
    </main>
    <Footer />
  </CartProvider>
}

const key = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY
createRoot(document.getElementById('root')!).render(key
  ? <ClerkProvider publishableKey={key}><BrowserRouter useTransitions={false}><App /></BrowserRouter></ClerkProvider>
  : <ShellMessage title="This demo is missing its Clerk publishable key." />)
