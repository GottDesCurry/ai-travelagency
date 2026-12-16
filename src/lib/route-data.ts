import { unstable_cache } from 'next/cache'
import { travelpayoutsConfig, viatorApiKey } from './affiliate'
import { safeReason } from './provider-errors'
import { monthPricesUrl, nextMonths, normalizeMonthPrices, type RoutePrice } from './seo-routes'
import { englishName, type SeoCity, type SeoLang, type SeoRoute } from './seo-catalog'
import { searchTours, type Tour } from './viator'

// Data for the route and destination pages, kept in Vercel's data cache so a page view (or Google's
// crawler) does not call the partner APIs every time. Travelpayouts and Viator are free;
// RapidAPI and SerpApi are never called from these pages.
const SIX_HOURS = 6 * 60 * 60
const ONE_DAY = 24 * 60 * 60

export interface RoutePrices { prices: RoutePrice[]; checkedAt: string }

const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Zurich' })

const loadPrices = unstable_cache(async (origin: string, destination: string): Promise<RoutePrices | null> => {
  const config = travelpayoutsConfig()
  if (!config?.token) return null
  const day = today()
  const months = await Promise.all(nextMonths(day, 3).map(async month => {
    const response = await fetch(monthPricesUrl(origin, destination, month), { headers: { 'X-Access-Token': config.token ?? '', Accept: 'application/json' }, signal: AbortSignal.timeout(8000), cache: 'no-store' })
    if (!response.ok) throw new Error(`Travelpayouts HTTP ${response.status}`)
    return normalizeMonthPrices(await response.json(), origin, destination, config.marker, day)
  }))
  return { prices: months.flat(), checkedAt: new Date().toISOString() }
}, ['route-prices-v1'], { revalidate: SIX_HOURS })

/** Cached Aviasales prices for the next three months, or null without Travelpayouts or on errors. */
export async function routePrices(route: SeoRoute): Promise<RoutePrices | null> {
  try { return await loadPrices(route.origin.code, route.destination.code) }
  catch (error) { console.warn(`[route-page] prices failed for ${route.key}: ${safeReason(error)}`); return null }
}

const loadTours = unstable_cache(async (city: string, iata: string, locale: SeoLang): Promise<Tour[]> => {
  const key = viatorApiKey()
  if (!key) return []
  return searchTours(key, { city, iata, locale })
}, ['route-tours-v1'], { revalidate: ONE_DAY })

/** Popular Viator activities at a destination, or [] without Viator or on errors. */
export async function destinationTours(place: SeoCity, lang: SeoLang): Promise<Tour[]> {
  try { return await loadTours(englishName(place), place.code, lang) }
  catch (error) { console.warn(`[route-page] tours failed for ${place.code}: ${safeReason(error)}`); return [] }
}
/** Popular Viator activities at the route's destination (same cache as the destination page). */
export const routeTours = (route: SeoRoute, lang: SeoLang): Promise<Tour[]> => destinationTours(route.destination, lang)
