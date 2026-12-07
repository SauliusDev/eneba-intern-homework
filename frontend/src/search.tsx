import { useEffect, useId, useState, type FormEvent, type KeyboardEvent } from 'react'
import { ArrowRight, Search } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { money, useResource, type Product } from './api'

export function GlobalSearch() {
  const navigate = useNavigate()
  const location = useLocation()
  const currentQuery = location.pathname.startsWith('/store') ? new URLSearchParams(location.search).get('q') ?? '' : ''
  const [query, setQuery] = useState(currentQuery)
  const [debounced, setDebounced] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const listId = useId()
  const trimmed = query.trim()
  useEffect(() => {
    setQuery(currentQuery)
    setOpen(false)
    setActive(-1)
  }, [currentQuery, location.key])
  useEffect(() => {
    if (!open || trimmed.length < 2) return
    const timer = setTimeout(() => setDebounced(trimmed), 160)
    return () => clearTimeout(timer)
  }, [trimmed, open])
  const result = useResource<Product[]>(open && trimmed.length >= 2 && trimmed === debounced
    ? `/products/suggestions?${new URLSearchParams({ q: trimmed })}` : null)
  const matches = result.data ?? []
  const shown = open && matches.length > 0

  function pick(slug: string) {
    setOpen(false)
    navigate(`/game/${slug}`)
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    const item = shown ? matches[active] : undefined
    if (item) {
      pick(item.slug)
      return
    }
    setOpen(false)
    navigate(trimmed ? `/store?${new URLSearchParams({ q: trimmed })}` : '/store')
  }

  function handleKeys(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') {
      setOpen(false)
      setActive(-1)
      return
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    if (!shown) {
      setOpen(true)
      return
    }
    event.preventDefault()
    setActive(index => index < 0 ? (event.key === 'ArrowDown' ? 0 : matches.length - 1)
      : (index + (event.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length)
  }

  return <form className="search" onSubmit={submit} role="search" onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setOpen(false)
      setActive(-1)
    }
  }}>
    <Search size={21} aria-hidden="true" />
    <input type="text" role="combobox" aria-label="Search products" aria-autocomplete="list"
      aria-expanded={shown} aria-controls={shown ? listId : undefined}
      aria-activedescendant={shown && matches[active] ? `${listId}-${active}` : undefined}
      autoComplete="off" placeholder="Search for games, top-ups and more" value={query} maxLength={100}
      onFocus={() => setOpen(true)} onKeyDown={handleKeys}
      onChange={event => { setActive(-1); setQuery(event.target.value); setOpen(true) }} />
    <button type="submit" aria-label="Search" onPointerDown={() => setActive(-1)}><ArrowRight size={19} /></button>
    {shown && <ul className="search-results" id={listId} role="listbox" aria-label="Matching products">
      {matches.map((item, index) => <li key={item.slug} id={`${listId}-${index}`} role="option" aria-selected={active === index}
        onPointerDown={event => event.preventDefault()} onClick={() => pick(item.slug)}>
        <img src={item.artwork} width="32" height="43" alt="" />
        <span><strong>{item.title}</strong><small>{item.platform} · {item.region}</small></span>
        <strong>{money(item.priceCents)}</strong>
      </li>)}
    </ul>}
  </form>
}
