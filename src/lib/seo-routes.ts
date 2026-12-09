import { record } from './flight-offers'
import { withMarker } from './affiliate'

// Landing pages for popular flight routes («Günstige Flüge Zürich–Berlin»), so people find the
// site on Google. Only the route list is ours: every price shown on these pages comes from the
// Aviasales cache (Travelpayouts Data API) and every activity from Viator. Without data the page
// says so and links to the normal search instead of showing a number.

/** name: German page name; en: English name for the Viator destination search. */
export interface SeoCity { code: string; name: string; slug: string; country: string; en: string }
export interface SeoRoute { slug: string; origin: SeoCity; destination: SeoCity }

const city = (code: string, name: string, slug: string, country: string, en = name): SeoCity => ({ code, name, slug, country, en })
const ORIGINS = {
  ZRH: city('ZRH', 'Zürich', 'zuerich', 'Schweiz', 'Zurich'),
  GVA: city('GVA', 'Genf', 'genf', 'Schweiz', 'Geneva'),
  BSL: city('BSL', 'Basel', 'basel', 'Schweiz'),
} as const
const DESTINATIONS: Record<string, SeoCity> = {
  BER: city('BER', 'Berlin', 'berlin', 'Deutschland'),
  LON: city('LON', 'London', 'london', 'Grossbritannien'),
  PAR: city('PAR', 'Paris', 'paris', 'Frankreich'),
  BCN: city('BCN', 'Barcelona', 'barcelona', 'Spanien'),
  MAD: city('MAD', 'Madrid', 'madrid', 'Spanien'),
  LIS: city('LIS', 'Lissabon', 'lissabon', 'Portugal', 'Lisbon'),
  OPO: city('OPO', 'Porto', 'porto', 'Portugal'),
  ROM: city('ROM', 'Rom', 'rom', 'Italien', 'Rome'),
  AMS: city('AMS', 'Amsterdam', 'amsterdam', 'Niederlande'),
  VIE: city('VIE', 'Wien', 'wien', 'Österreich', 'Vienna'),
  PRG: city('PRG', 'Prag', 'prag', 'Tschechien', 'Prague'),
  BUD: city('BUD', 'Budapest', 'budapest', 'Ungarn'),
  CPH: city('CPH', 'Kopenhagen', 'kopenhagen', 'Dänemark', 'Copenhagen'),
  ATH: city('ATH', 'Athen', 'athen', 'Griechenland', 'Athens'),
  IST: city('IST', 'Istanbul', 'istanbul', 'Türkei'),
  PMI: city('PMI', 'Mallorca', 'mallorca', 'Spanien', 'Mallorca'),
  AGP: city('AGP', 'Málaga', 'malaga', 'Spanien', 'Malaga'),
  NYC: city('NYC', 'New York', 'new-york', 'USA'),
  DXB: city('DXB', 'Dubai', 'dubai', 'Vereinigte Arabische Emirate'),
  BKK: city('BKK', 'Bangkok', 'bangkok', 'Thailand'),
}
const PLAN: Record<keyof typeof ORIGINS, string[]> = {
  ZRH: ['BER', 'LON', 'PAR', 'BCN', 'MAD', 'LIS', 'OPO', 'ROM', 'AMS', 'VIE', 'PRG', 'BUD', 'CPH', 'ATH', 'IST', 'PMI', 'AGP', 'NYC', 'DXB', 'BKK'],
  GVA: ['LON', 'LIS', 'OPO', 'BCN', 'ROM', 'PMI', 'AMS'],
  BSL: ['LON', 'BER', 'BCN', 'PMI', 'LIS'],
}

export const SEO_ROUTES: readonly SeoRoute[] = (Object.keys(PLAN) as (keyof typeof ORIGINS)[]).flatMap(from =>
  PLAN[from].map(to => {
    const origin = ORIGINS[from], destination = DESTINATIONS[to]
    return { slug: `${origin.slug}-${destination.slug}`, origin, destination }
  }))
export const SEO_ORIGINS: readonly SeoCity[] = Object.values(ORIGINS)

export function routeBySlug(slug: string): SeoRoute | null {
  return SEO_ROUTES.find(route => route.slug === slug) ?? null
}
/** Other routes to the same destination and from the same origin, for internal links. */
export function relatedRoutes(route: SeoRoute, limit = 6): SeoRoute[] {
  const sameDestination = SEO_ROUTES.filter(other => other !== route && other.destination.code === route.destination.code)
  const sameOrigin = SEO_ROUTES.filter(other => other !== route && other.origin.code === route.origin.code && !sameDestination.includes(other))
  return [...sameDestination, ...sameOrigin].slice(0, limit)
}
/** The normal search, pre-filled with the route. */
export function searchHref(route: SeoRoute): string {
  return `/?von=${route.origin.code}&nach=${route.destination.code}#reise-suche`
}

