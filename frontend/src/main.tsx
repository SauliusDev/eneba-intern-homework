import '@fontsource-variable/rubik'
import './styles.css'
import './header.css'
import { ClerkProvider, SignIn, SignUp, UserButton, useAuth } from '@clerk/react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useEffect, type ReactNode } from 'react'
import { CartProvider, useCart } from './cart'
import { GenrePage, Home, ProductPage, Store } from './shop'
import { CartPage, Checkout, CheckoutResult, OrderDetails, Orders } from './purchase'
import { ShellMessage } from './ui'
import { GlobalSearch } from './search'
import { Footer } from './footer'
import { AdventCalendar, CheapGames, DawnCampaign, GtaCampaign, MobileTopUps, UpcomingGames } from './campaign'

export function Brand() {
  return <Link className="brand" to="/" aria-label="Eneba demo home">
    <img className="brand-logo" src="/brand/eneba-logo.svg" alt="" width="155" height="48" />
  </Link>
}

function HeaderIcon({ name }: { name: 'categories' | 'wishlist' | 'cart' | 'account' }) {
  return <svg width="24" height="24" aria-hidden="true">
    <use href={`/brand/header-icons.svg#${name}`} />
  </svg>
}

function Header() {
  const cart = useCart()
  const { isSignedIn } = useAuth()
  const count = cart.ids.length

  return <header className="eneba-header">
    <div className="eneba-masthead">
      <Brand />
      <GlobalSearch />
      <span className="eneba-locale"><img src="/brand/cyprus.svg" width="16" height="16" alt="" /> English EU <span aria-hidden="true">|</span> EUR</span>
      <div className="eneba-actions">
        <a className="eneba-wishlist" href="https://www.eneba.com/wishlist" aria-label="Wishlist on Eneba" title="Wishlist on Eneba">
          <HeaderIcon name="wishlist" />
        </a>
        <Link className="eneba-cart" to="/cart" aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`}>
          <HeaderIcon name="cart" />
          {count > 0 && <span className="cart-count" aria-hidden="true">{count}</span>}
        </Link>
        {isSignedIn
          ? <><Link to="/orders">Orders</Link><UserButton /></>
          : <div className="eneba-account">
              <Link to="/sign-in" aria-label="Log in"><HeaderIcon name="account" /><span>Log in</span></Link>
              <Link className="eneba-register" to="/sign-up">Register</Link>
            </div>}
      </div>
    </div>
    <nav className="eneba-nav" aria-label="Main navigation">
      <div className="eneba-nav-inner">
        <div className="eneba-nav-links">
          <NavLink to="/store"><HeaderIcon name="categories" /> Categories</NavLink>
          <Link to="/promo/cheap-games">Cheap Games</Link>
          <Link to="/store/software">Software</Link>
          <Link to="/store/eneba-gift-cards">Eneba Gift Cards</Link>
          <Link to="/store/e-gift-cards">eGift Cards</Link>
          <Link to="/top-up-games">Mobile games</Link>
          <Link to="/promo/gta-6-keys" aria-label="GTA VI">GTA <img src="/brand/gta-vi.png" width="21" height="16" alt="" /></Link>
          <Link to="/promo/eneba-advent-calendar">Advent Calendar</Link>
          <Link to="/promo/warhammer-game-keys">Dawn of War IV</Link>
        </div>
        <span className="eneba-demo">Internship demo</span>
      </div>
    </nav>
  </header>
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
        <Route path="/store/games" element={<Store productType="game" />} />
        <Route path="/store/software" element={<Store productType="software" />} />
        <Route path="/store/e-gift-cards" element={<Store productType="gift-card" />} />
        <Route path="/store/eneba-gift-cards" element={<Store productType="gift-card" platform="Eneba" title="Eneba gift cards | Best gift for gamers!" />} />
        <Route path="/store/gaming-gift-cards" element={<Store productType="gift-card" />} />
        <Route path="/store/dlcs" element={<Store productType="dlc" />} />
        <Route path="/store/upcoming-games" element={<UpcomingGames />} />
        <Route path="/category/:slug" element={<GenrePage />} />
        <Route path="/promo/eneba-advent-calendar" element={<AdventCalendar />} />
        <Route path="/promo/warhammer-game-keys" element={<DawnCampaign />} />
        <Route path="/promo/cheap-games" element={<CheapGames />} />
        <Route path="/promo/gta-6-keys" element={<GtaCampaign />} />
        <Route path="/top-up-games" element={<MobileTopUps />} />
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
