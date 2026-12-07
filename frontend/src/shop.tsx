import { ArrowRight, ChevronLeft, ChevronRight, Gamepad2, Globe2, KeyRound, SearchX, ShieldCheck, ShoppingCart, SlidersHorizontal, Star, Zap } from 'lucide-react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { money, useResource, type Catalog, type Genre, type Offer, type Product, type ShopCategory } from './api'
import { useCart } from './cart'
import { Breadcrumb, LoadState, ProductGrid } from './ui'

export { Home } from './home'

const storefrontTitles: Record<string, string> = {
  software: 'Buy PC Software keys at the best price',
  'gift-card': 'Buy eGift cards at the best price! | Prepaid gift cards',
  'top-up': 'Top Up PUBG UC, Free Fire Diamonds, and more Mobile Games!',
  game: 'Buy Games, Gift Cards & Top Ups Cheaper',
}

export function GenrePage() {
  const { slug } = useParams()
  const genres = useResource<Genre[]>('/home/genres')
  if (!genres.data) return <LoadState {...genres} label="Loading category…" />
  const genre = genres.data.find(item => item.slug === slug)
  if (!genre) return <div className="container interior"><h1>Category not found</h1><Link to="/store/games">Browse games</Link></div>
  return <Store key={genre.slug} productType="game" genre={genre.slug} title={`${genre.label} games`} />
}

