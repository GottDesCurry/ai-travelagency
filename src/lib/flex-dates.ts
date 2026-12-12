import { record } from './flight-offers'
import { withMarker } from './affiliate'
import { validTravelDate } from './trip-search'
import { daysBetween, shiftDate } from './flight-calendar'

// Flexible dates (±3 days) and cheapest months, from the Travelpayouts Aviasales Data API
// (free, cached prices that Aviasales users found in the last 48 hours, per adult).
// - Days: «prices_for_dates» with exact dates, one call per day (same request as the shared
//   flight search, so the format is known), cheapest price for exactly that day pair.
// - Months: «grouped_prices» with group_by=month, one call. Only entries whose trip length
//   matches the search are kept; nothing is estimated or filled in.
const API = 'https://api.travelpayouts.com'
const AVIASALES = 'https://www.aviasales.com'
export const FLEX_DAYS = 3
export const FLEX_MONTHS = 12

export interface FlexPrice {
  /** Departure day (YYYY-MM-DD). */
  date: string
  returnDate?: string
  /** Price per adult, as Aviasales reports it. */
  price: number
  currency: string
  transfers: number
  airline: string
  link: string
}
export interface FlexMonth extends FlexPrice { month: string }
export interface FlexDatesResult { configured: boolean; days: FlexPrice[]; months: FlexMonth[]; roundTripMonths: boolean }

const MONTH = /^\d{4}-\d{2}$/
const day = (value: unknown) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value) && Number.isFinite(Date.parse(value)) ? value.slice(0, 10) : null
const count = (value: unknown) => typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < 10 ? value : null

export function isFlexPrice(value: unknown): value is FlexPrice {
  const item = record(value)
  if (!validTravelDate(item.date) || (item.returnDate !== undefined && !validTravelDate(item.returnDate))) return false
  if (typeof item.price !== 'number' || !Number.isFinite(item.price) || item.price <= 0) return false
  if (typeof item.currency !== 'string' || !/^[A-Z]{3}$/.test(item.currency) || typeof item.airline !== 'string') return false
  if (typeof item.transfers !== 'number' || !Number.isInteger(item.transfers) || item.transfers < 0) return false
  if (typeof item.link !== 'string') return false
  try { return new URL(item.link).origin === AVIASALES } catch { return false }
}
export function isFlexMonth(value: unknown): value is FlexMonth {
  const month = record(value).month
  return isFlexPrice(value) && typeof month === 'string' && MONTH.test(month) && value.date.startsWith(month)
}
export function isFlexDatesResult(value: unknown): value is FlexDatesResult {
  const item = record(value)
  return typeof item.configured === 'boolean' && typeof item.roundTripMonths === 'boolean' && Array.isArray(item.days) && item.days.every(isFlexPrice) && Array.isArray(item.months) && item.months.every(isFlexMonth)
}

/** The days around the searched date (±3), today or later; the trip length stays the same. */
export function flexWindow(date: string, returnDate: string | undefined, today: string, span = FLEX_DAYS): { date: string; returnDate?: string }[] {
  const nights = returnDate ? daysBetween(date, returnDate) : 0
  const result: { date: string; returnDate?: string }[] = []
  for (let offset = -span; offset <= span; offset++) {
    const shifted = shiftDate(date, offset)
    if (shifted < today) continue
    result.push({ date: shifted, ...(returnDate ? { returnDate: shiftDate(shifted, nights) } : {}) })
  }
  return result
}

function partnerLink(value: unknown, marker: string): string | null {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) return null
  try {
    const url = new URL(value, AVIASALES)
    return url.origin === AVIASALES ? withMarker(url.href, marker) : null
  } catch { return null }
}
const sameCode = (item: Record<string, unknown>, field: 'origin' | 'destination', code: string) => item[field] === code || item[`${field}_airport`] === code
export const currencyOf = (body: Record<string, unknown>, fallback: string) => typeof body.currency === 'string' && /^[a-z]{3}$/i.test(body.currency) ? body.currency.toUpperCase() : fallback

/** One price entry, kept only when route, dates and trip length match the search exactly. */
export function flexEntry(raw: unknown, origin: string, destination: string, nights: number | null, currency: string, marker: string): FlexPrice | null {
  const item = record(raw)
  const price = item.price, transfers = count(item.transfers), date = day(item.departure_at)
  if (typeof price !== 'number' || !Number.isFinite(price) || price <= 0 || transfers === null || !date) return null
  if (!sameCode(item, 'origin', origin) || !sameCode(item, 'destination', destination)) return null
  const back = day(item.return_at)
  if (nights === null ? back !== null : back === null || daysBetween(date, back) !== nights) return null
  const link = partnerLink(item.link, marker)
  if (!link) return null
  return {
    date, ...(back ? { returnDate: back } : {}), price, currency, transfers, link,
    airline: typeof item.airline === 'string' && /^[A-Z0-9]{2}$/.test(item.airline) ? item.airline : '',
  }
}

export function dayPricesUrl(origin: string, destination: string, date: string, returnDate?: string, currency = 'chf'): string {
  const params = new URLSearchParams({ origin, destination, departure_at: date, currency, sorting: 'price', limit: '30', direct: 'false', one_way: returnDate ? 'false' : 'true' })
  if (returnDate) params.set('return_at', returnDate)
  return `${API}/aviasales/v3/prices_for_dates?${params}`
}

/** Cheapest cached price for exactly this departure (and return) day, or null. */
export function cheapestForDay(payload: unknown, origin: string, destination: string, date: string, returnDate: string | undefined, marker: string): FlexPrice | null {
  const body = record(payload)
  if (body.success !== true || !Array.isArray(body.data)) throw new Error('Unexpected Travelpayouts response')
  const currency = currencyOf(body, 'CHF')
  const nights = returnDate ? daysBetween(date, returnDate) : null
  let best: FlexPrice | null = null
  for (const raw of body.data) {
    const entry = flexEntry(raw, origin, destination, nights, currency, marker)
    if (!entry || entry.date !== date || (returnDate && entry.returnDate !== returnDate)) continue
    if (!best || entry.price < best.price) best = entry
  }
  return best
}

export function monthPricesUrl(origin: string, destination: string, nights: number | null, currency = 'chf'): string {
  const params = new URLSearchParams({ origin, destination, group_by: 'month', currency, direct: 'false' })
  if (nights !== null) { params.set('min_trip_duration', String(nights)); params.set('max_trip_duration', String(nights)) }
  return `${API}/aviasales/v3/grouped_prices?${params}`
}

/** Cheapest cached price per month (from this month on, at most 12), for the searched trip length. */
export function cheapestPerMonth(payload: unknown, origin: string, destination: string, nights: number | null, today: string, marker: string): FlexMonth[] {
  const body = record(payload)
  const data = body.data
  if (body.success !== true || typeof data !== 'object' || data === null || Array.isArray(data)) throw new Error('Unexpected Travelpayouts response')
  const currency = currencyOf(body, 'CHF')
  const months = new Map<string, FlexMonth>()
  for (const raw of Object.values(data)) {
    const entry = flexEntry(raw, origin, destination, nights, currency, marker)
    if (!entry || entry.date < today) continue
    const month = entry.date.slice(0, 7)
    const known = months.get(month)
    if (!known || entry.price < known.price) months.set(month, { ...entry, month })
  }
  return Array.from(months.values()).sort((a, b) => a.month.localeCompare(b.month)).slice(0, FLEX_MONTHS)
}
