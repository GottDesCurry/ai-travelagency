import { record } from './flight-offers'
import { currencyOf, flexEntry, isFlexPrice, type FlexPrice } from './flex-dates'
import { daysBetween } from './flight-calendar'

// «Beste Reisezeit»: when is it cheapest to fly a route? Built only from prices that the
// free Aviasales cache (Travelpayouts Data API) holds for the next months, one cheapest price
// per departure day. From those real prices we show the median per weekday and the cheapest
// days. Nothing is predicted: the cache says nothing about whether prices will rise or fall,
// and when it holds too few days the answer says so instead of naming a «best» weekday.
const API = 'https://api.travelpayouts.com'
export const BEST_TIME_MONTHS = 4
/** At least this many comparable days with a price before we compare weekdays at all. */
export const MIN_DAYS = 14
/** A month needs this many priced days before its days are compared with its median. */
export const MIN_PER_MONTH = 3
/** A weekday needs this many priced days before it can be called the cheapest. */
export const MIN_PER_WEEKDAY = 3
/** Below this difference to the median of all days, weekdays count as «about the same». */
export const CLEAR_PERCENT = 5
export const MAX_NIGHTS = 30

export interface BestTimeResult {
  configured: boolean
  /** First and last day that was asked for (today up to the end of the last month). */
  from: string
  to: string
  /** Trip length in nights for round trips, null for one way. */
  nights: number | null
  days: FlexPrice[]
}
/**
 * One departure weekday. `relative` is the median of «price of the day ÷ median of its month − 1»
 * in percent, so expensive holiday weeks in one month do not make a weekday look dear or cheap.
 */
export interface WeekdayStat { weekday: number; count: number; relative: number; min: number }
export interface BestTimeAnalysis {
  /** Monday = 0 … Sunday = 6; weekdays without any price have count 0. */
  weekdays: WeekdayStat[]
  verdict: 'clear' | 'even' | 'sparse'
  cheapestWeekday: WeekdayStat | null
  /** Percent the cheapest weekday lies below the median of its months (positive = cheaper). */
  belowPercent: number
  cheapestDays: FlexPrice[]
  covered: number
  total: number
}

const MONTH = /^\d{4}-\d{2}$/
const DATE = /^\d{4}-\d{2}-\d{2}$/

export function isBestTimeResult(value: unknown): value is BestTimeResult {
  const item = record(value)
  const nights = item.nights
  return typeof item.configured === 'boolean' && typeof item.from === 'string' && DATE.test(item.from) && typeof item.to === 'string' && DATE.test(item.to)
    && (nights === null || (typeof nights === 'number' && Number.isInteger(nights) && nights > 0 && nights <= MAX_NIGHTS))
    && Array.isArray(item.days) && item.days.every(isFlexPrice)
}

/** This month and the following ones (YYYY-MM). */
export function bestTimeMonths(today: string, count = BEST_TIME_MONTHS): string[] {
  const [year, month] = today.split('-').map(Number)
  return Array.from({ length: count }, (_, i) => {
    const value = new Date(Date.UTC(year, month - 1 + i, 1))
    return value.toISOString().slice(0, 7)
  })
}
/** Last day of a month (YYYY-MM-DD). */
export function monthEnd(month: string): string {
  const [year, value] = month.split('-').map(Number)
  return new Date(Date.UTC(year, value, 0)).toISOString().slice(0, 10)
}

/** Cheapest cached price per departure day of one month (grouped_prices, group_by=departure_at). */
export function dailyPricesUrl(origin: string, destination: string, month: string, nights: number | null, currency = 'chf'): string {
  if (!MONTH.test(month)) throw new Error('Invalid month')
  const params = new URLSearchParams({ origin, destination, departure_at: month, group_by: 'departure_at', currency, direct: 'false' })
  if (nights !== null) { params.set('min_trip_duration', String(nights)); params.set('max_trip_duration', String(nights)) }
  return `${API}/aviasales/v3/grouped_prices?${params}`
}
/** Fallback: all cached prices of one month for the route (prices_for_dates, same format as the flight search). */
export function monthListUrl(origin: string, destination: string, month: string, nights: number | null, currency = 'chf'): string {
  if (!MONTH.test(month)) throw new Error('Invalid month')
  const params = new URLSearchParams({ origin, destination, departure_at: month, currency, sorting: 'price', limit: '1000', direct: 'false', one_way: nights === null ? 'true' : 'false' })
  return `${API}/aviasales/v3/prices_for_dates?${params}`
}

