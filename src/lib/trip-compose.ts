import { record, type FlightOffer } from './flight-offers'
import type { HotelOffer } from './hotel-offers'
import type { Tour } from './viator'

// Step 2 of the AI trip planner: from the real search results for one destination, pick one
// flight, one hotel and up to two activities. The AI only chooses IDs from what it was sent and
// explains why; totals and the budget check are computed here from the providers' prices.
// Without the AI (no credit, error) the same rules pick a package deterministically.

export const MAX_FLIGHTS = 8
export const MAX_HOTELS = 10
export const MAX_TOURS = 6
export const MAX_PICKED_TOURS = 2
export const BUDGET_CURRENCY = 'CHF'

// stops counts both directions, so a direct outbound with a long connecting return is not «direct».
export interface FlightChoice { id: string; price: number; currency: string; stops: number; airline: string; duration: string; departureAt: string; returnAt?: string; returnDuration?: string }
export interface HotelChoice { id: string; name: string; price: number; currency: string; stars?: number; reviewScore?: number; reviewCount?: number }
export interface TourChoice { code: string; title: string; price: number; currency: string; rating?: number; reviews?: number }
export interface ComposeRequest { wish: string; budget: number | null; people: number; nights: number; flights: FlightChoice[]; hotels: HotelChoice[]; tours: TourChoice[] }
export interface Composition { flightId: string; hotelId: string; tourCodes: string[]; why: string }

/** Real, bookable offers only (no sandbox data), cheapest first, bounded for the AI. */
export function flightChoices(offers: FlightOffer[]): FlightChoice[] {
  return offers.filter(offer => !offer.testData).sort((a, b) => a.price - b.price || a.stops - b.stops).slice(0, MAX_FLIGHTS).map(offer => ({
    id: offer.id, price: offer.price, currency: offer.currency, stops: offer.returnLeg ? (offer.outboundLeg?.stops ?? offer.stops) + offer.returnLeg.stops : offer.stops,
    airline: offer.airline, duration: offer.duration, departureAt: offer.departure.at,
    ...(offer.returnLeg ? { returnAt: offer.returnLeg.departure.at, returnDuration: offer.returnLeg.duration } : {}),
  }))
}
export function hotelChoices(offers: HotelOffer[]): HotelChoice[] {
  return offers.filter((offer): offer is HotelOffer & { price: number } => !offer.testData && offer.price !== null && offer.price > 0 && !!offer.id)
    .sort((a, b) => a.price - b.price).slice(0, MAX_HOTELS).map(offer => ({
      id: offer.id, name: offer.name, price: offer.price, currency: offer.currency,
      ...(offer.stars !== undefined ? { stars: offer.stars } : {}), ...(offer.reviewScore !== undefined ? { reviewScore: offer.reviewScore } : {}), ...(offer.reviewCount !== undefined ? { reviewCount: offer.reviewCount } : {}),
    }))
}
export function tourChoices(tours: Tour[]): TourChoice[] {
  return tours.slice(0, MAX_TOURS).map(tour => ({ code: tour.code, title: tour.title, price: tour.price, currency: tour.currency, ...(tour.rating !== undefined ? { rating: tour.rating } : {}), ...(tour.reviews !== undefined ? { reviews: tour.reviews } : {}) }))
}

/** Flight + hotel per person, only when both are in the same currency (no conversion). */
export function perPerson(flight: { price: number; currency: string }, hotel: { price: number; currency: string }, people: number): number | null {
  if (flight.currency !== hotel.currency || people < 1) return null
  return Math.round((flight.price + hotel.price) / people * 100) / 100
}
/** true/false when the budget (CHF per person) can be compared honestly, otherwise null. */
export function fitsBudget(amount: number | null, currency: string, budget: number | null): boolean | null {
  if (budget === null || amount === null || currency !== BUDGET_CURRENCY) return null
  return amount <= budget
}

