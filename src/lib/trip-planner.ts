import { record } from './flight-offers'
import type { Destination } from './advisor'
import { INTERESTS, MAX_PLAN_DAYS, type Interest } from './itinerary'
import { validTravelDate } from './trip-search'
import { cachedAviasalesLink } from './affiliate'

// KI-Reiseplaner «ganze Reise aus einem Satz». Step 1 (this file + /api/trip-ideas): the AI reads
// the wish (budget, month, length, travellers, interests, origin) and picks destinations from our
// airport list. Prices for those ideas come only from the free Aviasales price cache (no SerpApi):
// the cheapest round trip of the wanted length in that month. Step 2 (trip-compose.ts) searches the
// chosen destination with the normal providers and puts a package together from real offers.

export const MAX_NIGHTS = MAX_PLAN_DAYS - 1
export const DEFAULT_NIGHTS = 4
export type Assumed = 'origin' | 'nights' | 'month' | 'people'
export interface WishFacts { nights: number | null; people: number | null; origin: string | null; date: string | null; interests: Interest[] }
export interface IdeaFlight { price: number; currency: string; link: string }
export interface TripIdea {
  code: string; city: string; country: string; reason: string
  date: string; returnDate: string
  /** Where the dates come from: the wish itself, the cheapest cached price, or our proposal. */
  datesFrom: 'wish' | 'prices' | 'proposal'
  /** Cheapest cached round trip for one adult (Aviasales), or null when none is known. */
  flight: IdeaFlight | null
}
export interface TripIdeas {
  intro: string; budget: number | null; month: number | null; nights: number; people: number
  origin: string | null; interests: Interest[]; assumed: Assumed[]; ideas: TripIdea[]
  /** The AI was not available: the ideas are the cheapest real trips, chosen by fixed rules. */
  aiDown?: boolean
}
export interface PlannerRequest { wish: string; origin: string | null; people: number | null }

export function validatePlannerRequest(value: unknown): { ok: true; request: PlannerRequest } | { ok: false; error: string } {
  const input = record(value)
  const wish = typeof input.wish === 'string' ? input.wish.trim() : ''
  if (wish.length < 3 || wish.length > 500) return { ok: false, error: 'Bitte deinen Reisewunsch in 3 bis 500 Zeichen beschreiben.' }
  const origin = typeof input.origin === 'string' && /^[A-Z]{3}$/.test(input.origin) ? input.origin : null
  const people = typeof input.people === 'number' && Number.isInteger(input.people) && input.people >= 1 && input.people <= 9 ? input.people : null
  return { ok: true, request: { wish, origin, people } }
}

const int = (value: unknown, min: number, max: number) => typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max ? value : null

/** Extra facts the AI read from the wish. Unknown or out-of-range values become null. */
export function readWishFacts(value: unknown, destinations: Destination[], today: string): WishFacts {
  const input = record(value)
  const known = new Set(destinations.map(item => item.code))
  const origin = typeof input.origin === 'string' && known.has(input.origin.toUpperCase()) ? input.origin.toUpperCase() : null
  const date = validTravelDate(input.date) && input.date > today ? input.date : null
  const interests = Array.isArray(input.interests) ? INTERESTS.filter(item => (input.interests as unknown[]).includes(item)) : []
  return { nights: int(input.nights, 1, MAX_NIGHTS), people: int(input.people, 1, 9), origin, date, interests }
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T12:00:00Z`) + days * 86400000).toISOString().slice(0, 10)
}
export function nightsBetween(date: string, returnDate: string): number {
  return Math.round((Date.parse(`${returnDate}T12:00:00Z`) - Date.parse(`${date}T12:00:00Z`)) / 86400000)
}

/** Month to search (YYYY-MM): the wished month's next occurrence, else next month. */
export function targetMonth(month: number | null, today: string): string {
  const year = Number(today.slice(0, 4)), current = Number(today.slice(5, 7))
  const wanted = month ?? (current % 12) + 1
  const targetYear = wanted < current ? year + 1 : year
  return `${targetYear}-${String(wanted).padStart(2, '0')}`
}

export type MonthPart = 'early' | 'mid' | 'late'
/** Departure days (from, to) that count as early, mid or late in a month. */
export const MONTH_PART_DAYS: Record<MonthPart, [number, number]> = { early: [1, 10], mid: [8, 22], late: [18, 31] }
const PART_WORDS: [MonthPart, RegExp][] = [
  ['early', /\b(?:anfang|early|beginning of|start of|début|debut|inizio|primi di|principios de|a principios|begin)\s/iu],
  ['mid', /\b(?:mitte|mid|middle of|metà|meta|mediados de|half|midden)[\s-]|(?:^|\s)mi-/iu],
  // «fine settimana», «fin de semaine» are the weekend, not the end of the month.
  ['late', /\b(?:ende|end of|late|finales de|eind)\s|\b(?:fin|fine)\s(?!(?:de\s)?(?:settimana|semaine))/iu],
]
/** «Ende Februar», «early May», «mi-mars»: which part of the month the wish names, else null. */
export function monthPart(wish: string): MonthPart | null {
  for (const [part, words] of PART_WORDS) if (words.test(`${wish} `)) return part
  return null
}

/** Proposed departure when no price says better: the 10th (or the named part) of the month, at least two weeks ahead. */
export function proposedDate(month: string, today: string, part: MonthPart | null = null): string {
  const target = `${month}-${part === 'early' ? '03' : part === 'mid' ? '15' : part === 'late' ? '22' : '10'}`, soonest = addDays(today, 14)
  return target > soonest ? target : soonest
}

const day = (value: unknown) => typeof value === 'string' && Number.isFinite(Date.parse(value)) ? value.slice(0, 10) : null
const AVIASALES = 'https://www.aviasales.com'

export function monthPricesUrl(origin: string, destination: string, month: string, currency = 'chf'): string {
  const params = new URLSearchParams({ origin, destination, departure_at: month, return_at: month, one_way: 'false', direct: 'false', currency, sorting: 'price', limit: '300' })
  return `https://api.travelpayouts.com/aviasales/v3/prices_for_dates?${params}`
}