/**
 * Cheapest price per departure day from one Aviasales answer. `data` may be an object (grouped
 * by day) or a list; every entry must match route and trip length exactly, past days are dropped.
 */
export function cheapestPerDay(payload: unknown, origin: string, destination: string, nights: number | null, today: string, marker: string): FlexPrice[] {
  const body = record(payload)
  const data = body.data
  if (body.success !== true || typeof data !== 'object' || data === null) throw new Error('Unexpected Travelpayouts response')
  const currency = currencyOf(body, 'CHF')
  const days = new Map<string, FlexPrice>()
  for (const raw of Array.isArray(data) ? data : Object.values(data)) {
    const entry = flexEntry(raw, origin, destination, nights, currency, marker)
    if (!entry || entry.date < today) continue
    const known = days.get(entry.date)
    if (!known || entry.price < known.price) days.set(entry.date, entry)
  }
  return Array.from(days.values()).sort((a, b) => a.date.localeCompare(b.date))
}

/** Merges day lists (one per month), keeps the cheapest per day and one currency only. */
export function mergeDays(lists: FlexPrice[][]): FlexPrice[] {
  const days = new Map<string, FlexPrice>()
  for (const entry of lists.flat()) {
    const known = days.get(entry.date)
    if (!known || entry.price < known.price) days.set(entry.date, entry)
  }
  const sorted = Array.from(days.values()).sort((a, b) => a.date.localeCompare(b.date))
  const currency = sorted[0]?.currency
  return sorted.filter(day => day.currency === currency)
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b), mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}
/** Monday = 0 … Sunday = 6. */
export const weekdayOf = (date: string) => (new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7

/** Weekday comparison (each day against the median of its month) and the cheapest days, from real cached prices only. */
export function analyseBestTime(result: BestTimeResult): BestTimeAnalysis {
  const days = result.days
  const total = Math.max(daysBetween(result.from, result.to) + 1, 0)
  const byMonth = new Map<string, number[]>()
  for (const day of days) byMonth.set(day.date.slice(0, 7), [...(byMonth.get(day.date.slice(0, 7)) ?? []), day.price])
  const monthMedian = new Map(Array.from(byMonth).filter(([, prices]) => prices.length >= MIN_PER_MONTH).map(([month, prices]) => [month, median(prices)]))
  const comparable = days.flatMap(day => {
    const base = monthMedian.get(day.date.slice(0, 7))
    return base ? [{ day, ratio: day.price / base }] : []
  })
  const weekdays: WeekdayStat[] = Array.from({ length: 7 }, (_, weekday) => {
    const items = comparable.filter(item => weekdayOf(item.day.date) === weekday)
    return { weekday, count: items.length, relative: items.length ? Math.round((median(items.map(item => item.ratio)) - 1) * 100) : 0, min: items.length ? Math.min(...items.map(item => item.day.price)) : 0 }
  })
  const cheapestDays = [...days].sort((a, b) => a.price - b.price || a.date.localeCompare(b.date)).slice(0, 5)
  const candidates = weekdays.filter(stat => stat.count >= MIN_PER_WEEKDAY)
  const enough = comparable.length >= MIN_DAYS && candidates.length >= 2
  if (!enough) return { weekdays, verdict: 'sparse', cheapestWeekday: null, belowPercent: 0, cheapestDays, covered: days.length, total }
  const cheapest = candidates.reduce((best, stat) => stat.relative < best.relative ? stat : best)
  const belowPercent = -cheapest.relative
  const clear = belowPercent >= CLEAR_PERCENT
  return { weekdays, verdict: clear ? 'clear' : 'even', cheapestWeekday: clear ? cheapest : null, belowPercent, cheapestDays, covered: days.length, total }
}
