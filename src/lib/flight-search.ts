import axios from 'axios'
import { providerFailure } from './provider-errors'
import { normalizeFlightOffers, isFlightOffer, type FlightOffer } from './flight-offers'
import { cacheKey, readCache, writeCache } from './provider-cache'
import { validateTravelDates, validAdults } from './trip-search'
import { duffelTestToken } from './sandbox-providers'
import { bookingFlightLink } from './booking-deeplinks'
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
  if (duffel) {
    // Sandbox environment (e.g. Vercel Preview): Duffel test offers replace the RapidAPI search.
    try {
      return { status: 200, body: await searchDuffel(duffel, { origin, destination, date: String(date), ...(returnDate ? { returnDate: String(returnDate) } : {}), adults: Number(adults) }) }
    } catch (error) {
      const failure = providerFailure(error, 'Flug')
      console.warn(`[duffel] ${failure.code} (${failure.upstream})`)
      return invalid(failure.message, failure.status)
    }
  }
  if (!process.env.RAPIDAPI_KEY) return invalid('Die Flugsuche ist noch nicht konfiguriert.', 503)
  const key = cacheKey('flights', { origin, destination, date, returnDate, adults })
  const cached = readCache(key, isOfferList)
  if (cached) return { status: 200, body: cached, cached: true }
  try {
    const response = await axios.get(`https://${API_HOST}/api/v1/flights/searchFlights`, {
      timeout: 15000,
      headers: { 'X-RapidAPI-Key': process.env.RAPIDAPI_KEY, 'X-RapidAPI-Host': API_HOST },
      params: { fromId: `${origin}.AIRPORT`, toId: `${destination}.AIRPORT`, departDate: date, ...(returnDate ? { returnDate } : {}), adults, cabinClass: 'ECONOMY', currency_code: 'CHF' }
    })
    const context = { origin, destination, date: String(date), ...(returnDate ? { returnDate } : {}), adults: Number(adults) }
    const offers = normalizeFlightOffers(response.data, Boolean(returnDate)).map(offer => ({ ...offer, bookingLink: bookingFlightLink(offer.id, context) }))
    if (offers.length) writeCache(key, offers)
    return { status: 200, body: offers }
  } catch (error) {
    const failure = providerFailure(error, 'Flug')
    console.warn(`[flight-provider] ${failure.code} (${failure.upstream})`)
    return invalid(failure.message, failure.status)
  }
}
