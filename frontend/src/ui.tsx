import { ArrowRight, ChevronRight, Gamepad2, Globe2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { money, type Product } from './api'
import type { ReactNode } from 'react'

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

export function ProductCard({ product }: { product: Product }) {
  const discount = Math.round((1 - product.priceCents / product.retailCents) * 100)
  return <Link to={`/game/${product.slug}`} className="product-card">
    <Cover product={product} />
    <div className="card-body">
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
  </Link>
}

export function ProductGrid({ items }: { items: Product[] }) {
  return <div className="product-grid">{items.map(item => <ProductCard key={item.slug} product={item} />)}</div>
}

export function BrowseButton() {
  return <Link className="button yellow" to="/store">Browse games <ArrowRight size={18} /></Link>
}
