import { useEffect, useState } from 'react'

export type Product = {
  slug: string
  title: string
  platform: string
  region: string
  genre: string
  description: string
  artwork: string
  retailCents: number
  hideComparisonPrice?: boolean
  priceCents: number
  offerCount: number
  bestOfferId: number
  href?: string
}
export type Offer = { id: number; seller: string; rating: number; priceCents: number }
export type Banner = { id: number; headline: string; artwork: string; previewArtwork: string; actionLabel: string; actionUrl: string }
export type Rail = { title: string; items: Product[]; actionUrl: string; moreItems?: Product[] }
export type ShopCategory = { label: string; type: string; artwork?: string }
export type HomeLink = { label: string; href: string; artwork?: string }
export type Genre = { slug: string; label: string; count: number }
export type Catalog = { items: Product[]; total: number; page: number; pageSize: number }
export type Line = {
  offerId: number
  slug?: string
  title: string
  seller: string
  platform: string
  region: string
  artwork?: string
  priceCents: number
  key?: string
}
export type Quote = { items: Line[]; missingOfferIds: number[]; totalCents: number }
export type Order = { id: string; createdAt: string; totalCents: number; itemCount?: number; items?: Line[]; paymentMethod?: string }
export type GetToken = () => Promise<string | null>

export class APIError extends Error {
  constructor(message: string, public status: number) {
    super(message)
  }
}

export async function api<T>(path: string, options: { signal?: AbortSignal; body?: unknown; getToken?: GetToken } = {}): Promise<T> {
  const headers = new Headers({ Accept: 'application/json' })
  if (options.getToken) {
    const token = await options.getToken()
    if (!token) throw new APIError('Please sign in to continue.', 401)
    headers.set('Authorization', `Bearer ${token}`)
  }
  if (options.body !== undefined) headers.set('Content-Type', 'application/json')
  const response = await fetch('/api' + path, {
    method: options.body === undefined ? 'GET' : 'POST',
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    headers,
    signal: options.signal,
  })
  if (!response.ok) {
    const detail = await response.json().catch(() => null)
    throw new APIError(detail?.error ?? 'The service is unavailable. Please try again.', response.status)
  }
  return response.json() as Promise<T>
}

export function useResource<T>(path: string | null, getToken?: GetToken, body?: string, fallbackPath?: string) {
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<{ key: string; data?: T; error?: string }>({ key: '' })
  const key = JSON.stringify([path, body, fallbackPath, attempt])
  useEffect(() => {
    if (path === null) return
    const controller = new AbortController()
    const options = { signal: controller.signal, getToken, body: body === undefined ? undefined : JSON.parse(body) }
    api<T>(path, options)
      .catch(error => {
        // During a rolling deploy an older server may not have the new route.
        if (fallbackPath && !controller.signal.aborted && error instanceof APIError && error.status === 404) {
          return api<T>(fallbackPath, options)
        }
        throw error
      })
      .then(data => { if (!controller.signal.aborted) setState({ key, data }) })
      .catch(error => {
        if (!controller.signal.aborted) setState({ key, error: error.message || 'Something went wrong. Please try again.' })
      })
    return () => controller.abort()
  }, [path, body, fallbackPath, key, getToken])
  return { ...(state.key === key ? state : {}), retry: () => setAttempt(n => n + 1) }
}

const currency = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' })
export const money = (cents: number) => currency.format(cents / 100)
export const orderDate = (value: string) => new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' }).format(new Date(value))
