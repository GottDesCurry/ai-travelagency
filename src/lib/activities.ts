import { httpsBookingLink, record } from './flight-offers'

// Activities and attractions from RapidAPI «Booking COM» (booking-com15):
// /api/v1/attraction/searchLocation → data.destinations[].id, then
// /api/v1/attraction/searchAttractions?id=… → data.products[].
export interface ActivityOffer {
  id: string
  name: string
  description: string
  /** "From" price as sent by the provider; null when the provider sends none. */
  price: number | null
  currency: string
  photo?: string
  rating?: number
  reviewCount?: number
  bookingLink?: string
}
export const MAX_ACTIVITIES = 12

export function isActivityOffer(value: unknown): value is ActivityOffer {
  const a = record(value)
  return typeof a.id === 'string' && !!a.id && typeof a.name === 'string' && !!a.name && typeof a.description === 'string'
    && (a.price === null || (typeof a.price === 'number' && Number.isFinite(a.price) && a.price >= 0))
    && typeof a.currency === 'string' && (a.currency === '' || /^[A-Z]{3}$/.test(a.currency))
    && (a.photo === undefined || httpsBookingLink(a.photo) !== undefined)
    && (a.rating === undefined || (typeof a.rating === 'number' && a.rating > 0 && a.rating <= 5))
    && (a.reviewCount === undefined || (typeof a.reviewCount === 'number' && Number.isInteger(a.reviewCount) && a.reviewCount >= 0))
    && (a.bookingLink === undefined || httpsBookingLink(a.bookingLink) !== undefined)
}

export function activityDestinationId(payload: unknown): string | null {
  const destinations = record(record(payload).data).destinations
  if (!Array.isArray(destinations)) throw new Error('Unexpected activity location response')
  const id = record(destinations[0]).id
  return typeof id === 'string' && id.length > 0 && id.length <= 200 ? id : null
}

const SLUG = /^[a-z0-9][a-z0-9-]{0,200}$/
const COUNTRY = /^[a-z]{2}$/
export function activityLink(slug: unknown, country: unknown): string | undefined {
  if (typeof slug !== 'string' || typeof country !== 'string' || !SLUG.test(slug) || !COUNTRY.test(country)) return undefined
  return `https://www.booking.com/attractions/${country}/${slug}.html`
}

function text(value: unknown, max: number): string {
  if (typeof value !== 'string') return ''
  const clean = value.replace(/\s+/g, ' ').trim()
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean
}

export function normalizeActivities(payload: unknown): ActivityOffer[] {
  const products = record(record(payload).data).products
  if (!Array.isArray(products)) throw new Error('Unexpected activity response')
  const offers: ActivityOffer[] = []
  for (const raw of products.slice(0, MAX_ACTIVITIES)) {
    const p = record(raw)
    const price = record(p.representativePrice)
    const amount = price.chargeAmount
    const stats = record(record(p.reviewsStats).combinedNumericStats)
    const rating = stats.average, total = stats.total ?? record(p.reviewsStats).allReviewsCount
    const id = typeof p.id === 'string' || typeof p.id === 'number' ? String(p.id) : ''
    const offer: ActivityOffer = {
      id, name: text(p.name, 140), description: text(p.shortDescription, 220),
      price: typeof amount === 'number' && Number.isFinite(amount) && amount >= 0 ? Math.round(amount * 100) / 100 : null,
      currency: typeof price.currency === 'string' ? price.currency : '',
      ...(httpsBookingLink(record(p.primaryPhoto).small) ? { photo: httpsBookingLink(record(p.primaryPhoto).small) } : {}),
      ...(typeof rating === 'number' && rating > 0 && rating <= 5 ? { rating: Math.round(rating * 10) / 10 } : {}),
      ...(typeof total === 'number' && Number.isInteger(total) && total >= 0 ? { reviewCount: total } : {}),
      ...(activityLink(p.slug, record(record(p.ufiDetails).url).country) ? { bookingLink: activityLink(p.slug, record(record(p.ufiDetails).url).country) } : {}),
    }
    if (isActivityOffer(offer)) offers.push(offer)
  }
  if (products.length && !offers.length) throw new Error('No valid activities')
  return offers
}