/**
 * Cheapest cached round trip of exactly `nights` nights (else one night more or less) that
 * leaves after `today` (and in the named part of the month, «Ende Februar»). Only values from the response; the link gets our partner marker.
 */
export function cheapestStay(payload: unknown, origin: string, destination: string, nights: number, today: string, marker: string, part: MonthPart | null = null): { date: string; returnDate: string; flight: IdeaFlight } | null {
  const [firstDay, lastDay] = part ? MONTH_PART_DAYS[part] : [1, 31]
  const body = record(payload)
  if (body.success !== true || !Array.isArray(body.data)) throw new Error('Unexpected Travelpayouts response')
  const currency = typeof body.currency === 'string' && /^[a-z]{3}$/i.test(body.currency) ? body.currency.toUpperCase() : 'CHF'
  type Found = { date: string; returnDate: string; flight: IdeaFlight }
  let exact: Found | null = null
  let near: Found | null = null
  for (const raw of body.data) {
    const item = record(raw)
    const price = item.price, date = day(item.departure_at), returnDate = day(item.return_at)
    if (typeof price !== 'number' || !Number.isFinite(price) || price <= 0 || !date || !returnDate || date <= today) continue
    const dayOfMonth = Number(date.slice(8, 10))
    if (dayOfMonth < firstDay || dayOfMonth > lastDay) continue
    if (item.origin !== origin && item.origin_airport !== origin) continue
    if (item.destination !== destination && item.destination_airport !== destination) continue
    const link = cachedAviasalesLink(item.link, marker, today)
    if (!link) continue
    const stay = nightsBetween(date, returnDate)
    const found: Found = { date, returnDate, flight: { price, currency, link } }
    if (stay === nights) { if (!exact || price < exact.flight.price) exact = found }
    else if (Math.abs(stay - nights) === 1 && stay >= 1) { if (!near || price < near.flight.price) near = found }
  }
  return exact ?? near
}

export function isTripIdeas(value: unknown): value is TripIdeas {
  const v = record(value)
  if (typeof v.intro !== 'string' || typeof v.nights !== 'number' || typeof v.people !== 'number' || !Array.isArray(v.ideas) || !Array.isArray(v.assumed) || !Array.isArray(v.interests)) return false
  if (v.aiDown !== undefined && typeof v.aiDown !== 'boolean') return false
  if (!(v.budget === null || typeof v.budget === 'number') || !(v.month === null || typeof v.month === 'number') || !(v.origin === null || (typeof v.origin === 'string' && /^[A-Z]{3}$/.test(v.origin)))) return false
  return v.ideas.length > 0 && v.ideas.every(raw => {
    const idea = record(raw), flight = idea.flight === null ? null : record(idea.flight)
    return typeof idea.code === 'string' && /^[A-Z]{3}$/.test(idea.code) && typeof idea.city === 'string' && typeof idea.country === 'string' && typeof idea.reason === 'string'
      && validTravelDate(idea.date) && validTravelDate(idea.returnDate) && idea.returnDate > idea.date
      && (idea.datesFrom === 'wish' || idea.datesFrom === 'prices' || idea.datesFrom === 'proposal')
      && (flight === null || (typeof flight.price === 'number' && Number.isFinite(flight.price) && typeof flight.currency === 'string' && typeof flight.link === 'string' && flight.link.startsWith(`${AVIASALES}/`)))
  })
}
