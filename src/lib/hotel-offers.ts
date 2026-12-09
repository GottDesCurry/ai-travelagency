import { httpsBookingLink, record } from './flight-offers'
export interface HotelOffer {
  id: string
  name: string
  address: string
  rating: string
  price: number | null
  currency: string
  photo?: string
  bookingLink?: string
  /** Official star class from the provider (1–5). */
  stars?: number
  /** Guest review score from the provider (0–10) and number of reviews. */
  reviewScore?: number
  reviewCount?: number
  /** Offer from a provider sandbox: shown, but marked and not bookable. */
  testData?: boolean
  /** Source that delivered this offer. */
  provider?: HotelProvider
  /** The same hotel at other sources (only real provider prices). */
  alsoAt?: HotelPriceElsewhere[]
}
export type HotelProvider = 'booking' | 'google'
export interface HotelPriceElsewhere { provider: HotelProvider; price: number; currency: string }
export const HOTEL_PROVIDER_LABELS: Record<HotelProvider, string> = { booking: 'Booking.com', google: 'Google Hotels' }
const isHotelProvider = (value: unknown): value is HotelProvider => value === 'booking' || value === 'google'
function isHotelPriceElsewhere(value: unknown): value is HotelPriceElsewhere {
  const p = record(value)
  return isHotelProvider(p.provider) && typeof p.price === 'number' && Number.isFinite(p.price) && p.price >= 0 && typeof p.currency === 'string' && /^[A-Z]{3}$/.test(p.currency)
}
export function isHotelOffer(value: unknown): value is HotelOffer {
  if (!value || typeof value !== 'object') return false
  const h = value as HotelOffer
  return typeof h.id === 'string' && typeof h.name === 'string' && !!h.name && typeof h.address === 'string' && typeof h.rating === 'string' && (h.price === null || (typeof h.price === 'number' && Number.isFinite(h.price) && h.price >= 0)) && typeof h.currency === 'string' && /^[A-Z]{3}$/.test(h.currency) && (h.photo === undefined || !!httpsBookingLink(h.photo)) && (h.bookingLink === undefined || !!httpsBookingLink(h.bookingLink)) && (h.testData === undefined || typeof h.testData === 'boolean') && (h.stars === undefined || (Number.isInteger(h.stars) && h.stars >= 1 && h.stars <= 5)) && (h.reviewScore === undefined || (typeof h.reviewScore === 'number' && h.reviewScore > 0 && h.reviewScore <= 10)) && (h.reviewCount === undefined || (Number.isInteger(h.reviewCount) && h.reviewCount >= 0)) && (h.provider === undefined || isHotelProvider(h.provider)) && (h.alsoAt === undefined || (Array.isArray(h.alsoAt) && h.alsoAt.every(isHotelPriceElsewhere)))
}
function optionalString(value: unknown): string {
  return typeof value === 'string' ? value : ''
}
function hotelId(value: unknown): string {
  return typeof value === 'string' || typeof value === 'number' ? String(value) : ''
}
export const MAX_HOTELS = 20
function stars(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5 ? value : undefined
}
function reviewScore(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 && value <= 10 ? value : undefined
}
function count(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : undefined
}
// Booking.com search thumbnails are 60 px squares; the same CDN serves the image at 500 px.
export function largerPhoto(url: string | undefined): string | undefined {
  if (!url) return undefined
  try {
    const parsed = new URL(url)
    if (!/(^|\.)bstatic\.com$/.test(parsed.hostname)) return url
    parsed.pathname = parsed.pathname.replace(/\/square\d+\//, '/max500/')
    return parsed.href
  } catch { return url }
}
function score(value: unknown): string {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? `${value.toFixed(1)}/10` : ''
}
// Adapter for Booking COM (booking-com15) /api/v1/hotels/searchHotels: { data: { hotels: [] } }.
// The provider sends no booking URL in search results, so offers carry none (no invented links).
function optional<T extends Record<string, number | undefined>>(values: T): Partial<Record<keyof T, number>> {
  return Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined)) as Partial<Record<keyof T, number>>
}
export function normalizeHotelOffers(payload: unknown): HotelOffer[] {
  const result = record(record(payload).data).hotels
  if (!Array.isArray(result)) throw new Error('Unexpected hotel response')
  const offers = result.slice(0, MAX_HOTELS).map((raw: unknown) => {
    const hotel = record(raw)
    const property = record(hotel.property)
    const amount = record(record(property.priceBreakdown).grossPrice)
    const value = amount.value
    const price = typeof value === 'number' && Number.isFinite(value) ? Math.round(value * 100) / 100 : null
    const photos: unknown[] = Array.isArray(property.photoUrls) ? property.photoUrls : []
    const word = optionalString(property.reviewScoreWord), points = score(property.reviewScore)
    const rating = word && points ? `${word} (${points})` : word || points
    return { id: hotelId(hotel.hotel_id ?? property.id), name: optionalString(property.name), address: optionalString(property.wishlistName), rating, price, currency: optionalString(amount.currency), photo: largerPhoto(httpsBookingLink(photos[0])), ...optional({ stars: stars(property.accuratePropertyClass) ?? stars(property.propertyClass), reviewScore: reviewScore(property.reviewScore), reviewCount: count(property.reviewCount) }) }
  }).filter(isHotelOffer)
  if (result.length && !offers.length) throw new Error('No valid hotel offers')
  return offers
}

/** «Hotel Adlon Kempinski Berlin» and «Adlon Kempinski» → same key (accents, case, «hotel» ignored). */
export function hotelNameKey(name: string): string {
  return name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').split(' ').filter(word => word && word !== 'hotel' && word !== 'the').join(' ')
}
/**
 * Merges hotel lists of several sources. The same hotel (same name key, same currency) appears
 * once with the lower total price; the other source's price is kept in `alsoAt`.
 */
export function mergeHotelOffers(lists: HotelOffer[][]): HotelOffer[] {
  const byKey = new Map<string, HotelOffer>()
  const result: HotelOffer[] = []
  for (const list of lists) for (const hotel of list) {
    const key = `${hotelNameKey(hotel.name)}#${hotel.currency}`
    const existing = byKey.get(key)
    if (existing && existing.provider && hotel.provider && existing.provider !== hotel.provider && existing.price !== null && hotel.price !== null) {
      const [winner, loser] = hotel.price < existing.price ? [hotel, existing] : [existing, hotel]
      const merged: HotelOffer = { ...winner, alsoAt: [...(winner.alsoAt ?? []), { provider: loser.provider!, price: loser.price!, currency: loser.currency }, ...(loser.alsoAt ?? [])] }
      result[result.indexOf(existing)] = merged
      byKey.set(key, merged)
      continue
    }
    if (!existing && hotelNameKey(hotel.name)) byKey.set(key, hotel)
    result.push(hotel)
  }
  return result
}
