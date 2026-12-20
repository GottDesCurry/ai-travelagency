import { record } from './flight-offers'
import { cachedAviasalesLink } from './affiliate'
import { MAX_NIGHTS, nightsBetween, type IdeaFlight } from './trip-planner'
import type { Destination } from './advisor'

// KI-Reiseplaner without the AI (no OpenAI credit, outage): the wish is read with simple rules
// (budget, month, length, travellers, origin) and the destinations are the cheapest real round
// trips from the origin in that month, from the free Aviasales price cache. Nothing is guessed:
// wishes such as «Sonne» cannot be judged without the AI, and the visitor is told so.

const MONTHS: Record<string, number> = {}
const NAMES: string[][] = [
  ['januar', 'jan', 'january', 'janvier', 'gennaio', 'enero', 'januari'],
  ['februar', 'feb', 'february', 'février', 'fevrier', 'febbraio', 'febrero', 'februari'],
  ['märz', 'maerz', 'marz', 'march', 'mars', 'marzo', 'maart'],
  ['april', 'apr', 'avril', 'aprile', 'abril'],
  ['mai', 'may', 'maggio', 'mayo', 'mei'],
  ['juni', 'june', 'juin', 'giugno', 'junio'],
  ['juli', 'july', 'juillet', 'luglio', 'julio'],
  ['august', 'aug', 'août', 'aout', 'agosto', 'augustus'],
  ['september', 'sept', 'sep', 'septembre', 'settembre', 'septiembre'],
  ['oktober', 'okt', 'october', 'oct', 'octobre', 'ottobre', 'octubre'],
  ['november', 'nov', 'novembre', 'noviembre'],
  ['dezember', 'dez', 'december', 'dec', 'décembre', 'decembre', 'dicembre', 'diciembre'],
]
NAMES.forEach((names, index) => names.forEach(name => { MONTHS[name] = index + 1 }))

const WORDS = /[\p{L}]+/gu
const NUMBER_WORDS: Record<string, number> = { zwei: 2, two: 2, deux: 2, due: 2, dos: 2, twee: 2, drei: 3, three: 3, trois: 3, tre: 3, tres: 3, drie: 3, vier: 4, four: 4, quatre: 4, quattro: 4, cuatro: 4, fünf: 5, fuenf: 5, five: 5, cinq: 5, cinque: 5, cinco: 5, vijf: 5 }

export interface LocalWish { budget: number | null; month: number | null; nights: number | null; people: number | null; originText: string | null }

const count = (value: string) => /^\d+$/.test(value) ? Number(value) : NUMBER_WORDS[value.toLowerCase()] ?? null
const range = (value: number | null, min: number, max: number) => value !== null && Number.isInteger(value) && value >= min && value <= max ? value : null

const PER_PERSON = /\b(?:pro person|pro kopf|p\.\s?p\.|pp\b|per person|per head|each|par personne|chacun|a persona|a testa|cada uno|por persona|per persoon|p\.p\.)/iu
/**
 * Budget per person from a wish: an amount for several travellers without «pro Person» counts for
 * all of them together («zu zweit, höchstens 1400 CHF» = 700 per person). Null without an amount.
 */
export function budgetPerPerson(wish: string, people: number): number | null {
  const { budget } = readWishLocally(wish)
  if (budget === null) return null
  return people > 1 && !PER_PERSON.test(wish) ? Math.round(budget / people) : budget
}

