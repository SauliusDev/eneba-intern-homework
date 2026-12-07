import { ArrowRight, ChevronLeft, ChevronRight, LayoutGrid } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useResource, type Banner, type Genre, type HomeLink, type Rail, type ShopCategory } from './api'
import { LoadState, ProductGrid } from './ui'
import './home.css'

function useHomeResource<T>(endpoint: string) {
  return useResource<T>(`/home/v1/${endpoint}`, undefined, undefined, `/home/${endpoint}`)
}

type HomeBlock<T> = { title?: string; items: T[]; actionUrl?: string; initialCount?: number }

function useHomeBlock<T>(endpoint: string, legacyMetadata?: Omit<HomeBlock<T>, 'items'>) {
  const { data, ...result } = useHomeResource<HomeBlock<T> | T[]>(endpoint)
  return { ...result, data: Array.isArray(data) ? { ...legacyMetadata, items: data } : data }
}

function Promotions() {
  const result = useHomeBlock<Banner>('banner')
  const [selected, setSelected] = useState(0)
  const panelLinks = useRef<Array<HTMLAnchorElement | null>>([])
  const slides = result.data?.items ?? []
  const title = result.data?.title ?? slides[0]?.headline
  if (!slides.length) {
    return <section className="home-promo-placeholder" aria-label="Featured promotions">
      {title && <h1 className="sr-only">{title}</h1>}
      <LoadState {...result} label={result.data ? 'No promotions available.' : 'Loading featured promotions…'} />
    </section>
  }

  return <section className="home-promotions" aria-label="Featured promotions">
    <h1 className="sr-only">{title}</h1>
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

function Destination({ href, children }: { href: string; children: React.ReactNode }) {
  return href.startsWith('/') ? <Link to={href}>{children}</Link> : <a href={href}>{children}</a>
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

function Shelf({ endpoint, wide = false }: { endpoint: string; wide?: boolean }) {
  const result = useHomeResource<Rail>(endpoint)
  const [expanded, setExpanded] = useState(false)
  const revealedRow = useRef<HTMLDivElement>(null)
  const focusRevealedRow = useRef(false)
  const rail = useRail(Boolean(result.data?.items.length))
  useEffect(() => {
    if (expanded && focusRevealedRow.current) {
      focusRevealedRow.current = false
      revealedRow.current?.querySelector<HTMLAnchorElement>('a[href]')?.focus()
    }
  }, [expanded])

  if (!result.data) return <section className="home-shelf"><LoadState {...result} label="Loading products…" /></section>
  const { items, title, actionUrl, moreItems } = result.data
  const canExpand = Boolean(moreItems?.length)
  return <section className={`home-shelf${wide ? ' home-shelf-wide' : ''}`} aria-label={title}>
    <div className="home-shelf-heading"><h2>{title}</h2>
      <div className="home-shelf-actions"><RailArrows rail={rail} label={title} /></div>
    </div>
    {items.length ? <div className="home-shelf-viewport" ref={rail.viewport}><ProductGrid items={items} quickActions={!wide} /></div>
      : <LoadState {...result} label="No products available." />}
    {canExpand && <div className="recommendations-more" id="more-recommendations" ref={revealedRow} hidden={!expanded}>
      {expanded && moreItems && <ProductGrid items={moreItems} quickActions={!wide} />}
    </div>}
    <div className="home-show-all">
      {canExpand && <button className="button outline" type="button" aria-expanded={expanded} aria-controls="more-recommendations"
        onClick={event => {
          focusRevealedRow.current = !expanded && event.detail === 0
          setExpanded(!expanded)
        }}>{expanded ? 'See less' : 'See more'}</button>}
      {(!canExpand || expanded) && <Link className="button outline" to={actionUrl} aria-label={`Show all: ${title}`}>Show all <ArrowRight size={17} /></Link>}
    </div>
  </section>
}

const legacyRailMetadata = {
  shortcuts: { title: 'Browse categories' },
  egift: { title: 'Best selling eGift Cards', actionUrl: '/store/e-gift-cards' },
  upcoming: { title: 'Upcoming games', actionUrl: 'https://www.eneba.com/store/upcoming-games' },
}

function LinkRail({ section }: { section: keyof typeof legacyRailMetadata }) {
  const result = useHomeBlock<HomeLink>(`links/${section}`, legacyRailMetadata[section])
  const rail = useRail(Boolean(result.data?.items.length))
  if (!result.data) return <LoadState {...result} label="Loading…" />
  const { title, items, actionUrl } = result.data
  const shortcuts = section === 'shortcuts'
  const arrows = <RailArrows rail={rail} label={title ?? 'links'} />
  return <section className={`home-link-rail home-link-${section}`} aria-label={title}>
    {!shortcuts && title ? <div className="home-shelf-heading"><h2>{title}</h2>{arrows}</div> : arrows}
    {items.length ? <div className="link-rail-scroll" ref={rail.viewport}>
      {items.map(item => <Destination href={item.href} key={item.label}>
        {item.artwork && (shortcuts
          ? <span className="shortcut-icon" style={{ maskImage: `url("${item.artwork}")` }} aria-hidden="true" />
          : <img src={item.artwork} alt="" loading="lazy" />)}
        <span className={section === 'egift' && item.artwork ? 'sr-only' : undefined}>{item.label}</span>
      </Destination>)}
    </div> : <LoadState {...result} label="No links available." />}
    {actionUrl && <div className="home-show-all"><Destination href={actionUrl}>Show all <ArrowRight size={17} /></Destination></div>}
  </section>
}

type GenreTile = Genre & { href?: string; artwork?: string }

function Directory() {
  const { data, ...result } = useResource<HomeBlock<GenreTile> | ShopCategory[]>('/home/v1/genres', undefined, undefined, '/home/categories')
  const [expanded, setExpanded] = useState(false)
  const firstRevealedTile = useRef<HTMLAnchorElement>(null)
  const items = Array.isArray(data) ? data : data?.items ?? []
  const initialTileCount = Array.isArray(data) ? items.length : data?.initialCount ?? items.length
  useEffect(() => {
    if (expanded) firstRevealedTile.current?.focus()
  }, [expanded])

  const title = Array.isArray(data) ? 'Categories' : data?.title
  return <section className="home-shelf" aria-labelledby={title ? 'home-genres-title' : undefined}>
    {title && <div className="home-shelf-heading"><h2 id="home-genres-title">{title}</h2></div>}
    {!items.length && <LoadState {...result} label={data ? 'No categories available.' : 'Loading categories…'} />}
    <div className="home-directory" id="home-genres">
      {(expanded ? items : items.slice(0, initialTileCount)).map((item, index) => {
        if ('type' in item) {
          return <Link key={item.type} to={`/store?type=${encodeURIComponent(item.type)}`} className="home-directory-category">
            {item.artwork ? <img src={item.artwork} alt="" width="40" height="40" loading="lazy" /> : <LayoutGrid size={40} aria-hidden="true" />}
            <span>{item.label}</span>
          </Link>
        }
        return <Link key={item.slug} to={item.href ?? `/category/${encodeURIComponent(item.slug)}`}
          ref={index === initialTileCount ? firstRevealedTile : undefined}>
          <span>{item.count}<span className="sr-only"> {item.count === 1 ? 'listing' : 'listings'}</span></span>
          {item.artwork && <img src={item.artwork} alt="" width="40" height="40" loading="lazy" />}
          <span>{item.label}</span>
        </Link>
      })}
    </div>
    {items.length > initialTileCount && <div className="home-show-all"><button className="button outline" type="button" aria-expanded={expanded} aria-controls="home-genres" onClick={() => setExpanded(!expanded)}>{expanded ? 'Show less' : 'Load more'}</button></div>}
  </section>
}

export function Home() {
  return <div className="home-landing">
    <Promotions />
    <div className="container home-body">
      <LinkRail section="shortcuts" />
      <Shelf endpoint="section/top-up" wide />
      <Shelf endpoint="best-sellers" />
      <Shelf endpoint="section/game" />
      <LinkRail section="egift" />
      <Shelf endpoint="section/gift-card" />
    </div>
    <div className="home-band home-band-upcoming"><div className="container home-band-inner"><LinkRail section="upcoming" /></div></div>
    <div className="home-band home-band-genres"><div className="container home-band-inner"><Directory /></div></div>
  </div>
}