// ---- Aviasales cached prices for a whole month ----

const API = 'https://api.travelpayouts.com'
const AVIASALES = 'https://www.aviasales.com'
const MONTH = /^\d{4}-\d{2}$/
const DAY = /^\d{4}-\d{2}-\d{2}/

export interface RoutePrice {
  date: string
  price: number
  currency: string
  airline: string
  transfers: number
  link: string
}

/** prices_for_dates with only a month: the cheapest one-way prices found for that month. */
export function monthPricesUrl(origin: string, destination: string, month: string, currency = 'chf'): string {
  if (!MONTH.test(month)) throw new Error('Invalid month')
  const params = new URLSearchParams({ origin, destination, departure_at: month, one_way: 'true', direct: 'false', sorting: 'price', currency, limit: '30' })
  return `${API}/aviasales/v3/prices_for_dates?${params}`
}

/** Next `count` months as YYYY-MM, starting with the month of `today` (YYYY-MM-DD). */
export function nextMonths(today: string, count = 3): string[] {
  const year = Number(today.slice(0, 4)), month = Number(today.slice(5, 7))
  return Array.from({ length: count }, (_, index) => {
    const total = month - 1 + index
    return `${year + Math.floor(total / 12)}-${String(total % 12 + 1).padStart(2, '0')}`
  })
}

/**
 * Real prices only: right route, a future departure day, a positive price and an Aviasales link
 * (which gets our partner marker). One price per departure day, the cheapest.
 */
export function normalizeMonthPrices(payload: unknown, origin: string, destination: string, marker: string, today: string, requestedCurrency = 'CHF'): RoutePrice[] {
  const body = record(payload)
  if (body.success !== true || !Array.isArray(body.data)) throw new Error('Unexpected Travelpayouts response')
  const currency = typeof body.currency === 'string' && /^[a-z]{3}$/i.test(body.currency) ? body.currency.toUpperCase() : requestedCurrency
  const byDay = new Map<string, RoutePrice>()
  for (const raw of body.data) {
    const item = record(raw)
    if (item.origin !== origin && item.origin_airport !== origin) continue
    if (item.destination !== destination && item.destination_airport !== destination) continue
    const price = item.price, transfers = item.transfers
    if (typeof price !== 'number' || !Number.isFinite(price) || price <= 0) continue
    if (typeof transfers !== 'number' || !Number.isInteger(transfers) || transfers < 0 || transfers > 9) continue
    if (typeof item.departure_at !== 'string' || !DAY.test(item.departure_at) || !Number.isFinite(Date.parse(item.departure_at))) continue
    const date = item.departure_at.slice(0, 10)
    if (date < today) continue
    if (typeof item.link !== 'string' || !item.link.startsWith('/') || item.link.startsWith('//')) continue
    let link: string
    try {
      const url = new URL(item.link, AVIASALES)
      if (url.origin !== AVIASALES) continue
      link = withMarker(url.href, marker)
    } catch { continue }
    const airline = typeof item.airline === 'string' && /^[A-Z0-9]{2}$/.test(item.airline) ? item.airline : ''
    const known = byDay.get(date)
    if (!known || price < known.price) byDay.set(date, { date, price, currency, airline, transfers, link })
  }
  return Array.from(byDay.values()).sort((a, b) => a.date.localeCompare(b.date))
}

export interface MonthSummary { month: string; cheapest: RoutePrice }
/** Cheapest price per month, in month order. */
export function cheapestPerMonth(prices: readonly RoutePrice[]): MonthSummary[] {
  const months = new Map<string, RoutePrice>()
  for (const price of prices) {
    const month = price.date.slice(0, 7), known = months.get(month)
    if (!known || price.price < known.price) months.set(month, price)
  }
  return Array.from(months.entries()).sort(([a], [b]) => a.localeCompare(b)).map(([month, cheapest]) => ({ month, cheapest }))
}
/** The `limit` cheapest departure days, cheapest first. */
export function cheapestDays(prices: readonly RoutePrice[], limit = 8): RoutePrice[] {
  return [...prices].sort((a, b) => a.price - b.price || a.date.localeCompare(b.date)).slice(0, limit)
}

export function isRoutePrice(value: unknown): value is RoutePrice {
  const item = record(value)
  return typeof item.date === 'string' && typeof item.price === 'number' && typeof item.currency === 'string' && typeof item.airline === 'string' && typeof item.transfers === 'number' && typeof item.link === 'string' && item.link.startsWith(`${AVIASALES}/`)
}
