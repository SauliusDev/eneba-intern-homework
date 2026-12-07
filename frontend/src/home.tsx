import { ArrowRight, ChevronLeft, ChevronRight, CreditCard, Gamepad2, Gift, Monitor, Puzzle, Smartphone, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useResource, type Banner, type Rail, type ShopCategory } from './api'
import { LoadState, ProductGrid } from './ui'
import './home.css'

const categoryIcons: Record<string, LucideIcon> = {
  game: Gamepad2,
  'gift-card': Gift,
  dlc: Puzzle,
  'top-up': Smartphone,
  software: Monitor,
}

function Promotions() {
  const result = useResource<Banner[]>('/home/banner')
  const [selected, setSelected] = useState(0)
  const [preview, setPreview] = useState<number | null>(null)
  const active = preview ?? selected
  const slides = result.data ?? []
  if (!slides.length) {
    return <section className="home-promo-placeholder" aria-label="Featured promotions">
      {result.data ? <h1>Buy games, gift cards &amp; top ups</h1> : <LoadState {...result} label="Loading featured promotions…" />}
    </section>
  }

  function select(index: number) {
    setSelected((index + slides.length) % slides.length)
    setPreview(null)
  }

  return <section className="home-promotions" aria-label="Featured promotions">
    <h1 className="sr-only">Buy games, gift cards &amp; top ups cheaper</h1>
    <div className="promo-track" style={{ '--promo-columns': slides.length, '--promo-widths': slides.map((_, i) => i === active ? '4.2fr' : '1fr').join(' ') } as React.CSSProperties}
      onPointerLeave={() => setPreview(null)}>
      {slides.map((slide, index) => <a className="promo-panel" key={slide.id} data-active={index === active}
        href={slide.actionUrl} aria-label={`${slide.headline}: ${slide.actionLabel} on Eneba`}
        onFocus={() => setPreview(index)} onBlur={() => setPreview(null)}
        onPointerEnter={event => { if (event.pointerType === 'mouse') setPreview(index) }}>
        <img className="promo-art promo-art-full" src={slide.artwork} alt="" fetchPriority={index === 0 ? 'high' : 'auto'} />
        <img className="promo-art promo-art-preview" src={slide.previewArtwork || slide.artwork} alt="" />
      </a>)}
    </div>
    {slides.length > 1 && <div className="promo-controls" aria-label="Choose a promotion">
      <button type="button" aria-label="Previous promotion" onClick={() => select(selected - 1)}><ChevronLeft size={20} /></button>
      {slides.map((slide, index) => <button type="button" className="promo-dot" aria-label={slide.headline}
        aria-current={index === active} key={slide.id} onClick={() => select(index)}><span /></button>)}
      <button type="button" aria-label="Next promotion" onClick={() => select(selected + 1)}><ChevronRight size={20} /></button>
    </div>}
  </section>
}

function CategoryLinks({ categories, directory = false }: { categories: ShopCategory[]; directory?: boolean }) {
  return <div className={directory ? 'home-directory' : 'home-shortcuts'}>
    {categories.map(category => {
      const Icon = categoryIcons[category.type] ?? CreditCard
      const official = ['game', 'gift-card', 'top-up', 'dlc'].includes(category.type)
        ? `/eneba-home/category-${category.type}.svg` : undefined
      const artwork = directory ? (category.artwork ?? official) : official
      return <Link to={`/store?${new URLSearchParams({ type: category.type })}`} key={category.type}>
        {artwork
          ? <img src={artwork} alt="" width={directory ? 88 : 42} height={directory ? 60 : 42} loading="lazy" />
          : <Icon size={directory ? 42 : 34} strokeWidth={1.55} aria-hidden="true" />}
        <span>{category.label}</span>
        {directory && <ArrowRight size={17} aria-hidden="true" />}
      </Link>
    })}
  </div>
}

function Shelf({ endpoint, wide = false, brands = false }: { endpoint: string; wide?: boolean; brands?: boolean }) {
  const result = useResource<Rail>(endpoint)
  const viewport = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ start: true, end: true })
  const loaded = Boolean(result.data?.items.length)
  useEffect(() => {
    const rail = viewport.current
    if (!rail) return
    const measure = () => setEdges({ start: rail.scrollLeft <= 1, end: rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 1 })
    const observer = new ResizeObserver(measure)
    observer.observe(rail)
    rail.addEventListener('scroll', measure, { passive: true })
    measure()
    return () => { observer.disconnect(); rail.removeEventListener('scroll', measure) }
  }, [loaded])
  if (!result.data) return <section className="home-shelf"><LoadState {...result} label="Loading products…" /></section>
  const { items, title, actionUrl } = result.data
  if (!items.length) return null

  function move(direction: number) {
    const rail = viewport.current
    if (!rail) return
    rail.scrollBy({
      left: direction * rail.clientWidth * .8,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }

  return <section className={`home-shelf${wide ? ' home-shelf-wide' : ''}`} aria-label={title}>
    {brands && <div className="gift-brand-section">
      <h2>Shop gift cards by brand</h2>
      <div className="gift-brand-grid">
        {items.map(item => <Link key={item.slug} to={`/game/${item.slug}`} aria-label={`Shop ${item.platform} gift card`}>
          <img src={item.artwork} alt="" width="180" height="92" loading="lazy" /><strong>{item.platform}</strong>
        </Link>)}
      </div>
    </div>}
    <div className="home-shelf-heading">
      <h2>{title}</h2>
      <div className="home-shelf-actions">
        <Link to={actionUrl} aria-label={`Show all: ${title}`}>Show all <ArrowRight size={17} /></Link>
        {!(edges.start && edges.end) && <div className="shelf-arrows">
          <button type="button" aria-label={`Scroll ${title} left`} disabled={edges.start} onClick={() => move(-1)}><ChevronLeft size={19} /></button>
          <button type="button" aria-label={`Scroll ${title} right`} disabled={edges.end} onClick={() => move(1)}><ChevronRight size={19} /></button>
        </div>}
      </div>
    </div>
    <div className="home-shelf-viewport" ref={viewport}>
      <ProductGrid items={items} />
    </div>
  </section>
}

export function Home() {
  const categories = useResource<ShopCategory[]>('/home/categories')
  return <div className="home-landing">
    <Promotions />
    <div className="container home-body">
      <nav aria-label="Browse categories" className="home-category-nav">
        {categories.data ? <CategoryLinks categories={categories.data} /> : <LoadState {...categories} label="Loading categories…" />}
      </nav>
      <Shelf endpoint="/home/section/top-up" wide />
      <Shelf endpoint="/home/best-sellers" />
      <Shelf endpoint="/home/section/game" />
      <Shelf endpoint="/home/section/gift-card" brands />
      <Shelf endpoint="/home/deals" />
      <Shelf endpoint="/home/section/dlc" />
      <Shelf endpoint="/home/section/software" />
      {!!categories.data?.length && <section className="home-shelf">
        <div className="home-shelf-heading"><h2>Categories</h2></div>
        <CategoryLinks categories={categories.data} directory />
      </section>}
    </div>
  </div>
}