/** Reads budget, month, length, travellers and the origin's name from a wish, without AI. */
export function readWishLocally(wish: string): LocalWish {
  const text = wish.toLowerCase()
  const money = text.match(/(\d[\d'’.]*)\s*(?:chf|fr\.?|franken|francs?|eur|€|euro)|(?:chf|fr\.?|eur|€)\s*(\d[\d'’.]*)/i)
  const budget = money ? range(Number((money[1] ?? money[2]).replace(/['’.]/g, '')), 1, 99999) : null
  const month = (text.match(WORDS) ?? []).map(word => MONTHS[word]).find(value => value !== undefined) ?? null
  const n = '(\\d+|[a-zäöüéèàíñ]+)'
  const nightMatch = text.match(new RegExp(`${n}\\s*(?:nächte|naechte|nacht|nights?|nuits?|notti|notte|noches?|nachten|nacht)\\b`, 'u'))
  const dayMatch = text.match(new RegExp(`${n}\\s*(?:tage|tagen|tag|days?|jours?|giorni|días|dias|dagen|dag)\\b`, 'u'))
  const week = /\b(?:eine woche|1 woche|a week|one week|une semaine|una settimana|una semana|een week)\b/u.test(text)
  const nights = range(nightMatch ? count(nightMatch[1]) : dayMatch ? (count(dayMatch[1]) ?? 0) - 1 : week ? 7 : null, 1, MAX_NIGHTS)
  const peopleMatch = text.match(new RegExp(`${n}\\s*(?:personen|person|leute|erwachsene|people|persons|adults|personnes|adultes|persone|adulti|personas|adultos|volwassenen)\\b`, 'u'))
  const people = range(peopleMatch ? count(peopleMatch[1]) : /\b(?:zu zweit|wir zwei|as a couple|à deux|in due|en pareja|met z'n tweeën)\b/u.test(text) ? 2 : null, 1, 9)
  const from = wish.match(/(?:^|\s)(?:ab|von|from|depuis|de|da|desde|vanaf|uit)\s+([A-Za-zÀ-ÿ' -]{3,30}?)(?=[,.;!?]|\s+(?:nach|to|à|a|para|naar|im|in|unter|für|for|mit|with)\b|$)/iu)
  return { budget, month, nights, people, originText: from ? from[1].trim() : null }
}

export function originPricesUrl(origin: string, month: string, currency = 'chf', returnMonth = month): string {
  const params = new URLSearchParams({ origin, departure_at: month, return_at: returnMonth, one_way: 'false', direct: 'false', currency, sorting: 'price', limit: '1000' })
  return `https://api.travelpayouts.com/aviasales/v3/prices_for_dates?${params}`
}

export interface CheapDestination { code: string; city: string; country: string; date: string; returnDate: string; flight: IdeaFlight }

/** Currency of an origin price list (Aviasales sends it lower case), CHF when missing. */
export function payloadCurrency(body: Record<string, unknown>): string {
  return typeof body.currency === 'string' && /^[a-z]{3}$/i.test(body.currency) ? body.currency.toUpperCase() : 'CHF'
}

// Aviasales links carry the itinerary in their «t» parameter: a carrier code, then per direction
// departure and arrival time (10-digit timestamps), duration (6 digits, minutes) and the airports passed, e.g.
// «GVALGWSTNBGY». A direction with n transfers passes n + 2 airports; more means the traveller has
// to change airports on their own (London Gatwick → Stansted), which we do not offer.
const LEG = /(\d{10})(\d{10})(\d{6})((?:[A-Z]{3})+)/g

/** Airports per direction from an Aviasales link, or null when the link has no readable itinerary. */
export function linkAirports(link: unknown): string[][] | null {
  if (typeof link !== 'string') return null
  const t = link.match(/[?&]t=([A-Z0-9]+)_/)?.[1]
  if (!t || t.length < 3) return null
  const legs = Array.from(t.slice(2).matchAll(LEG), match => match[4].match(/[A-Z]{3}/g) ?? [])
  return legs.length ? legs : null
}

/** True only when the link clearly shows an airport change between two flights. */
export function changesAirport(link: unknown, transfers: unknown, returnTransfers: unknown): boolean {
  const legs = linkAirports(link)
  if (!legs) return false
  const stops = [transfers, returnTransfers]
  return legs.slice(0, 2).some((airports, index) => {
    const count = stops[index]
    return typeof count === 'number' && Number.isInteger(count) && count >= 0 && airports.length > count + 2
  })
}

export interface OriginPrice { code: string; place: Destination; date: string; returnDate: string; departureAt: string; returnAt: string; price: number; link: string }

/**
 * One checked round trip from an origin price list: a destination of our airport list, a real
 * price, both days after today and an Aviasales link (with the partner marker). Else null.
 */
export function readOriginPrice(raw: unknown, origin: string, today: string, marker: string, known: Map<string, Destination>): OriginPrice | null {
  const item = record(raw)
  const price = item.price
  const departureAt = typeof item.departure_at === 'string' ? item.departure_at : '', returnAt = typeof item.return_at === 'string' ? item.return_at : ''
  const date = departureAt.slice(0, 10), returnDate = returnAt.slice(0, 10)
  const code = typeof item.destination === 'string' ? item.destination : ''
  const place = known.get(code)
  if (!place || code === origin || (item.origin !== origin && item.origin_airport !== origin)) return null
  if (typeof price !== 'number' || !Number.isFinite(price) || price <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{4}-\d{2}-\d{2}$/.test(returnDate) || date <= today) return null
  if (changesAirport(item.link, item.transfers, item.return_transfers)) return null
  const link = cachedAviasalesLink(item.link, marker, today)
  return link ? { code, place, date, returnDate, departureAt, returnAt, price, link } : null
}

/**
 * Cheapest round trip of the wanted length (else one night off) per destination in our airport
 * list, leaving after today. Destinations within the budget (flight per person) come first.
 */
export function cheapestDestinations(payload: unknown, origin: string, nights: number, today: string, marker: string, destinations: Destination[], budget: number | null, max = 4): CheapDestination[] {
  const body = record(payload)
  if (body.success !== true || !Array.isArray(body.data)) throw new Error('Unexpected Travelpayouts response')
  const currency = payloadCurrency(body)
  const known = new Map(destinations.map(item => [item.code, item]))
  const best = new Map<string, { item: CheapDestination; exact: boolean }>()
  for (const raw of body.data) {
    const entry = readOriginPrice(raw, origin, today, marker, known)
    if (!entry) continue
    const { code, place, date, returnDate, price, link } = entry
    const stay = nightsBetween(date, returnDate)
    const exact = stay === nights
    if (!exact && Math.abs(stay - nights) !== 1) continue
    const found = { item: { code, city: place.city, country: place.country, date, returnDate, flight: { price, currency, link } }, exact }
    const current = best.get(code)
    if (!current || (exact && !current.exact) || (exact === current.exact && price < current.item.flight.price)) best.set(code, found)
  }
  const list = Array.from(best.values()).map(entry => entry.item).sort((a, b) => a.flight.price - b.flight.price)
  const fits = (item: CheapDestination) => budget === null || currency !== 'CHF' || item.flight.price <= budget
  return [...list.filter(fits), ...list.filter(item => !fits(item))].slice(0, max)
}
