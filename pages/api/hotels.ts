import type { NextApiRequest, NextApiResponse } from 'next'
import axios from 'axios'
import { providerFailure } from '../../src/lib/provider-errors'
import { allowRequest, pagesClient, RATE_LIMIT_MESSAGE } from '../../src/lib/rate-limit'
import { normalizeHotelOffers, isHotelOffer, type HotelOffer } from '../../src/lib/hotel-offers'
import { cacheKey, readCache, writeCache, PROVIDER_CACHE_HEADER } from '../../src/lib/provider-cache'
import { record } from '../../src/lib/flight-offers'
import { validAdults, validateTravelDates } from '../../src/lib/trip-search'
import { liteApiSandboxKey } from '../../src/lib/sandbox-providers'
import { searchLiteHotels } from '../../src/lib/liteapi'
import { airports, resolveCity, hotelCityName } from '../../src/lib/city-lookup'
import { countryCode } from '../../src/lib/country-codes'
import { bookingHotelLink } from '../../src/lib/booking-deeplinks'
// RapidAPI «Booking COM» by DataCrawler.
const API_HOST = 'booking-com15.p.rapidapi.com'
function destination(payload: unknown): { dest_id: string; search_type: string } | null {
  const data = record(payload).data
  if (!Array.isArray(data)) throw new Error('Unexpected location response')
  const places = data.map(record)
  const best = places.find(place => place.search_type === 'city') ?? places[0]
  if (!best) return null
  const id = best.dest_id, type = best.search_type
  return (typeof id === 'string' || typeof id === 'number') && typeof type === 'string' && type ? { dest_id: String(id), search_type: type } : null
}
function isHotelList(value: unknown): value is HotelOffer[] {
  return Array.isArray(value) && value.every(isHotelOffer)
}
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).json({ error: 'Nur GET wird unterstützt.' }) }
  const { city, checkin, checkout, adults = '1' } = req.query
  const dateError = validateTravelDates(checkin, checkout, true)
  if (typeof city !== 'string' || !city.trim() || city.length > 120 || !validAdults(adults) || dateError) return res.status(400).json({ error: dateError || 'Eine Stadt und 1–9 Erwachsene sind erforderlich.' })
  const liteKey = liteApiSandboxKey()
  if (liteKey) {
    // Sandbox environment: Nuitée/LiteAPI test rates replace the RapidAPI hotel search.
    const resolved = resolveCity(city)
    const entry = resolved.kind === 'found' ? airports.find(item => item.code === resolved.code) : undefined
    const country = entry ? countryCode(entry.country) : null
    if (!country) return res.status(400).json({ error: 'Für die Hotel-Testsuche bitte eine bekannte Stadt wählen (z. B. Berlin, Lissabon, Barcelona).' })
    if (!allowRequest('provider', pagesClient(req))) return res.status(429).json({ error: RATE_LIMIT_MESSAGE })
    try {
      const results = await searchLiteHotels(liteKey, { cityName: hotelCityName(city), countryCode: country, checkin: String(checkin), checkout: String(checkout), adults: Number(adults) })
      return res.status(200).json({ city: city.trim(), results })
    } catch (error) {
      const failure = providerFailure(error, 'Hotel')
      console.warn(`[liteapi] ${failure.code} (${failure.upstream})`)
      return res.status(failure.status).json({ error: failure.message })
    }
  }
  if (!process.env.RAPIDAPI_KEY) return res.status(503).json({ error: 'Die Hotelsuche ist noch nicht konfiguriert.' })
  const key = cacheKey('hotels', { city: city.trim().toLowerCase(), checkin, checkout, adults })
  const cached = readCache(key, isHotelList)
  if (cached) { res.setHeader('Cache-Control', PROVIDER_CACHE_HEADER); return res.status(200).json({ city: city.trim(), results: cached }) }
  if (!allowRequest('provider', pagesClient(req))) return res.status(429).json({ error: RATE_LIMIT_MESSAGE })
  const options = { timeout: 15000, headers: { 'X-RapidAPI-Key': process.env.RAPIDAPI_KEY, 'X-RapidAPI-Host': API_HOST } }
  try {
    const locationRes = await axios.get(`https://${API_HOST}/api/v1/hotels/searchDestination`, { ...options, params: { query: city.trim() } })
    const place = destination(locationRes.data)
    if (!place) return res.status(404).json({ error: 'Kein Hotel-Ort gefunden.' })
    const hotelRes = await axios.get(`https://${API_HOST}/api/v1/hotels/searchHotels`, { ...options, params: { ...place, arrival_date: checkin, departure_date: checkout, adults, room_qty: '1', page_number: '1', languagecode: 'de', currency_code: 'CHF' } })
    const context = { city: city.trim(), checkin: String(checkin), checkout: String(checkout), adults: Number(adults) }
    const results = normalizeHotelOffers(hotelRes.data).map(hotel => ({ ...hotel, bookingLink: bookingHotelLink(hotel.name, context) }))
    if (results.length) { writeCache(key, results); res.setHeader('Cache-Control', PROVIDER_CACHE_HEADER) }
    return res.status(200).json({ city: city.trim(), results })
  } catch (error) {
    const failure = providerFailure(error, 'Hotel')
    console.warn(`[hotel-provider] ${failure.code} (${failure.upstream})`)
    return res.status(failure.status).json({ error: failure.message })
  }
}
