import { ArrowRight, ChevronLeft, ChevronRight, Clock3, CreditCard, Gamepad2, Gift, Monitor, Puzzle, Smartphone, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useResource, type Banner, type Catalog, type HomeLink, type Rail, type ShopCategory } from './api'
import { LoadState, ProductGrid } from './ui'
import './home.css'

const categoryIcons: Record<string, LucideIcon> = {
  game: Gamepad2,
  'gift-card': Gift,
  dlc: Puzzle,
  'top-up': Smartphone,
  software: Monitor,
  steam: Gamepad2,
  clock: Clock3,
}

function Promotions() {
  const result = useResource<Banner[]>('/home/banner')
  const [selected, setSelected] = useState(0)
  const panelLinks = useRef<Array<HTMLAnchorElement | null>>([])
  const slides = result.data ?? []
  if (!slides.length) {
    return <section className="home-promo-placeholder" aria-label="Featured promotions">
      {result.data ? <h1>Buy games, gift cards &amp; top ups</h1> : <LoadState {...result} label="Loading featured promotions…" />}
    </section>
  }

  return <section className="home-promotions" aria-label="Featured promotions">
    <h1 className="sr-only">Buy games, gift cards &amp; top ups cheaper</h1>
    <div className="promo-track" style={{ '--promo-columns': slides.length, '--promo-widths': slides.map((_, i) => i === selected ? '7fr' : '1fr').join(' ') } as React.CSSProperties}>
      {slides.map((slide, index) => <div className="promo-panel" key={slide.id} data-active={index === selected}>
        <img className="promo-art promo-art-full" src={slide.artwork} alt="" fetchPriority={index === 0 ? 'high' : 'auto'} />
        <img className="promo-art promo-art-preview" src={slide.previewArtwork || slide.artwork} alt="" />
        <PromoLink href={slide.actionUrl} label={`${slide.headline}: ${slide.actionLabel}`} setRef={el => { panelLinks.current[index] = el }} />
        {index !== selected && <button className="promo-expand" type="button" aria-label={`Expand ${slide.headline}`} onClick={event => {
          setSelected(index)
          if (event.detail === 0) requestAnimationFrame(() => panelLinks.current[index]?.focus())
        }} />}
      </div>)}
    </div>
  </section>
}

function PromoLink({ href, label, setRef }: { href: string; label: string; setRef: (el: HTMLAnchorElement | null) => void }) {
  const props = { className: 'promo-link', ref: setRef, 'aria-label': label }
  return href.startsWith('/') ? <Link to={href} {...props} /> : <a href={href} {...props} />
}

function Destination({ item, children }: { item: HomeLink; children: React.ReactNode }) {
  return item.href.startsWith('/') ? <Link to={item.href}>{children}</Link> : <a href={item.href}>{children}</a>
}