// Hotel quality from the provider's guest score (0–10), else stars; unknown counts as average.
const quality = (hotel: HotelChoice) => hotel.reviewScore ?? (hotel.stars ? hotel.stars * 1.8 : 6)
const score = (flight: FlightChoice, hotel: HotelChoice) => quality(hotel) - flight.stops * 1.5

/**
 * Rule-based package: within the budget the best hotel/flight score (cheaper wins ties);
 * without a comparable budget the best score among packages at most 30 % above the cheapest.
 */
export function pickPackage(flights: FlightChoice[], hotels: HotelChoice[], people: number, budget: number | null): { flightId: string; hotelId: string } | null {
  const pairs = flights.flatMap(flight => hotels.flatMap(hotel => {
    const amount = perPerson(flight, hotel, people)
    return amount === null ? [] : [{ flight, hotel, amount, fits: fitsBudget(amount, flight.currency, budget), score: score(flight, hotel) }]
  }))
  if (!pairs.length) return null
  const best = (list: typeof pairs) => list.reduce((a, b) => b.score > a.score || (b.score === a.score && b.amount < a.amount) ? b : a)
  const fitting = pairs.filter(pair => pair.fits === true)
  if (fitting.length) { const pick = best(fitting); return { flightId: pick.flight.id, hotelId: pick.hotel.id } }
  const cheapest = Math.min(...pairs.map(pair => pair.amount))
  const pick = best(pairs.filter(pair => pair.amount <= cheapest * 1.3))
  return { flightId: pick.flight.id, hotelId: pick.hotel.id }
}
/** Flight alone (no hotel offers): fewest stops first, then cheapest; within the budget (per person) when one fits. */
export function pickFlight(flights: FlightChoice[], people: number, budget: number | null): string | null {
  if (!flights.length || people < 1) return null
  const fitting = flights.filter(flight => fitsBudget(flight.price / people, flight.currency, budget) !== false)
  const list = fitting.length ? fitting : flights
  return list.reduce((a, b) => b.stops < a.stops || (b.stops === a.stops && b.price < a.price) ? b : a).id
}
/** Activities without AI: best rated with enough reviews first. */
export function pickTours(tours: TourChoice[]): string[] {
  return [...tours].sort((a, b) => (b.rating ?? 0) * Math.min(b.reviews ?? 0, 500) - (a.rating ?? 0) * Math.min(a.reviews ?? 0, 500)).slice(0, MAX_PICKED_TOURS).map(tour => tour.code)
}

const id = (value: unknown, max = 300): value is string => typeof value === 'string' && value.length > 0 && value.length <= max
const num = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0
const code = (value: unknown): value is string => typeof value === 'string' && /^[A-Z]{3}$/.test(value)
const opt = (value: unknown, check: (v: unknown) => boolean) => value === undefined || check(value)

function readFlightChoice(value: unknown): FlightChoice | null {
  const v = record(value)
  if (!id(v.id) || !num(v.price) || !code(v.currency) || !num(v.stops) || !id(v.airline, 120) || !id(v.duration, 40) || !id(v.departureAt, 40) || !opt(v.returnAt, x => id(x, 40)) || !opt(v.returnDuration, x => id(x, 40))) return null
  return { id: v.id, price: v.price, currency: v.currency, stops: v.stops, airline: v.airline, duration: v.duration, departureAt: v.departureAt, ...(typeof v.returnAt === 'string' ? { returnAt: v.returnAt } : {}), ...(typeof v.returnDuration === 'string' ? { returnDuration: v.returnDuration } : {}) }
}
function readHotelChoice(value: unknown): HotelChoice | null {
  const v = record(value)
  if (!id(v.id) || !id(v.name, 200) || !num(v.price) || !code(v.currency) || !opt(v.stars, num) || !opt(v.reviewScore, num) || !opt(v.reviewCount, num)) return null
  return { id: v.id, name: v.name, price: v.price, currency: v.currency, ...(num(v.stars) ? { stars: v.stars } : {}), ...(num(v.reviewScore) ? { reviewScore: v.reviewScore } : {}), ...(num(v.reviewCount) ? { reviewCount: v.reviewCount } : {}) }
}
function readTourChoice(value: unknown): TourChoice | null {
  const v = record(value)
  if (!id(v.code, 60) || !id(v.title, 300) || !num(v.price) || !code(v.currency) || !opt(v.rating, num) || !opt(v.reviews, num)) return null
  return { code: v.code, title: v.title, price: v.price, currency: v.currency, ...(num(v.rating) ? { rating: v.rating } : {}), ...(num(v.reviews) ? { reviews: v.reviews } : {}) }
}
function readList<T>(value: unknown, max: number, read: (item: unknown) => T | null): T[] | null {
  if (!Array.isArray(value) || value.length > max) return null
  const list = value.map(read)
  return list.every((item): item is T => item !== null) ? list : null
}

