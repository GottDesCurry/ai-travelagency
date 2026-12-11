import { record } from './flight-offers'
import { cheapestDestinations, type CheapDestination } from './trip-fallback'
import { addDays, nightsBetween, targetMonth } from './trip-planner'
import type { Destination } from './advisor'

// «Reiseziele für dein Budget»: from one origin, the cheapest cached round trips (Aviasales
// Data API, free) to every destination in our airport list, for one month or the next few
// months. Prices are what Aviasales users found in the last 48 hours, per adult, flight only.
// Nothing is estimated: a destination without a cached price is simply not shown.

export const EXPLORE_NIGHTS = [2, 3, 4, 5, 7, 10, 14] as const
export const EXPLORE_DEFAULT_NIGHTS = 4
/** «Flexibel» searches this many months, starting next month. */
export const FLEX_MONTH_COUNT = 3
export const MAX_RESULTS = 40
const MONTH = /^\d{4}-\d{2}$/
const CODE = /^[A-Z]{3}$/

export interface ExploreRequest { origin: string; month: string | 'flex'; nights: number; budget: number | null }
export interface ExploreDestination extends CheapDestination { nights: number }
export interface ExploreResult {
  configured: boolean
  origin: string
  months: string[]
  nights: number
  budget: number | null
  /** Within the budget (or all, without a budget), cheapest first. */
  destinations: ExploreDestination[]
  /** How many destinations with a price lie above the budget. */
  aboveBudget: number
}

/** Reads and checks the query (origin code, month YYYY-MM or «flex», nights, budget in CHF). */
export function readExploreRequest(params: URLSearchParams, today: string): { ok: true; request: ExploreRequest } | { ok: false } {
  const origin = (params.get('origin') ?? 'ZRH').toUpperCase()
  const monthParam = params.get('month') ?? 'flex'
  const nights = Number(params.get('nights') ?? EXPLORE_DEFAULT_NIGHTS)
  const budgetParam = params.get('budget')
  const budget = budgetParam === null || budgetParam === '' ? null : Number(budgetParam)
  if (!CODE.test(origin)) return { ok: false }
  if (!(EXPLORE_NIGHTS as readonly number[]).includes(nights)) return { ok: false }
  if (budget !== null && (!Number.isInteger(budget) || budget < 20 || budget > 20000)) return { ok: false }
  if (monthParam !== 'flex' && (!MONTH.test(monthParam) || monthParam < today.slice(0, 7) || monthParam > addDays(today, 365).slice(0, 7))) return { ok: false }
  return { ok: true, request: { origin, month: monthParam, nights, budget } }
}

/** The months to look up: the chosen one, or for «flex» the next three months. */
export function exploreMonths(month: string | 'flex', today: string): string[] {
  if (month !== 'flex') return [month]
  const result: string[] = []
  let current = targetMonth(null, today)
  for (let index = 0; index < FLEX_MONTH_COUNT; index++) {
    result.push(current)
    const [year, value] = current.split('-').map(Number)
    current = value === 12 ? `${year + 1}-01` : `${year}-${String(value + 1).padStart(2, '0')}`
  }
  return result
}

/**
 * Cheapest round trip per destination over all looked-up months (exact length first, else one
 * night more or less, as in the AI trip planner), then split by the budget (flight per person).
 */
export function exploreDestinations(payloads: unknown[], origin: string, nights: number, today: string, marker: string, destinations: Destination[], budget: number | null): { destinations: ExploreDestination[]; aboveBudget: number } {
  const best = new Map<string, ExploreDestination>()
  const score = (item: ExploreDestination) => (item.nights === nights ? 0 : 1e9) + item.flight.price
  for (const payload of payloads) {
    for (const found of cheapestDestinations(payload, origin, nights, today, marker, destinations, null, destinations.length)) {
      const item: ExploreDestination = { ...found, nights: nightsBetween(found.date, found.returnDate) }
      const current = best.get(item.code)
      if (!current || score(item) < score(current)) best.set(item.code, item)
    }
  }
  const all = Array.from(best.values()).sort((a, b) => a.flight.price - b.flight.price)
  const fits = (item: ExploreDestination) => budget === null || (item.flight.currency === 'CHF' && item.flight.price <= budget)
  return { destinations: all.filter(fits).slice(0, MAX_RESULTS), aboveBudget: all.filter(item => !fits(item)).length }
}

const isDestination = (value: unknown): value is ExploreDestination => {
  const item = record(value), flight = record(item.flight)
  if (typeof item.code !== 'string' || !CODE.test(item.code) || typeof item.city !== 'string' || typeof item.country !== 'string') return false
  if (typeof item.date !== 'string' || typeof item.returnDate !== 'string' || typeof item.nights !== 'number') return false
  if (typeof flight.price !== 'number' || !Number.isFinite(flight.price) || typeof flight.currency !== 'string' || typeof flight.link !== 'string') return false
  try { return new URL(flight.link).origin === 'https://www.aviasales.com' } catch { return false }
}
export function isExploreResult(value: unknown): value is ExploreResult {
  const item = record(value)
  return typeof item.configured === 'boolean' && typeof item.origin === 'string' && Array.isArray(item.months) && item.months.every(month => typeof month === 'string')
    && typeof item.nights === 'number' && (item.budget === null || typeof item.budget === 'number') && typeof item.aboveBudget === 'number'
    && Array.isArray(item.destinations) && item.destinations.every(isDestination)
}

/** Link into the normal search on the start page, prefilled and started there. */
export function searchLink(origin: string, item: Pick<ExploreDestination, 'code' | 'date' | 'returnDate'>, people: number): string {
  const params = new URLSearchParams({ von: origin, nach: item.code, hin: item.date, zurueck: item.returnDate, personen: String(people), suche: '1' })
  return `/?${params}#reise-suche`
}
