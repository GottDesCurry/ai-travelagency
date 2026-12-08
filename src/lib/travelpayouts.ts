import { record } from './flight-offers'
import { withMarker, type AviasalesQuery, type TravelpayoutsConfig } from './affiliate'

// Travelpayouts APIs (free with a partner account):
// - Aviasales Data API v3 «prices_for_dates»: cheapest prices that Aviasales users found in
//   the last 48 hours. Cached prices, per adult, not a live offer: always shown as such.
// - Partner link API «links/v1/create»: turns a brand link (e.g. booking.com) into a tracked link.
// Field names follow the Travelpayouts help centre; not yet checked against the live API.
const API = 'https://api.travelpayouts.com'
const AVIASALES = 'https://www.aviasales.com'
type FetchLike = (input: string, init?: RequestInit) => Promise<Response>

export interface CachedFlightPrice {
  price: number
  currency: string
  airline: string
  flightNumber?: string
  departureAt: string
  returnAt?: string
  transfers: number
  returnTransfers?: number
  link: string
}

export function isCachedFlightPrice(value: unknown): value is CachedFlightPrice {
  const item = record(value)
  if (typeof item.price !== 'number' || !Number.isFinite(item.price) || typeof item.currency !== 'string' || typeof item.airline !== 'string' || typeof item.transfers !== 'number' || typeof item.departureAt !== 'string' || typeof item.link !== 'string') return false
  try { return new URL(item.link).origin === AVIASALES } catch { return false }
}

export function pricesForDatesUrl(query: AviasalesQuery, currency = 'chf'): string {
  const params = new URLSearchParams({ origin: query.origin, destination: query.destination, departure_at: query.date, currency, sorting: 'price', limit: '10', direct: 'false' })
  if (query.returnDate) { params.set('return_at', query.returnDate); params.set('one_way', 'false') } else params.set('one_way', 'true')
  return `${API}/aviasales/v3/prices_for_dates?${params}`
}

const count = (value: unknown) => typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < 10 ? value : null
const day = (value: unknown) => typeof value === 'string' && Number.isFinite(Date.parse(value)) ? value.slice(0, 10) : null

/** Keeps only prices for exactly the searched days; links get the partner marker. */
export function normalizeCachedPrices(payload: unknown, query: AviasalesQuery, marker: string, requestedCurrency = 'CHF'): CachedFlightPrice[] {
  const body = record(payload)
  if (body.success !== true || !Array.isArray(body.data)) throw new Error('Unexpected Travelpayouts response')
  const currency = typeof body.currency === 'string' && /^[a-z]{3}$/i.test(body.currency) ? body.currency.toUpperCase() : requestedCurrency
  const result: CachedFlightPrice[] = []
  for (const raw of body.data) {
    const item = record(raw)
    const price = item.price, transfers = count(item.transfers)
    if (typeof price !== 'number' || !Number.isFinite(price) || price <= 0 || transfers === null) continue
    if (item.origin !== query.origin && item.origin_airport !== query.origin) continue
    if (item.destination !== query.destination && item.destination_airport !== query.destination) continue
    if (day(item.departure_at) !== query.date) continue
    if (query.returnDate ? day(item.return_at) !== query.returnDate : item.return_at !== undefined && item.return_at !== null && item.return_at !== '') continue
    if (typeof item.link !== 'string' || !item.link.startsWith('/') || item.link.startsWith('//')) continue
    let link: string
    try {
      const url = new URL(item.link, AVIASALES)
      if (url.origin !== AVIASALES) continue
      link = withMarker(url.href, marker)
    } catch { continue }
    const returnTransfers = count(item.return_transfers)
    result.push({
      price, currency, link, transfers,
      airline: typeof item.airline === 'string' && /^[A-Z0-9]{2}$/.test(item.airline) ? item.airline : '',
      ...(typeof item.flight_number === 'string' || typeof item.flight_number === 'number' ? { flightNumber: String(item.flight_number) } : {}),
      departureAt: String(item.departure_at),
      ...(query.returnDate ? { returnAt: String(item.return_at) } : {}),
      ...(returnTransfers !== null && query.returnDate ? { returnTransfers } : {}),
    })
  }
  return result.sort((a, b) => a.price - b.price).slice(0, 3)
}

export async function fetchCachedPrices(query: AviasalesQuery, config: TravelpayoutsConfig, fetchImpl: FetchLike = fetch): Promise<CachedFlightPrice[]> {
  if (!config.token) return []
  const response = await fetchImpl(pricesForDatesUrl(query), { headers: { 'X-Access-Token': config.token, Accept: 'application/json' }, signal: AbortSignal.timeout(8000) })
  if (!response.ok) throw new Error(`Travelpayouts HTTP ${response.status}`)
  return normalizeCachedPrices(await response.json(), query, config.marker)
}

// Converted partner links rarely change: keep them per server instance for a day.
const LINK_TTL_MS = 24 * 60 * 60 * 1000
const MAX_LINKS = 500
const linkCache = new Map<string, { expires: number; link: string }>()
export function clearPartnerLinkCache(): void { linkCache.clear() }

function partnerUrl(payload: unknown): string | null {
  const links = record(record(payload).result).links
  if (!Array.isArray(links) || !links.length) return null
  const first = record(links[0])
  if (first.code !== 'success' || typeof first.partner_url !== 'string') return null
  try {
    const url = new URL(first.partner_url)
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null
  } catch { return null }
}

/** Tracked partner link for a brand link, or null when the API is not set up or refuses it. */
export async function convertPartnerLink(link: string, config: TravelpayoutsConfig, fetchImpl: FetchLike = fetch, now = Date.now()): Promise<string | null> {
  if (!config.token || !config.trs) return null
  const hit = linkCache.get(link)
  if (hit && hit.expires > now) return hit.link
  const response = await fetchImpl(`${API}/links/v1/create`, {
    method: 'POST',
    headers: { 'X-Access-Token': config.token, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ trs: Number(config.trs), marker: Number(config.marker), shorten: false, links: [{ url: link }] }),
    signal: AbortSignal.timeout(3000),
  })
  if (!response.ok) throw new Error(`Travelpayouts links HTTP ${response.status}`)
  const converted = partnerUrl(await response.json())
  if (!converted) return null
  if (linkCache.size >= MAX_LINKS) { const oldest = linkCache.keys().next().value; if (oldest !== undefined) linkCache.delete(oldest) }
  linkCache.set(link, { expires: now + LINK_TTL_MS, link: converted })
  return converted
}
