import { record } from './flight-offers'
import { readGoogleFlights, googleFlightsUrl, SERPAPI_TIMEOUT_MS, type GoogleFlightsQuery } from './serpapi'

// «Live-Preis prüfen»: the cheapest bookable price Google Flights shows right now for one route
// and day (one adult), via SerpApi. One search per check, also for a round trip: Google's
// outbound list already carries the cheapest round-trip price for each outbound flight.
// Cached Aviasales prices only choose which days and destinations are offered; the number a
// traveller sees comes from here.

export type LivePrice =
  | { status: 'live'; price: number; currency: string; roundTrip: boolean; airline: string; stops: number; checkedAt: string; link?: string }
  | { status: 'none'; checkedAt: string }

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>

/** Cheapest option of one Google Flights answer, departing on the asked day. */
export function cheapestLivePrice(payload: unknown, query: GoogleFlightsQuery, checkedAt: string): LivePrice {
  const page = readGoogleFlights(payload)
  const options = page.options.filter(option => option.leg.departure.at.slice(0, 10) === query.date).sort((a, b) => a.price - b.price)
  const best = options[0]
  if (!best) return { status: 'none', checkedAt }
  return {
    status: 'live', price: best.price, currency: 'CHF', roundTrip: Boolean(query.returnDate), airline: best.leg.airline, stops: best.leg.stops, checkedAt,
    ...(page.link ? { link: page.link } : {}),
  }
}

/** One SerpApi search (counts against the monthly allowance). */
export async function fetchLivePrice(key: string, query: GoogleFlightsQuery, fetchImpl: FetchLike = fetch, now = new Date(), onExtraSearch?: () => void): Promise<LivePrice> {
  const ask = async (sortByPrice: boolean): Promise<unknown> => {
    const response = await fetchImpl(googleFlightsUrl(query, key, undefined, sortByPrice), { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(SERPAPI_TIMEOUT_MS) })
    // The key is part of the URL (SerpApi's format): only the status leaves this function.
    if (!response.ok) throw Object.assign(new Error('SerpApi request failed'), { response: { status: response.status } })
    return response.json()
  }
  let payload = await ask(true)
  // Same second try as the main search: Google sometimes answers «no results» to the
  // price-sorted search for a route that has flights (live 16.12.2026: ZRH-LIS 19.–21.2.2027).
  if (!readGoogleFlights(payload).options.length) { onExtraSearch?.(); payload = await ask(false) }
  return cheapestLivePrice(payload, query, now.toISOString())
}

export function isLivePrice(value: unknown): value is LivePrice {
  const item = record(value)
  if (typeof item.checkedAt !== 'string' || !Number.isFinite(Date.parse(item.checkedAt))) return false
  if (item.status === 'none') return true
  if (item.status !== 'live') return false
  if (typeof item.price !== 'number' || !Number.isFinite(item.price) || item.price <= 0 || typeof item.currency !== 'string' || !/^[A-Z]{3}$/.test(item.currency)) return false
  if (typeof item.roundTrip !== 'boolean' || typeof item.airline !== 'string' || typeof item.stops !== 'number' || !Number.isInteger(item.stops) || item.stops < 0) return false
  if (item.link === undefined) return true
  if (typeof item.link !== 'string') return false
  try { const url = new URL(item.link); return url.protocol === 'https:' && url.hostname === 'www.google.com' && url.pathname.startsWith('/travel/flights') } catch { return false }
}

/** Answer of /api/live-price. `fallback` is a plain search link without a price. */
export type LivePriceAnswer = (LivePrice | { status: 'unavailable' }) & { fallback?: string }
export function isLivePriceAnswer(value: unknown): value is LivePriceAnswer {
  const item = record(value)
  if (item.fallback !== undefined) {
    if (typeof item.fallback !== 'string') return false
    try { if (new URL(item.fallback).origin !== 'https://www.aviasales.com') return false } catch { return false }
  }
  return item.status === 'unavailable' || isLivePrice(value)
}