export function validateComposeRequest(value: unknown): { ok: true; request: ComposeRequest } | { ok: false; error: string } {
  const v = record(value)
  const wish = typeof v.wish === 'string' ? v.wish.trim() : ''
  const people = v.people, nights = v.nights
  const budget = v.budget === null || v.budget === undefined ? null : typeof v.budget === 'number' && Number.isFinite(v.budget) && v.budget > 0 && v.budget < 100000 ? v.budget : undefined
  const flights = readList(v.flights, MAX_FLIGHTS, readFlightChoice), hotels = readList(v.hotels, MAX_HOTELS, readHotelChoice), tours = readList(v.tours ?? [], MAX_TOURS, readTourChoice)
  if (wish.length < 3 || wish.length > 500 || budget === undefined || typeof people !== 'number' || !Number.isInteger(people) || people < 1 || people > 9
    || typeof nights !== 'number' || !Number.isInteger(nights) || nights < 1 || nights > 30 || !flights?.length || !hotels?.length || !tours) return { ok: false, error: 'Ungültige Anfrage.' }
  return { ok: true, request: { wish, budget, people, nights, flights, hotels, tours } }
}

const noPrice = (value: string) => !/(CHF|EUR|USD|GBP|€|\$|£|Fr\.)\s?\d|\d\s?(CHF|EUR|USD|GBP|€|£|Franken|Euro)/i.test(value)
const noLink = (value: string) => !/https?:\/\/|www\./i.test(value)

/**
 * Accepts the AI's choice only when every ID was offered, the explanation has no amounts or
 * links, and the package keeps to the budget whenever some offered package would.
 */
export function readComposition(value: unknown, request: ComposeRequest): Composition | null {
  const v = record(value)
  const flight = request.flights.find(item => item.id === v.flightId), hotel = request.hotels.find(item => item.id === v.hotelId)
  if (!flight || !hotel || typeof v.why !== 'string' || !v.why.trim() || v.why.length > 600 || !noPrice(v.why) || !noLink(v.why)) return null
  const codes = Array.isArray(v.tourCodes) ? v.tourCodes : []
  const tourCodes = Array.from(new Set(codes.filter((item): item is string => typeof item === 'string' && request.tours.some(tour => tour.code === item)))).slice(0, MAX_PICKED_TOURS)
  const amount = perPerson(flight, hotel, request.people)
  if (amount === null) return null
  const somethingFits = request.flights.some(f => request.hotels.some(h => fitsBudget(perPerson(f, h, request.people), f.currency, request.budget) === true))
  if (somethingFits && fitsBudget(amount, flight.currency, request.budget) !== true) return null
  return { flightId: flight.id, hotelId: hotel.id, tourCodes, why: v.why.trim() }
}

export function isComposition(value: unknown): value is Composition {
  const v = record(value)
  return id(v.flightId) && id(v.hotelId) && Array.isArray(v.tourCodes) && v.tourCodes.every(item => id(item, 60)) && typeof v.why === 'string' && v.why.length <= 600
}
