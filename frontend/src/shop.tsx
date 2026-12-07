import { ArrowRight, ChevronLeft, ChevronRight, Flame, Gamepad2, Globe2, KeyRound, SearchX, ShieldCheck, ShoppingCart, SlidersHorizontal, Star, Tag, Zap } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useState } from 'react'
import { money, useResource, type Banner, type Catalog, type Offer, type Product, type Rail } from './api'
import { useCart } from './cart'
import { Breadcrumb, LoadState, ProductGrid } from './ui'

const platforms = ['Steam', 'Xbox', 'GOG', 'Rockstar']
const regions = ['Global', 'Europe', 'North America']

function HomeRail({ endpoint, icon: Icon }: { endpoint: string; icon: typeof Flame }) {
  const result = useResource<Rail>(endpoint)
  if (!result.data) return <section className="home-rail"><LoadState {...result} label="Loading games…" /></section>
  return <section className="home-rail" aria-label={result.data.title}>
    <div className="section-heading">
      <h2><span className="section-icon"><Icon size={22} /></span>{result.data.title}</h2>
      <Link className="text-link" to={result.data.actionUrl} aria-label={`View all ${result.data.title.toLowerCase()}`}>View all <ArrowRight size={18} /></Link>
    </div>
    <ProductGrid items={result.data.items} />
  </section>
}

export function Home() {
  const banner = useResource<Banner[]>('/home/banner')
  const [slide, setSlide] = useState(0)
  const current = banner.data?.[slide]
  return <div className="container home">
    {current ? <section className="promo-carousel" aria-label="Featured promotions">
      <div className="hero" style={{ backgroundImage: `url(${current.artwork})` }}>
        <div className="hero-content" key={current.id} aria-live="polite">
          <h1>{current.headline}</h1>
          <p>{current.description}</p>
          <Link className="button yellow" to={current.actionUrl}>{current.actionLabel}<ArrowRight size={20} /></Link>
        </div>
      </div>
      {banner.data && banner.data.length > 1 && <div className="slide-controls" aria-label="Choose a promotion">
        {banner.data.map((promotion, index) => <button type="button" key={promotion.id}
          aria-current={slide === index} onClick={() => setSlide(index)}>{promotion.headline}</button>)}
      </div>}
    </section> : <section className="hero hero-loading" aria-label="Featured promotion">
      {banner.data ? <h1>Game keys</h1> : <LoadState {...banner} label="Loading featured promotions…" />}
    </section>}
    <HomeRail endpoint="/home/best-sellers" icon={Flame} />
    <HomeRail endpoint="/home/deals" icon={Tag} />
  </div>
}

export function Store() {
  const [params, setParams] = useSearchParams()
  const [filtersVisible, setFiltersVisible] = useState(false)
  const query = params.get('q')
  const result = useResource<Catalog>(`/products?${params}`)

  function change(key: string, value: string) {
    const next = new URLSearchParams(params)
    if (key !== 'page') next.delete('page')
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next)
  }

  function clearFilters() {
    const next = new URLSearchParams(params)
    for (const key of ['platform', 'region', 'maxPrice', 'page']) next.delete(key)
    setParams(next)
  }

  function facet(name: string, label: string, values: string[]) {
    return <fieldset><legend>{label}</legend>{['', ...values].map(value => <label className="filter-choice" key={value}>
      <input type="radio" name={name} checked={(params.get(name) ?? '') === value} onChange={() => change(name, value)} />
      {value || `All ${label.toLowerCase()}s`}
    </label>)}</fieldset>
  }

  const last = result.data ? Math.max(1, Math.ceil(result.data.total / result.data.pageSize)) : 1
  const activeFilters = [
    { key: 'platform', label: params.get('platform') },
    { key: 'region', label: params.get('region') },
    { key: 'maxPrice', label: params.has('maxPrice') && Number.isFinite(Number(params.get('maxPrice'))) ? `Up to ${money(Number(params.get('maxPrice')))}` : null },
  ]
  return <div className="container interior">
    <Breadcrumb items={[{ label: 'Store' }]} />
    <div className="page-top">
      <h1>{query ? `Results for “${query}”` : 'Game keys'}</h1>
      <p>{query ? 'Browse the closest matches in the marketplace.' : 'Find your next game on Steam, Xbox, GOG and more.'}</p>
    </div>
    <div className="catalog-layout">
      <aside className="filters" aria-label="Catalog filters">
        <div className="filter-title"><SlidersHorizontal size={19} /><h2>Filters</h2><button onClick={clearFilters}>Clear</button></div>
        <button className="button outline filters-toggle" aria-expanded={filtersVisible} aria-controls="filter-fields" onClick={() => setFiltersVisible(v => !v)}>
          <SlidersHorizontal size={17} /> {filtersVisible ? 'Hide filters' : 'Show filters'}
        </button>
        <div className={filtersVisible ? 'filter-fields expanded' : 'filter-fields'} id="filter-fields">
          {facet('platform', 'Platform', platforms)}
          {facet('region', 'Region', regions)}
          <label className="price-filter">Maximum price
            <select value={params.get('maxPrice') ?? ''} onChange={e => change('maxPrice', e.target.value)}>
              <option value="">Any price</option><option value="500">Up to €5</option>
              <option value="1000">Up to €10</option><option value="2000">Up to €20</option><option value="4000">Up to €40</option>
            </select>
          </label>
          <button className="button outline mobile-filter-clear" onClick={clearFilters}>Clear filters</button>
        </div>
      </aside>
      <section className="results" aria-label="Games">
        <div className="results-toolbar">
          <span aria-live="polite">{result.data ? `${result.data.total} ${result.data.total === 1 ? 'game' : 'games'}` : 'Catalog'}</span>
          <label className="sort">Sort by
            <select value={params.get('sort') ?? ''} onChange={e => change('sort', e.target.value)}>
              <option value="">{query ? 'Relevance' : 'Recommended'}</option><option value="popular">Best sellers</option>
              <option value="deals">Biggest discounts</option><option value="price">Price: low to high</option>
              <option value="high">Price: high to low</option><option value="name">Name: A–Z</option>
            </select>
          </label>
        </div>
        {activeFilters.some(filter => filter.label) && <div className="active-filters" aria-label="Active filters">
          {activeFilters.map(filter => filter.label && <button key={filter.key} type="button"
            aria-label={`Remove ${filter.label} filter`} onClick={() => change(filter.key, '')}>{filter.label} <span aria-hidden="true">×</span></button>)}
        </div>}
        {!result.data ? <LoadState {...result} label="Loading games…" />
          : result.data.items.length ? <ProductGrid items={result.data.items} />
          : <div className="empty-state"><SearchX size={34} /><h2>No games on this page</h2>
            <p>Try a different name or remove some filters.</p>
            <Link className="button yellow" to="/store">See all games</Link>
          </div>}
        {result.data && (last > 1 || result.data.page > 1) && <nav className="pagination" aria-label="Results pages">
          <button className="button outline" disabled={result.data.page <= 1}
            onClick={() => change('page', String(Math.min(last, result.data!.page - 1)))}><ChevronLeft size={18} /> Previous</button>
          <span>Page {result.data.page} of {last}</span>
          <button className="button outline" disabled={result.data.page >= last}
            onClick={() => change('page', String(result.data!.page + 1))}>Next <ChevronRight size={18} /></button>
        </nav>}
      </section>
    </div>
  </div>
}

