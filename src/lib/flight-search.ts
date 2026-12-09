import axios from 'axios'
import { providerFailure } from './provider-errors'
import { normalizeFlightOffers, isFlightOffer, mergeFlightOffers, type FlightOffer } from './flight-offers'
import { cacheKey, readCache, writeCache } from './provider-cache'
import { validateTravelDates, validAdults } from './trip-search'
import { duffelTestToken } from './sandbox-providers'
import { bookingFlightLink, placeId } from './booking-deeplinks'
import { searchDuffel } from './duffel'
import { travelpayoutsConfig, type TravelpayoutsConfig } from './affiliate'
import { searchCachedOffers } from './travelpayouts'
import { searchGoogleFlights, serpApiKey, ROUND_TRIP_OUTBOUNDS } from './serpapi'
import { noteSerpApiSearches, serpApiAllowed } from './serpapi-budget'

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
  const context = { origin, destination, date: String(date), ...(typeof returnDate === 'string' && returnDate ? { returnDate } : {}), adults: Number(adults) }
  // Aviasales cached prices are per adult, so they join the list only for one traveller
  // (no multiplied estimates). For more travellers the page shows them per person separately.
  const travelpayouts = travelpayoutsConfig()
  const aviasales = travelpayouts?.token && context.adults === 1 ? travelpayouts : null
  // Google Flights (SerpApi) is asked with the number of adults; like Google Flights itself it
  // returns the price for all of them together (see docs/API_INTEGRATIONS.md).
  const serpApi = serpApiKey()
  if (!duffel && !hasRapid && !aviasales && !serpApi) return invalid('Die Flugsuche ist noch nicht konfiguriert.', 503)
  // Every configured source is searched in parallel and the results are compared in one list.
  // A source that fails does not hide the offers of the others; only if no source has an offer
  // and one failed is the search an error. Live sources come first, so a live price stays in
  // front of a cached one for the same flight.
  const live = [...(hasRapid ? [searchBooking(context)] : []), ...(serpApi ? [searchGoogleSource(serpApi, context)] : []), ...(duffel ? [searchDuffelSource(duffel, context)] : [])]
  const results = await Promise.all([...live, ...(aviasales ? [searchAviasalesSource(aviasales, context)] : [])])
  const lists = results.flatMap(result => Array.isArray(result.body) ? [result.body] : [])
  // A failed live source is reported when nothing else found an offer, so «quota exhausted»
  // is not shown as «no flights». A failed cache alone never turns into an error.
  const liveFailure = results.slice(0, live.length).find(result => !Array.isArray(result.body))
  if (!lists.length || (liveFailure && lists.every(list => !list.length))) return liveFailure ?? results[0]
  return { status: 200, body: mergeFlightOffers(lists), ...(results.length === 1 && results[0].cached ? { cached: true } : {}) }
}

async function searchGoogleSource(key: string, context: Context): Promise<SearchResult> {
  // Each Google Flights search uses the free monthly allowance: identical searches are cached.
  const cacheId = cacheKey('google-flights', { ...context, adults: String(context.adults) })
  const cached = readCache(cacheId, isOfferList)
  if (cached) return { status: 200, body: cached, cached: true }
  // Monthly allowance spread over the month: when ahead of pace, the other sources answer alone.
  if (!await serpApiAllowed(key, 'flights')) return { status: 429, body: { error: 'Der Suchanbieter hat sein Anfragelimit erreicht. Bitte später erneut versuchen.' } }
  noteSerpApiSearches(context.returnDate ? 1 + ROUND_TRIP_OUTBOUNDS : 1)
  try {
    const offers = await searchGoogleFlights(key, context)
    writeCache(cacheId, offers)
    return { status: 200, body: offers }
  } catch (error) {
    const failure = providerFailure(error, 'Flug')
    console.warn(`[google-flights] ${failure.code} (${failure.upstream})`)
    return { status: failure.status, body: { error: failure.message } }
  }
}

async function searchAviasalesSource(config: TravelpayoutsConfig, context: Context): Promise<SearchResult> {
  const key = cacheKey('aviasales-offers', { ...context, adults: String(context.adults) })
  const cached = readCache(key, isOfferList)
  if (cached) return { status: 200, body: cached, cached: true }
  try {
    const offers = await searchCachedOffers(context, config)
    writeCache(key, offers)
    return { status: 200, body: offers }
  } catch (error) {
    const failure = providerFailure(error, 'Flug')
    console.warn(`[aviasales-offers] ${failure.code} (${failure.upstream})`)
    return { status: failure.status, body: { error: failure.message } }
  }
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
