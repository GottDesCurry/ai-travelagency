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
}
export function isHotelOffer(value: unknown): value is HotelOffer {
  if (!value || typeof value !== 'object') return false
  const h = value as HotelOffer
  return typeof h.id === 'string' && typeof h.name === 'string' && !!h.name && typeof h.address === 'string' && typeof h.rating === 'string' && (h.price === null || (typeof h.price === 'number' && Number.isFinite(h.price) && h.price >= 0)) && typeof h.currency === 'string' && /^[A-Z]{3}$/.test(h.currency) && (h.photo === undefined || !!httpsBookingLink(h.photo)) && (h.bookingLink === undefined || !!httpsBookingLink(h.bookingLink)) && (h.testData === undefined || typeof h.testData === 'boolean') && (h.stars === undefined || (Number.isInteger(h.stars) && h.stars >= 1 && h.stars <= 5)) && (h.reviewScore === undefined || (typeof h.reviewScore === 'number' && h.reviewScore > 0 && h.reviewScore <= 10)) && (h.reviewCount === undefined || (Number.isInteger(h.reviewCount) && h.reviewCount >= 0))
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
