import axios from 'axios'
import { providerFailure } from './provider-errors'
import { normalizeFlightOffers, isFlightOffer, mergeFlightOffers, type FlightOffer } from './flight-offers'
import { cacheKey, readCache, writeCache } from './provider-cache'
import { validateTravelDates, validAdults } from './trip-search'
import { duffelTestToken } from './sandbox-providers'
import { bookingFlightLink, placeId } from './booking-deeplinks'
import { searchDuffel } from './duffel'

type Query = Record<string, unknown>
type SearchResult = { status: number; body: FlightOffer[] | { error: string }; cached?: boolean }
function isOfferList(value: unknown): value is FlightOffer[] {
  return Array.isArray(value) && value.every(isFlightOffer)
}
// RapidAPI «Booking COM» by DataCrawler.
const API_HOST = 'booking-com15.p.rapidapi.com'

// Shared search contract. This creates no reservation.
export async function searchFlights(query: Query): Promise<SearchResult> {
  const { origin, destination, date, returnDate, adults = '1', provider } = query
  const invalid = (error: string, status = 400): SearchResult => ({ status, body: { error } })
  if (provider !== undefined && provider !== 'booking') return invalid('Nur der Provider booking wird unterstützt.')
  if (typeof origin !== 'string' || !/^[A-Z]{3}$/.test(origin) || typeof destination !== 'string' || !/^[A-Z]{3}$/.test(destination) || origin === destination || (returnDate !== undefined && typeof returnDate !== 'string') || !validAdults(adults)) return invalid('Zwei unterschiedliche IATA-Flughafencodes und 1–9 Erwachsene sind erforderlich.')
  const dateError = validateTravelDates(date, returnDate)
  if (dateError) return invalid(dateError)
  const duffel = duffelTestToken()
  const hasRapid = Boolean(process.env.RAPIDAPI_KEY)
  if (!duffel && !hasRapid) return invalid('Die Flugsuche ist noch nicht konfiguriert.', 503)
  const context = { origin, destination, date: String(date), ...(typeof returnDate === 'string' && returnDate ? { returnDate } : {}), adults: Number(adults) }
  // Every configured source is searched in parallel and the results are compared. A source
  // that fails does not hide the offers of the others; only if all fail is the search an error.
  const results = await Promise.all([
    ...(hasRapid ? [searchBooking(context)] : []),
    ...(duffel ? [searchDuffelSource(duffel, context)] : []),
  ])
  const lists = results.flatMap(result => Array.isArray(result.body) ? [result.body] : [])
  if (!lists.length) return results[0]
  return { status: 200, body: mergeFlightOffers(lists), ...(results.length === 1 && results[0].cached ? { cached: true } : {}) }
}

interface Context { origin: string; destination: string; date: string; returnDate?: string; adults: number }

async function searchDuffelSource(token: string, context: Context): Promise<SearchResult> {
  try {
    const offers = await searchDuffel(token, context)
    return { status: 200, body: offers.map(offer => ({ ...offer, provider: 'duffel' as const })) }
  } catch (error) {
    const failure = providerFailure(error, 'Flug')
    console.warn(`[duffel] ${failure.code} (${failure.upstream})`)
    return { status: failure.status, body: { error: failure.message } }
  }
}

async function searchBooking(context: Context): Promise<SearchResult> {
  const { origin, destination, date, returnDate, adults } = context
  const key = cacheKey('flights', { origin, destination, date, returnDate, adults: String(adults) })
  const cached = readCache(key, isOfferList)
  if (cached) return { status: 200, body: cached, cached: true }
  try {
    const response = await axios.get(`https://${API_HOST}/api/v1/flights/searchFlights`, {
      timeout: 15000,
      headers: { 'X-RapidAPI-Key': process.env.RAPIDAPI_KEY, 'X-RapidAPI-Host': API_HOST },
      params: { fromId: placeId(origin), toId: placeId(destination), departDate: date, ...(returnDate ? { returnDate } : {}), adults: String(adults), cabinClass: 'ECONOMY', currency_code: 'CHF' }
    })
    const offers = normalizeFlightOffers(response.data, Boolean(returnDate)).map(offer => ({ ...offer, provider: 'booking' as const, bookingLink: bookingFlightLink(offer.id, context) }))
    if (offers.length) writeCache(key, offers)
    return { status: 200, body: offers }
  } catch (error) {
    const failure = providerFailure(error, 'Flug')
    console.warn(`[flight-provider] ${failure.code} (${failure.upstream})`)
    return { status: failure.status, body: { error: failure.message } }
  }
}