function OfferRow({ offer, featured }: { offer: Offer; featured: boolean }) {
  const cart = useCart()
  const added = cart.ids.includes(offer.id)
  return <li className="offer">
    <div className="seller">
      <span className="seller-icon"><ShieldCheck size={24} /></span>
      <div><strong>{offer.seller}</strong><small><Star size={13} /> {offer.rating}% positive</small></div>
    </div>
    {featured && <span className="best-offer">Lowest price</span>}
    <strong className="offer-price">{money(offer.priceCents)}</strong>
    {added ? <Link className="button outline" to="/cart">View cart <ArrowRight size={16} /></Link>
      : <button className="button yellow" disabled={cart.ids.length >= 20} onClick={() => cart.add(offer.id)}>
        <ShoppingCart size={17} /> Add to cart
      </button>}
  </li>
}

export function ProductPage() {
  const { slug } = useParams()
  const result = useResource<Product & { offers: Offer[] }>(`/products/${encodeURIComponent(slug ?? '')}`)
  if (!result.data) return <div className="container interior"><Breadcrumb items={[{ label: 'Store', to: '/store' }, { label: 'Game' }]} />
    <LoadState {...result} label="Loading this game…" /></div>
  const item = result.data
  const featured = item.offers[0]
  const backdrop = { 'elden-ring': 'lands-between', 'cyberpunk-2077': 'night-city', hades: 'hades-hero',
    'red-dead-redemption-2': 'red-dead-hero', 'hollow-knight': 'hollow-knight-hero' }[item.slug]
  return <div className="container interior">
    <Breadcrumb items={[{ label: 'Store', to: '/store' }, { label: item.title }]} />
    <div className={`product-layout${backdrop ? ' product-backdrop' : ''}`}
      style={backdrop ? { backgroundImage: `linear-gradient(180deg, #270b609e, var(--page) 420px), url(/covers/${backdrop}.jpg)` } : undefined}>
      <img className="detail-cover" src={item.artwork} alt={`${item.title} cover art`} width="300" height="450" />
      <div className="product-content">
        <div className="product-title">
          <span className="product-type"><KeyRound size={15} /> Digital key</span>
          <h1>{item.title}</h1>
          <p>{item.description}</p>
        </div>
        <div className="product-facts">
          <div><Gamepad2 /><span>Platform<strong>{item.platform}</strong></span></div>
          <div><Globe2 /><span>Activation region<strong>{item.region}</strong></span></div>
          <div><Zap /><span>Delivery<strong>After checkout</strong></span></div>
        </div>
        <section className="offers-section" id="seller-offers">
          <div className="section-heading"><h2>Compare offers</h2><span>{item.offers.length} sellers</span></div>
          <ul className="offers-list">{item.offers.map((offer, index) => <OfferRow key={offer.id} offer={offer} featured={index === 0} />)}</ul>
        </section>
        <details className="activation-details">
          <summary>How to activate a digital key</summary>
          <p>Check the activation region and platform before buying. This internship demo delivers non-redeemable keys.</p>
          <a href="https://www.eneba.com/support/activation-guides">See Eneba’s activation guides</a>
        </details>
      </div>
    </div>
    {featured && <div className="mobile-buy"><div><small>Lowest offer</small><strong>{money(featured.priceCents)}</strong></div>
      <a className="button yellow" href="#seller-offers">Compare sellers <ArrowRight size={17} /></a></div>}
  </div>
}