function useRail(loaded: boolean) {
  const viewport = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ start: true, end: true })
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

  function move(direction: number) {
    const rail = viewport.current
    if (!rail) return
    rail.scrollBy({
      left: direction * rail.clientWidth * .8,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }
  return { viewport, edges, move }
}

function RailArrows({ rail, label }: { rail: ReturnType<typeof useRail>; label: string }) {
  if (rail.edges.start && rail.edges.end) return null
  return <div className="shelf-arrows">
    <button type="button" aria-label={`Scroll ${label} left`} disabled={rail.edges.start} onClick={() => rail.move(-1)}><ChevronLeft size={19} /></button>
    <button type="button" aria-label={`Scroll ${label} right`} disabled={rail.edges.end} onClick={() => rail.move(1)}><ChevronRight size={19} /></button>
  </div>
}

function Shelf({ endpoint, wide = false, recommendations = false }: { endpoint: string; wide?: boolean; recommendations?: boolean }) {
  const result = useResource<Rail>(endpoint)
  const [expanded, setExpanded] = useState(false)
  const extra = useResource<Catalog>(expanded ? '/products?sort=popular' : null)
  const rail = useRail(Boolean(result.data?.items.length))
  if (!result.data) return <section className="home-shelf"><LoadState {...result} label="Loading products…" /></section>
  const { items, title, actionUrl } = result.data
  if (!items.length) return null
  const more = extra.data?.items.filter(item => !items.some(current => current.slug === item.slug)).slice(0, 5)
  return <section className={`home-shelf${wide ? ' home-shelf-wide' : ''}`} aria-label={title}>
    <div className="home-shelf-heading"><h2>{title}</h2>
      <div className="home-shelf-actions"><RailArrows rail={rail} label={title} /></div>
    </div>
    <div className="home-shelf-viewport" ref={rail.viewport}><ProductGrid items={items} quickActions={!wide} /></div>
    {recommendations && <div className="recommendations-more" id="more-recommendations" hidden={!expanded}>
      {expanded && (more ? <ProductGrid items={more} quickActions /> : <LoadState {...extra} label="Loading more recommendations…" />)}
    </div>}
    <div className="home-show-all">
      {recommendations && <button className="button outline" type="button" aria-expanded={expanded} aria-controls="more-recommendations"
        onClick={() => setExpanded(value => !value)}>{expanded ? 'See less' : 'See more'}</button>}
      {(!recommendations || expanded) && <Link className="button outline" to={actionUrl} aria-label={`Show all: ${title}`}>Show all <ArrowRight size={17} /></Link>}
    </div>
  </section>
}

function LinkRail({ section, title, all }: { section: string; title?: string; all?: HomeLink }) {
  const result = useResource<HomeLink[]>(`/home/links/${section}`)
  const rail = useRail(Boolean(result.data?.length))
  if (!result.data) return <LoadState {...result} label="Loading…" />
  const shortcuts = section === 'shortcuts'
  return <section className={`home-link-rail home-link-${section}`} aria-label={title ?? 'Browse categories'}>
    {title ? <div className="home-shelf-heading"><h2>{title}</h2><RailArrows rail={rail} label={title} /></div> : <RailArrows rail={rail} label="categories" />}
    <div className="link-rail-scroll" ref={rail.viewport}>
      {result.data.map((item, index) => {
        // Earlier API versions omit shortcut artwork and use the original order.
        const artwork = item.artwork ?? (shortcuts ? `/eneba-home/shortcuts/${index + 1}.svg` : undefined)
        return <Destination item={item} key={item.label}>
          {artwork && (shortcuts
            ? <span className="shortcut-icon" style={{ maskImage: `url("${artwork}")` }} aria-hidden="true" />
            : <img src={artwork} alt="" loading="lazy" />)}
          <span className={section === 'egift' ? 'sr-only' : undefined}>{item.label}</span>
        </Destination>
      })}
    </div>
    {all && <div className="home-show-all"><Destination item={all}>Show all <ArrowRight size={17} /></Destination></div>}
  </section>
}

function Directory({ categories }: { categories: ShopCategory[] }) {
  const [expanded, setExpanded] = useState(false)
  const featured = [
    { label: 'Steam', href: '/store/games?platform=Steam', icon: 5 },
    { label: 'Xbox', href: '/store/games?platform=Xbox', icon: 8 },
    { label: 'Cheap games', href: '/promo/cheap-games', icon: 19 },
    { label: 'Eneba Gift Cards', href: '/store/eneba-gift-cards', icon: 3 },
  ]
  const categoryPaths: Record<string, string> = {
    game: '/store/games', 'gift-card': '/store/e-gift-cards', dlc: '/store/dlcs',
    'top-up': '/top-up-games', software: '/store/software',
  }
  return <section className="home-shelf">
    <div className="home-shelf-heading"><h2>Categories</h2></div>
    <div className="home-directory">
      {categories.map(item => {
        const Icon = categoryIcons[item.type] ?? CreditCard
        const shortcut = ({ game: 1, 'gift-card': 3, dlc: 17, 'top-up': 13 })[item.type]
        return <Link key={item.type} to={categoryPaths[item.type] ?? `/store?type=${item.type}`} style={item.artwork ? { backgroundImage: `linear-gradient(0deg, #1f0a4d, #1f0a4dc4), url(${item.artwork})` } : undefined}>
          {shortcut ? <img src={`/eneba-home/shortcuts/${shortcut}.svg`} alt="" loading="lazy" /> : <Icon size={42} aria-hidden="true" />}
          <span>{item.label}</span><ArrowRight size={17} />
        </Link>
      })}
      {expanded && featured.map(item => <Link key={item.href} to={item.href}>
        <img src={`/eneba-home/shortcuts/${item.icon}.svg`} alt="" loading="lazy" /><span>{item.label}</span><ArrowRight size={17} />
      </Link>)}
    </div>
    {!expanded && <div className="home-show-all"><button className="button outline" type="button" onClick={() => setExpanded(true)}>Load more</button></div>}
  </section>
}

export function Home() {
  const categories = useResource<ShopCategory[]>('/home/categories')
  return <div className="home-landing">
    <Promotions />
    <div className="container home-body">
      <LinkRail section="shortcuts" />
      <Shelf endpoint="/home/section/top-up" wide />
      <Shelf endpoint="/home/best-sellers" recommendations />
      <Shelf endpoint="/home/section/game" />
      <LinkRail section="egift" title="Best selling eGift Cards" all={{ label: 'eGift Cards', href: '/store/e-gift-cards' }} />
      <Shelf endpoint="/home/section/gift-card" />
    </div>
    <div className="home-band home-band-upcoming"><div className="container home-band-inner"><LinkRail section="upcoming" title="Upcoming games" all={{ label: 'Upcoming games', href: 'https://www.eneba.com/store/upcoming-games' }} /></div></div>
    {!!categories.data?.length && <div className="home-band home-band-genres"><div className="container home-band-inner"><Directory categories={categories.data} /></div></div>}
  </div>
}
