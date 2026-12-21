import { isoDuration, record, type FlightLeg, type FlightOffer } from './flight-offers'
import { localAirportTime } from './airport-time'
import { cachedAviasalesLink, type AviasalesQuery, type TravelpayoutsConfig } from './affiliate'
import { changesAirport, linkAirports } from './aviasales-itinerary'
import { airlineName } from './airline-names'

// Travelpayouts APIs (free with a partner account):
// - Aviasales Data API v3 «prices_for_dates»: cheapest prices that Aviasales users found in
//   the last 48 hours (docs; live links were up to 7 days old). Per adult, not a live offer.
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

export function pricesForDatesUrl(query: AviasalesQuery, currency = 'chf', limit = 10): string {
  const params = new URLSearchParams({ origin: query.origin, destination: query.destination, departure_at: query.date, currency, sorting: 'price', limit: String(limit), direct: 'false' })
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
    if (changesAirport(item.link, transfers, item.return_transfers)) continue
    const link = cachedAviasalesLink(item.link, marker)
    if (!link) continue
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

async function fetchPricesPayload(url: string, token: string, fetchImpl: FetchLike): Promise<unknown> {
  const response = await fetchImpl(url, { headers: { 'X-Access-Token': token, Accept: 'application/json' }, signal: AbortSignal.timeout(8000) })
  if (!response.ok) throw new Error(`Travelpayouts HTTP ${response.status}`)
  return response.json()
}

export async function fetchCachedPrices(query: AviasalesQuery, config: TravelpayoutsConfig, fetchImpl: FetchLike = fetch): Promise<CachedFlightPrice[]> {
  if (!config.token) return []
  return normalizeCachedPrices(await fetchPricesPayload(pricesForDatesUrl(query), config.token, fetchImpl), query, config.marker)
}

const minutes = (value: unknown) => typeof value === 'number' && Number.isInteger(value) && value > 0 && value < 72 * 60 ? value : null
const airportCode = (value: unknown) => typeof value === 'string' && /^[A-Z]{3}$/.test(value) ? value : null

// One direction of a cached price. Aviasales sends airline, airports, departure time (with
// offset), total travel time and number of stops, but not the connecting flights: the leg has a
// single entry from departure to arrival and the stop count. The arrival is departure plus travel
// time, shown in the arrival airport's own time zone; without a known time zone it is dropped.
function cachedLeg(from: string, to: string, departureAt: unknown, duration: unknown, stops: number, airline: string, airports?: string[]): FlightLeg | null {
  const travel = minutes(duration)
  const start = typeof departureAt === 'string' ? Date.parse(departureAt) : NaN
  if (!travel || !Number.isFinite(start) || typeof departureAt !== 'string' || !/(?:Z|[+-]\d{2}:?\d{2})$/.test(departureAt)) return null
  const departure = localAirportTime(start, from), arrival = localAirportTime(start + travel * 60000, to)
  if (!departure || !arrival) return null
  const ends = { departure: { iataCode: from, at: departure }, arrival: { iataCode: to, at: arrival } }
  // The link's airport chain names the connecting airports; used only when it fits this leg exactly.
  const stopovers = stops > 0 && airports && airports.length === stops + 2 && airports[0] === from && airports[airports.length - 1] === to ? airports.slice(1, -1) : undefined
  return { duration: isoDuration(travel * 60), stops, ...ends, airline: airline ? airlineName(airline) : 'Unbekannt', airlineCode: airline, segments: [{ ...ends, airlineCode: airline }], ...(stopovers ? { stopovers } : {}) }
}

/**
 * Aviasales cached prices as offers for the shared result list (one adult, the Data API's price
 * basis). Only real values from the response: price, airline, airports, times, stops, link.
 * Marked `cached`, because they were seen by other travellers and are not a live quote.
 */
export function cachedFlightOffers(payload: unknown, query: AviasalesQuery, marker: string, requestedCurrency = 'CHF'): FlightOffer[] {
  const body = record(payload)
  if (body.success !== true || !Array.isArray(body.data)) throw new Error('Unexpected Travelpayouts response')
  const currency = typeof body.currency === 'string' && /^[a-z]{3}$/i.test(body.currency) ? body.currency.toUpperCase() : requestedCurrency
  const offers: FlightOffer[] = []
  const ids = new Set<string>()
  for (const raw of body.data) {
    const item = record(raw)
    const price = item.price, transfers = count(item.transfers)
    if (typeof price !== 'number' || !Number.isFinite(price) || price <= 0 || transfers === null) continue
    if (item.origin !== query.origin && item.origin_airport !== query.origin) continue
    if (item.destination !== query.destination && item.destination_airport !== query.destination) continue
    if (day(item.departure_at) !== query.date) continue
    if (query.returnDate ? day(item.return_at) !== query.returnDate : item.return_at !== undefined && item.return_at !== null && item.return_at !== '') continue
    const from = airportCode(item.origin_airport) ?? airportCode(item.origin), to = airportCode(item.destination_airport) ?? airportCode(item.destination)
    // A round trip from a city code may return from another airport of that city: the
    // response does not say which one, so such offers are left out rather than guessed.
    if (!from || !to || (query.returnDate && (from !== query.origin || to !== query.destination))) continue
    const airline = typeof item.airline === 'string' && /^[A-Z0-9]{2}$/.test(item.airline) ? item.airline : ''
    const chain = linkAirports(item.link)
    const outbound = cachedLeg(from, to, item.departure_at, item.duration_to ?? (query.returnDate ? undefined : item.duration), transfers, airline, chain?.[0])
    const returnTransfers = count(item.return_transfers)
    const inbound = query.returnDate ? (returnTransfers === null ? null : cachedLeg(to, from, item.return_at, item.duration_back, returnTransfers, airline, chain?.[1])) : null
    if (!outbound || (query.returnDate && !inbound)) continue
    if (changesAirport(item.link, transfers, item.return_transfers)) continue
    const link = cachedAviasalesLink(item.link, marker)
    if (!link) continue
    const flightNumber = typeof item.flight_number === 'string' || typeof item.flight_number === 'number' ? String(item.flight_number) : ''
    const id = `aviasales:${[from, to, outbound.departure.at, inbound?.departure.at ?? '', airline, flightNumber, price].join('|')}`
    if (ids.has(id)) continue
    ids.add(id)
    offers.push({
      id, price, currency, duration: outbound.duration, stops: outbound.stops, departure: outbound.departure, arrival: outbound.arrival,
      airline: outbound.airline, airlineCode: airline, bookingLink: link, outboundLeg: outbound, ...(inbound ? { returnLeg: inbound } : {}),
      provider: 'aviasales', cached: true,
    })
  }
  return offers.sort((a, b) => a.price - b.price)
}

/** Cached Aviasales offers for the shared flight search; [] when Travelpayouts has no token. */
export async function searchCachedOffers(query: AviasalesQuery, config: TravelpayoutsConfig, fetchImpl: FetchLike = fetch): Promise<FlightOffer[]> {
  if (!config.token) return []
  return cachedFlightOffers(await fetchPricesPayload(pricesForDatesUrl(query, 'chf', 30), config.token, fetchImpl), query, config.marker)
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