export function Store({ productType, platform, title, genre }: { productType?: string; platform?: string; title?: string; genre?: string }) {
  const [params, setParams] = useSearchParams()
  const [filtersVisible, setFiltersVisible] = useState(false)
  const query = params.get('q')
  const effective = new URLSearchParams(params)
  if (productType) effective.set('type', productType)
  if (platform) effective.set('platform', platform)
  if (genre) effective.set('genre', genre)
  const result = useResource<Catalog>(`/products?${effective}`)
  const categories = useResource<ShopCategory[]>('/home/categories')
  const facetParams = new URLSearchParams({ type: effective.get('type') ?? '', platform: platform ?? '' })
  const effectiveGenre = effective.get('genre')
  if (effectiveGenre !== null) facetParams.set('genre', effectiveGenre)
  const facets = useResource<{ platforms: string[]; regions: string[] }>(`/products/facets?${facetParams}`)
  const category = categories.data?.find(item => item.type === effective.get('type'))

  function change(key: string, value: string) {
    const next = new URLSearchParams(params)
    if (key !== 'page') next.delete('page')
    if (key === 'type') {
      next.delete('platform')
      next.delete('region')
    }
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next)
  }

  function clearFilters() {
    const next = new URLSearchParams(params)
    for (const key of ['type', 'platform', 'region', 'maxPrice', 'page']) next.delete(key)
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
    { key: 'type', label: productType ? null : category?.label },
    { key: 'platform', label: platform ? null : params.get('platform') },
    { key: 'region', label: params.get('region') },
    { key: 'maxPrice', label: params.has('maxPrice') && Number.isFinite(Number(params.get('maxPrice'))) ? `Up to ${money(Number(params.get('maxPrice')))}` : null },
  ]
  return <div className={`container interior store-page${productType ? ' store-page-category' : ''}${platform ? ' store-page-branded' : ''}`}>
    <Breadcrumb items={title ? [{ label: 'Store', to: '/store' }, { label: title }] : [{ label: 'Store' }]} />
    <div className="page-top">
      <h1>{query ? `Results for “${query}”` : title || (productType && storefrontTitles[productType]) || category?.label || 'Browse the marketplace'}</h1>
      {!productType && <p>{query ? 'Browse the closest matches in the marketplace.' : 'Compare games, gift cards, digital top ups and more.'}</p>}
    </div>
    <div className="catalog-layout">
      <aside className="filters" aria-label="Catalog filters">
        <div className="filter-title"><SlidersHorizontal size={19} /><h2>Filters</h2><button onClick={clearFilters}>Clear all</button></div>
        <button className="button outline filters-toggle" aria-expanded={filtersVisible} aria-controls="filter-fields" onClick={() => setFiltersVisible(v => !v)}>
          <SlidersHorizontal size={17} /> {filtersVisible ? 'Hide filters' : 'Show filters'}
        </button>
        <div className={filtersVisible ? 'filter-fields expanded' : 'filter-fields'} id="filter-fields">
          <label className="price-filter">{productType ? 'Price range (EUR)' : 'Maximum price'}
            <select value={params.get('maxPrice') ?? ''} onChange={e => change('maxPrice', e.target.value)}>
              <option value="">Any price</option><option value="500">Up to €5</option>
              <option value="1000">Up to €10</option><option value="2000">Up to €20</option><option value="4000">Up to €40</option>
            </select>
          </label>
          {!productType && !!categories.data?.length && <fieldset><legend>Product type</legend>
            <label className="filter-choice">
              <input type="radio" name="type" checked={!params.has('type')} onChange={() => change('type', '')} /> All products
            </label>
            {categories.data.map(item => <label key={item.type} className="filter-choice">
              <input type="radio" name="type" checked={params.get('type') === item.type} onChange={() => change('type', item.type)} /> {item.label}
            </label>)}
          </fieldset>}
          {!platform && facets.data && facet('platform', 'Platform', facets.data.platforms)}
          {facets.data && facet('region', 'Region', facets.data.regions)}
          <button className="button outline mobile-filter-clear" onClick={clearFilters}>Clear filters</button>
        </div>
      </aside>
      <section className="results" aria-label="Catalog results">
        <div className="results-toolbar">
          <span aria-live="polite">{result.data ? `${result.data.total} ${result.data.total === 1 ? 'product' : 'products'}` : 'Catalog'}</span>
          <label className="sort">Sort by
            <select value={params.get('sort') ?? ''} onChange={e => change('sort', e.target.value)}>
              <option value="">{query ? 'Relevance' : 'Recommended'}</option><option value="popular">Best sellers</option>
              <option value="deals">Biggest discounts</option><option value="price">Price: low to high</option>
              <option value="high">Price: high to low</option><option value="name">Name: A–Z</option>
            </select>
          </label>
        </div>
        {(platform || activeFilters.some(filter => filter.label)) && <div className="active-filters" aria-label="Active filters">
          {platform && <span className="fixed-filter">{platform}</span>}
          {activeFilters.map(filter => filter.label && <button key={filter.key} type="button"
            aria-label={`Remove ${filter.label} filter`} onClick={() => change(filter.key, '')}>{filter.label} <span aria-hidden="true">×</span></button>)}
        </div>}
        {!result.data ? <LoadState {...result} label="Loading products…" />
          : result.data.items.length ? <ProductGrid items={result.data.items} quickActions />
          : <div className="empty-state"><SearchX size={34} /><h2>No products on this page</h2>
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
    {platform === 'Eneba' && <section className="gift-card-guide">
      <h2>Choose Wallet Credit or a Particular Game</h2>
      <p>Choose an Eneba Wallet denomination above or <Link to="/store/games">browse game keys</Link> if you already know what they want to play.</p>
      <h2>Check Compatibility on the Product Page</h2>
      <p>Open a listing to check its currency and region and compare the sample offers.</p>
      <h2>When Your Purchase Is Ready</h2>
      <p>Checkout on this demo delivers a sample code. It can’t be redeemed for Eneba Wallet credit.</p>
    </section>}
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
  const { hash } = useLocation()
  const result = useResource<Product & { offers: Offer[] }>(`/products/${encodeURIComponent(slug ?? '')}`)
  useEffect(() => {
    if (result.data && hash === '#seller-offers') document.getElementById('seller-offers')?.scrollIntoView()
  }, [result.data, hash])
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
