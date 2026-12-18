import { record } from './flight-offers'
import { payloadCurrency, readOriginPrice } from './trip-fallback'
import { addDays, nightsBetween, type IdeaFlight } from './trip-planner'
import type { Destination } from './advisor'

// «Wochenend-Trips»: from one origin, the cheapest cached round trips (Aviasales Data API, free)
// that leave on a Friday or Saturday and come back on the Sunday or Monday of the same weekend,
// for the next few weekends. The data is the same origin price list per month as /reiseziele
// (same cache), so a weekend search costs no extra calls once that month was looked up.
// Prices are what Aviasales users found in the last 48 hours, per adult, flight only.
// Nothing is estimated: a destination without a cached weekend price is not shown.

export const WEEKEND_COUNT = 8
/**
 * At most this many month lists are looked up (one Aviasales call each): up to three months
 * plus the month ends in between, where a weekend leaves in one month and comes back in the next.
 */
export const WEEKEND_MAX_MONTHS = 5
export const MAX_WEEKEND_RESULTS = 40
/**
 * A weekend trip needs at least this much time between the outbound and the return departure.
 * Shorter entries (e.g. out Saturday 20:30, back Sunday 06:25) are cheap but no real weekend.
 */
export const MIN_STAY_HOURS = 24
const CODE = /^[A-Z]{3}$/
const DAY = /^\d{4}-\d{2}-\d{2}$/
const TIME = /^\d{4}-\d{2}-\d{2}T(\d{2}:\d{2})/

const weekday = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay()

export interface WeekendRequest { origin: string; weekend: string | 'all'; budget: number | null }
export interface WeekendTrip {
  code: string; city: string; country: string
  /** Friday of the weekend (its key). */
  weekend: string
  date: string; returnDate: string; nights: number
  /** Local departure times as Aviasales sends them (HH:MM), when present. */
  departureTime?: string; returnTime?: string
  flight: IdeaFlight
}
export interface WeekendResult {
  configured: boolean
  origin: string
  /** Fridays of the weekends looked at. */
  weekends: string[]
  weekend: string | 'all'
  budget: number | null
  /** Within the budget (or all, without a budget), cheapest first, one per destination. */
  trips: WeekendTrip[]
  /** How many destinations with a weekend price lie above the budget. */
  aboveBudget: number
}

/**
 * The next weekends as their Fridays. The current weekend counts while a departure is still
 * possible (today is Friday: Saturday departures; earlier in the week: both days).
 */
export function upcomingWeekends(today: string, count = WEEKEND_COUNT): string[] {
  // Days until the next Friday (0 on a Friday). On Saturday and Sunday this is next week's
  // Friday, because this weekend's departure days are over.
  const friday = addDays(today, (5 - weekday(today) + 7) % 7)
  const result: string[] = []
  for (let index = 0; index < count; index++) result.push(addDays(friday, index * 7))
  return result
}

/**
 * Month lists to look up: «YYYY-MM» when out (Fri/Sat) and back (Sun/Mon) lie in the same month,
 * «YYYY-MM>YYYY-MM» when a weekend goes over a month end (e.g. out Sat 30th, back Mon 1st).
 * Aviasales only returns trips whose return lies in the asked return month, so a month end needs
 * its own list. Sorted by date, at most WEEKEND_MAX_MONTHS.
 */
export function weekendMonths(weekends: string[]): string[] {
  const spans = new Set<string>()
  for (const friday of weekends) {
    for (const out of [friday, addDays(friday, 1)]) {
      for (const back of [addDays(friday, 2), addDays(friday, 3)]) {
        const month = out.slice(0, 7), returnMonth = back.slice(0, 7)
        spans.add(month === returnMonth ? month : `${month}>${returnMonth}`)
      }
    }
  }
  return Array.from(spans).sort().slice(0, WEEKEND_MAX_MONTHS)
}

/** Reads and checks the query: origin code, «all» or one upcoming weekend (its Friday), budget in CHF. */
export function readWeekendRequest(params: URLSearchParams, today: string): { ok: true; request: WeekendRequest } | { ok: false } {
  const origin = (params.get('origin') ?? 'ZRH').toUpperCase()
  const weekend = params.get('weekend') ?? 'all'
  const budgetParam = params.get('budget')
  const budget = budgetParam === null || budgetParam === '' ? null : Number(budgetParam)
  if (!CODE.test(origin)) return { ok: false }
  if (budget !== null && (!Number.isInteger(budget) || budget < 20 || budget > 20000)) return { ok: false }
  if (weekend !== 'all' && (!DAY.test(weekend) || !upcomingWeekends(today).includes(weekend))) return { ok: false }
  return { ok: true, request: { origin, weekend, budget } }
}

