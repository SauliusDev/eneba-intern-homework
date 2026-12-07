import { ArrowRight, ChevronRight, Gamepad2, Globe2, ShoppingCart } from 'lucide-react'
import { Link } from 'react-router-dom'
import { money, type Product } from './api'
import type { ReactNode } from 'react'
import { useCart } from './cart'

export function ShellMessage({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return <div className="container message"><h1>{title}</h1>{text && <p>{text}</p>}{action}</div>
}

export function LoadState({ error, retry, label = 'Loading…' }: { error?: string; retry: () => void; label?: string }) {
  return <div className="load-state" role={error ? 'alert' : 'status'}>
    <p>{error ?? label}</p>
    {error && <button className="button outline" onClick={retry}>Try again</button>}
  </div>
}

export function Breadcrumb({ items }: { items: { label: string; to?: string }[] }) {
  return <nav className="breadcrumb" aria-label="Breadcrumb">
    <Link to="/">Home</Link>
    {items.map(item => <span key={item.label}><ChevronRight size={14} aria-hidden="true" />
      {item.to ? <Link to={item.to}>{item.label}</Link> : <span aria-current="page">{item.label}</span>}
    </span>)}
  </nav>
}

function Cover({ product }: { product: Product }) {
  return <div className="cover">
    <img src={product.artwork} alt="" width="300" height="450" loading="lazy" />
    <span className="cover-platform"><Gamepad2 size={15} /> {product.platform}</span>
  </div>
}

export function ProductCard({ product, quickActions = false }: { product: Product; quickActions?: boolean }) {
  const cart = useCart()
  const added = cart.ids.includes(product.bestOfferId)
  const detail = product.href ?? `/game/${product.slug}`
  const discount = product.hideComparisonPrice ? 0 : Math.round((1 - product.priceCents / product.retailCents) * 100)
  const details = <div className="card-body">
      <h3>{product.title}</h3>
      <span className="card-region"><Globe2 size={13} /> {product.region}</span>
      <div className="card-price">
        <div>
          <span className="card-from">From</span>
          <div className="price-line"><strong>{money(product.priceCents)}</strong>
            {discount > 0 && <del>{money(product.retailCents)}</del>}
          </div>
        </div>
        {discount > 0 && <span className="discount">−{discount}%</span>}
      </div>
    </div>
  if (!quickActions) return <Link to={detail} className="product-card"><Cover product={product} />{details}</Link>
  return <article className="product-card product-card-quick">
    <Link to={detail} className="card-cover-link" aria-label={product.title}><Cover product={product} /></Link>
    <div className="card-quick-window">
      <div className="card-quick-drawer">
        <Link to={detail} className="product-card-main" tabIndex={-1}>{details}</Link>
        <div className="card-quick-actions">
          {added ? <Link className="button yellow" to="/cart">View cart</Link> :
            <button className="button yellow" type="button" onClick={() => cart.add(product.bestOfferId)}
              disabled={!product.bestOfferId || cart.ids.length >= 20}><ShoppingCart size={16} /> Add to cart</button>}
          <Link className="button outline" to={`${detail}#seller-offers`}>View offers</Link>
        </div>
      </div>
    </div>
  </article>
}

export function ProductGrid({ items, quickActions }: { items: Product[]; quickActions?: boolean }) {
  return <div className="product-grid">{items.map(item => <ProductCard key={item.slug} product={item} quickActions={quickActions} />)}</div>
}

export function BrowseButton() {
  return <Link className="button yellow" to="/store">Browse games <ArrowRight size={18} /></Link>
}
