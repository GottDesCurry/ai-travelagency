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
  /** Offer from a provider sandbox: shown, but marked and not bookable. */
  testData?: boolean
}
export function isHotelOffer(value: unknown): value is HotelOffer {
  if (!value || typeof value !== 'object') return false
  const h = value as HotelOffer
  return typeof h.id === 'string' && typeof h.name === 'string' && !!h.name && typeof h.address === 'string' && typeof h.rating === 'string' && (h.price === null || (typeof h.price === 'number' && Number.isFinite(h.price) && h.price >= 0)) && typeof h.currency === 'string' && /^[A-Z]{3}$/.test(h.currency) && (h.photo === undefined || !!httpsBookingLink(h.photo)) && (h.bookingLink === undefined || !!httpsBookingLink(h.bookingLink)) && (h.testData === undefined || typeof h.testData === 'boolean')
}
function optionalString(value: unknown): string {
  return typeof value === 'string' ? value : ''
}
function hotelId(value: unknown): string {
  return typeof value === 'string' || typeof value === 'number' ? String(value) : ''
}
function score(value: unknown): string {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? `${value.toFixed(1)}/10` : ''
}
// Adapter for Booking COM (booking-com15) /api/v1/hotels/searchHotels: { data: { hotels: [] } }.
// The provider sends no booking URL in search results, so offers carry none (no invented links).
export function normalizeHotelOffers(payload: unknown): HotelOffer[] {
  const result = record(record(payload).data).hotels
  if (!Array.isArray(result)) throw new Error('Unexpected hotel response')
  const offers = result.slice(0, 3).map((raw: unknown) => {
    const hotel = record(raw)
    const property = record(hotel.property)
    const amount = record(record(property.priceBreakdown).grossPrice)
    const value = amount.value
    const price = typeof value === 'number' && Number.isFinite(value) ? Math.round(value * 100) / 100 : null
    const photos: unknown[] = Array.isArray(property.photoUrls) ? property.photoUrls : []
    const word = optionalString(property.reviewScoreWord), points = score(property.reviewScore)
    const rating = word && points ? `${word} (${points})` : word || points
    return { id: hotelId(hotel.hotel_id ?? property.id), name: optionalString(property.name), address: optionalString(property.wishlistName), rating, price, currency: optionalString(amount.currency), photo: httpsBookingLink(photos[0]) }
  }).filter(isHotelOffer)
  if (result.length && !offers.length) throw new Error('No valid hotel offers')
  return offers
}