/** The weekend (Friday) a trip belongs to: out Fri/Sat, back Sun/Mon of the same weekend. */
export function weekendOf(date: string, returnDate: string): string | null {
  const out = weekday(date), back = weekday(returnDate)
  if (out !== 5 && out !== 6) return null
  if (back !== 0 && back !== 1) return null
  const friday = out === 5 ? date : addDays(date, -1)
  const stay = nightsBetween(friday, returnDate)
  return stay >= 2 && stay <= 3 ? friday : null
}

const time = (value: string) => value.match(TIME)?.[1]

/** Hours between two Aviasales timestamps with offset; null when one has no time of day. */
export function stayHours(departureAt: string, returnAt: string): number | null {
  if (!TIME.test(departureAt) || !TIME.test(returnAt)) return null
  const out = Date.parse(departureAt), back = Date.parse(returnAt)
  return Number.isFinite(out) && Number.isFinite(back) ? (back - out) / 3_600_000 : null
}

/**
 * Cheapest weekend round trip per destination over the given weekends, then split by the budget
 * (flight per person, CHF only). Only entries the price list really has; nothing filled in.
 */
export function weekendTrips(payloads: unknown[], origin: string, weekends: string[], today: string, marker: string, destinations: Destination[], budget: number | null): { trips: WeekendTrip[]; aboveBudget: number } {
  const known = new Map(destinations.map(item => [item.code, item]))
  // A weekend abroad: destinations in the origin's own country (Zurich → Geneva) are left out.
  const homeCountry = known.get(origin)?.country
  const wanted = new Set(weekends)
  const best = new Map<string, WeekendTrip>()
  for (const payload of payloads) {
    const body = record(payload)
    if (body.success !== true || !Array.isArray(body.data)) throw new Error('Unexpected Travelpayouts response')
    const currency = payloadCurrency(body)
    for (const raw of body.data) {
      const entry = readOriginPrice(raw, origin, today, marker, known)
      if (!entry || (homeCountry && entry.place.country === homeCountry)) continue
      const weekend = weekendOf(entry.date, entry.returnDate)
      if (!weekend || !wanted.has(weekend)) continue
      const hours = stayHours(entry.departureAt, entry.returnAt)
      if (hours !== null && hours < MIN_STAY_HOURS) continue
      const departureTime = time(entry.departureAt), returnTime = time(entry.returnAt)
      const trip: WeekendTrip = {
        code: entry.code, city: entry.place.city, country: entry.place.country, weekend,
        date: entry.date, returnDate: entry.returnDate, nights: nightsBetween(entry.date, entry.returnDate),
        ...(departureTime ? { departureTime } : {}), ...(returnTime ? { returnTime } : {}),
        flight: { price: entry.price, currency, link: entry.link },
      }
      const current = best.get(trip.code)
      if (!current || trip.flight.price < current.flight.price) best.set(trip.code, trip)
    }
  }
  const all = Array.from(best.values()).sort((a, b) => a.flight.price - b.flight.price || a.date.localeCompare(b.date))
  const fits = (item: WeekendTrip) => budget === null || (item.flight.currency === 'CHF' && item.flight.price <= budget)
  return { trips: all.filter(fits).slice(0, MAX_WEEKEND_RESULTS), aboveBudget: all.filter(item => !fits(item)).length }
}

const optionalTime = (value: unknown) => value === undefined || (typeof value === 'string' && /^\d{2}:\d{2}$/.test(value))
const isTrip = (value: unknown): value is WeekendTrip => {
  const item = record(value), flight = record(item.flight)
  if (typeof item.code !== 'string' || !CODE.test(item.code) || typeof item.city !== 'string' || typeof item.country !== 'string') return false
  if (typeof item.weekend !== 'string' || !DAY.test(item.weekend) || typeof item.date !== 'string' || !DAY.test(item.date) || typeof item.returnDate !== 'string' || !DAY.test(item.returnDate) || typeof item.nights !== 'number') return false
  if (!optionalTime(item.departureTime) || !optionalTime(item.returnTime)) return false
  if (typeof flight.price !== 'number' || !Number.isFinite(flight.price) || typeof flight.currency !== 'string' || typeof flight.link !== 'string') return false
  try { return new URL(flight.link).origin === 'https://www.aviasales.com' } catch { return false }
}
export function isWeekendResult(value: unknown): value is WeekendResult {
  const item = record(value)
  return typeof item.configured === 'boolean' && typeof item.origin === 'string' && typeof item.weekend === 'string'
    && Array.isArray(item.weekends) && item.weekends.every(day => typeof day === 'string' && DAY.test(day))
    && (item.budget === null || typeof item.budget === 'number') && typeof item.aboveBudget === 'number'
    && Array.isArray(item.trips) && item.trips.every(isTrip)
}
