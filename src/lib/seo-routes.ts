import { record } from './flight-offers'
import { cachedAviasalesLink } from './affiliate'
import { changesAirport } from './aviasales-itinerary'

// Prices for the route landing pages (routes and names: seo-catalog.ts). Every price comes from
// the Aviasales cache (Travelpayouts Data API); without data the page says so and shows none.
export type { SeoRoute } from './seo-catalog'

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
    if (changesAirport(item.link, transfers, item.return_transfers)) continue
    const link = cachedAviasalesLink(item.link, marker, today)
    if (!link) continue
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

/** Cheapest Friday and Saturday departures (for weekend ideas), cheapest first. */
export function weekendDepartures(prices: readonly RoutePrice[], limit = 4): RoutePrice[] {
  return cheapestDays(prices.filter(price => [5, 6].includes(new Date(`${price.date}T12:00:00Z`).getUTCDay())), limit)
}

/** The Sunday after a Friday or Saturday departure (return day of a weekend idea). */
export function weekendReturn(date: string): string {
  const day = new Date(`${date}T12:00:00Z`)
  day.setUTCDate(day.getUTCDate() + ((7 - day.getUTCDay()) % 7 || 7))
  return day.toISOString().slice(0, 10)
}
