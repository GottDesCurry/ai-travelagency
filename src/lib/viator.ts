import { record } from './flight-offers'

// Viator Partner API v2, affiliate «Basic access» (free, links to viator.com, commission per
// booking). Search only; Viator's productUrl already carries our partner tracking.
// Field names follow Viator's partner documentation; not yet checked against the live API.
const API = 'https://api.viator.com/partner'
const MAX_TOURS = 6
type FetchLike = (input: string, init?: RequestInit) => Promise<Response>

export interface Tour {
  code: string
  title: string
  price: number
  currency: string
  link: string
  rating?: number
  reviews?: number
  image?: string
  durationMinutes?: number
  durationToMinutes?: number
  freeCancellation: boolean
}

export const VIATOR_LANGUAGE: Record<string, string> = { de: 'de-DE', en: 'en-GB', fr: 'fr-FR', it: 'it-IT', es: 'es-ES', nl: 'nl-NL' }
export function viatorHeaders(key: string, locale: string) {
  return { 'exp-api-key': key, Accept: 'application/json;version=2.0', 'Accept-Language': VIATOR_LANGUAGE[locale] ?? 'en-GB', 'Content-Type': 'application/json' }
}

const plain = (value: string) => value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

/** Viator destination id for a city: first by airport code, then by exact city name. */
export function findDestinationId(payload: unknown, city: string, iata?: string): number | null {
  const list = record(payload).destinations
  if (!Array.isArray(list)) throw new Error('Unexpected Viator destinations response')
  const wanted = plain(city)
  let byName: number | null = null
  for (const raw of list) {
    const item = record(raw)
    const id = item.destinationId
    if (typeof id !== 'number' || !Number.isInteger(id) || id <= 0) continue
    const isCity = item.type === 'CITY'
    if (iata && isCity && Array.isArray(item.iataCodes) && item.iataCodes.includes(iata)) return id
    if (byName === null && wanted && isCity && typeof item.name === 'string' && plain(item.name) === wanted) byName = id
  }
  return byName
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
export function productSearchBody(destinationId: number, startDate?: string, endDate?: string, currency = 'CHF') {
  return {
    filtering: { destination: String(destinationId), ...(startDate && ISO_DATE.test(startDate) ? { startDate } : {}), ...(endDate && ISO_DATE.test(endDate) ? { endDate } : {}) },
    sorting: { sort: 'TRAVELER_RATING', order: 'DESCENDING' },
    pagination: { start: 1, count: MAX_TOURS },
    currency,
  }
}

function viatorLink(value: unknown): string | null {
  if (typeof value !== 'string') return null
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && (url.hostname === 'viator.com' || url.hostname.endsWith('.viator.com')) && !url.username && !url.password ? url.href : null
  } catch { return null }
}
function httpsUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  try { const url = new URL(value); return url.protocol === 'https:' ? url.href : undefined } catch { return undefined }
}
/** Cover image in a card-sized variant (closest to 480 px wide). */
function coverImage(images: unknown): string | undefined {
  if (!Array.isArray(images) || !images.length) return undefined
  const cover = images.map(record).find(image => image.isCover === true) ?? record(images[0])
  if (!Array.isArray(cover.variants)) return undefined
  const variants = cover.variants.map(record).filter(v => typeof v.width === 'number' && httpsUrl(v.url))
  variants.sort((a, b) => Math.abs(Number(a.width) - 480) - Math.abs(Number(b.width) - 480))
  return variants.length ? httpsUrl(variants[0].url) : undefined
}
const minutes = (value: unknown) => typeof value === 'number' && Number.isInteger(value) && value > 0 && value < 60 * 24 * 30 ? value : undefined

export function normalizeTours(payload: unknown): Tour[] {
  const products = record(payload).products
  if (!Array.isArray(products)) throw new Error('Unexpected Viator products response')
  const tours: Tour[] = []
  for (const raw of products) {
    const item = record(raw), pricing = record(item.pricing), reviews = record(item.reviews), duration = record(item.duration)
    const price = record(pricing.summary).fromPrice, link = viatorLink(item.productUrl)
    if (typeof item.productCode !== 'string' || !item.productCode || typeof item.title !== 'string' || !item.title.trim() || !link) continue
    if (typeof price !== 'number' || !Number.isFinite(price) || price <= 0 || typeof pricing.currency !== 'string' || !/^[A-Z]{3}$/.test(pricing.currency)) continue
    const rating = reviews.combinedAverageRating, total = reviews.totalReviews
    const fixed = minutes(duration.fixedDurationInMinutes), from = minutes(duration.variableDurationFromMinutes), to = minutes(duration.variableDurationToMinutes)
    const image = coverImage(item.images)
    tours.push({
      code: item.productCode, title: item.title.trim(), price, currency: pricing.currency, link,
      ...(typeof rating === 'number' && rating >= 0 && rating <= 5 && typeof total === 'number' && Number.isInteger(total) && total > 0 ? { rating, reviews: total } : {}),
      ...(image ? { image } : {}),
      ...(fixed ? { durationMinutes: fixed } : from ? { durationMinutes: from, ...(to && to > from ? { durationToMinutes: to } : {}) } : {}),
      freeCancellation: Array.isArray(item.flags) && item.flags.includes('FREE_CANCELLATION'),
    })
  }
  return tours.slice(0, MAX_TOURS)
}

export function isTour(value: unknown): value is Tour {
  const item = record(value)
  return typeof item.code === 'string' && typeof item.title === 'string' && typeof item.price === 'number' && typeof item.currency === 'string' && viatorLink(item.link) !== null && typeof item.freeCancellation === 'boolean'
}

// The destination list is large and changes rarely: one copy per server instance for a day.
const DESTINATIONS_TTL_MS = 24 * 60 * 60 * 1000
let destinations: { expires: number; payload: unknown } | null = null
export function clearViatorCache(): void { destinations = null }

export async function searchTours(key: string, query: { city: string; iata?: string; startDate?: string; endDate?: string; locale: string }, fetchImpl: FetchLike = fetch, now = Date.now()): Promise<Tour[]> {
  const headers = viatorHeaders(key, query.locale)
  if (!destinations || destinations.expires <= now) {
    // Names in English for every visitor; the cached list is shared across languages.
    const response = await fetchImpl(`${API}/destinations`, { headers: viatorHeaders(key, 'en'), signal: AbortSignal.timeout(10000) })
    if (!response.ok) throw new Error(`Viator destinations HTTP ${response.status}`)
    destinations = { expires: now + DESTINATIONS_TTL_MS, payload: await response.json() }
  }
  const id = findDestinationId(destinations.payload, query.city, query.iata)
  if (id === null) return []
  const response = await fetchImpl(`${API}/products/search`, { method: 'POST', headers, body: JSON.stringify(productSearchBody(id, query.startDate, query.endDate)), signal: AbortSignal.timeout(10000) })
  if (!response.ok) throw new Error(`Viator products HTTP ${response.status}`)
  return normalizeTours(await response.json())
}
