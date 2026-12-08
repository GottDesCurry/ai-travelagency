import { isFavorite, type Favorite } from './favorites'
import { isItinerary, type Itinerary } from './itinerary'
import { httpsBookingLink } from './flight-offers'
import type { ActivityOffer } from './activities'

// «Meine Reise»: one flight, one hotel, chosen activities and the AI day plan for a single trip, kept only in this
// browser. Offers are snapshots of what the cards showed; booking stays with each provider.
export const MY_TRIP_KEY = 'book-repeat:my-trip:v1'

export interface MyTrip {
  destination: string
  date: string
  returnDate: string
  people: number
  flight?: Favorite
  hotel?: Favorite
  plan?: Itinerary
  activities?: TripActivity[]
  updatedAt: string
}
/** Snapshot of an activity card: provider name, "from" price per person and link. */
export interface TripActivity {
  key: string
  title: string
  price: number | null
  currency: string
  link?: string
  savedAt: string
}
export const MAX_TRIP_ACTIVITIES = 10

export function tripActivityFromOffer(offer: ActivityOffer, now = new Date()): TripActivity {
  return { key: `activity:${offer.id}`, title: offer.name, price: offer.price, currency: offer.currency, ...(offer.bookingLink ? { link: offer.bookingLink } : {}), savedAt: now.toISOString() }
}
export function isTripActivity(value: unknown): value is TripActivity {
  if (!value || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  return typeof v.key === 'string' && /^activity:.{1,200}$/.test(v.key) && typeof v.title === 'string' && v.title.length > 0 && v.title.length <= 200
    && (v.price === null || (typeof v.price === 'number' && Number.isFinite(v.price) && v.price >= 0))
    && typeof v.currency === 'string' && (v.currency === '' || /^[A-Z]{3}$/.test(v.currency))
    && (v.link === undefined || httpsBookingLink(v.link) !== undefined)
    && typeof v.savedAt === 'string' && Number.isFinite(Date.parse(v.savedAt))
}

const DATE = /^\d{4}-\d{2}-\d{2}$/

export function isMyTrip(value: unknown): value is MyTrip {
  if (!value || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  return typeof v.destination === 'string' && v.destination.length <= 100
    && typeof v.date === 'string' && (v.date === '' || DATE.test(v.date))
    && typeof v.returnDate === 'string' && (v.returnDate === '' || DATE.test(v.returnDate))
    && typeof v.people === 'number' && Number.isInteger(v.people) && v.people >= 1 && v.people <= 9
    && (v.flight === undefined || (isFavorite(v.flight) && v.flight.kind === 'flight'))
    && (v.hotel === undefined || (isFavorite(v.hotel) && v.hotel.kind === 'hotel'))
    && (v.plan === undefined || (!!v.plan && typeof v.plan === 'object' && Array.isArray((v.plan as Itinerary).days) && isItinerary(v.plan, (v.plan as Itinerary).days.length)))
    && (v.activities === undefined || (Array.isArray(v.activities) && v.activities.length <= MAX_TRIP_ACTIVITIES && v.activities.every(isTripActivity)))
    && typeof v.updatedAt === 'string' && Number.isFinite(Date.parse(v.updatedAt))
}

function minimal(trip: MyTrip): MyTrip {
  return {
    destination: trip.destination, date: trip.date, returnDate: trip.returnDate, people: trip.people,
    ...(trip.flight ? { flight: trip.flight } : {}), ...(trip.hotel ? { hotel: trip.hotel } : {}), ...(trip.plan ? { plan: trip.plan } : {}),
    ...(trip.activities?.length ? { activities: trip.activities } : {}),
    updatedAt: trip.updatedAt,
  }
}

export function decodeMyTrip(raw: string | null): MyTrip | null {
  if (!raw || raw.length > 100000) return null
  try {
    const value: unknown = JSON.parse(raw)
    if (!value || typeof value !== 'object' || !('version' in value) || value.version !== 1 || !('trip' in value)) return null
    return isMyTrip(value.trip) ? minimal(value.trip) : null
  } catch { return null }
}

export function encodeMyTrip(trip: MyTrip): string {
  return JSON.stringify({ version: 1, trip: minimal(trip) })
}

export interface TripContext { destination: string; date: string; returnDate: string; people: number }

/**
 * Adds a flight, hotel or plan. When the travel data changed (other destination or dates),
 * the previous selection belonged to a different trip and is dropped.
 */
export function updateMyTrip(current: MyTrip | null, context: TripContext, change: { flight?: Favorite; hotel?: Favorite; plan?: Itinerary }, now = new Date()): MyTrip {
  const same = current && current.destination === context.destination && current.date === context.date && current.returnDate === context.returnDate && current.people === context.people
  const base: MyTrip = same && current ? current : { ...context, updatedAt: now.toISOString() }
  return minimal({ ...base, ...change, updatedAt: now.toISOString() })
}

export function removeFromMyTrip(trip: MyTrip, part: 'flight' | 'hotel' | 'plan' | 'activities', now = new Date()): MyTrip {
  const next: MyTrip = { ...trip, updatedAt: now.toISOString() }
  delete next[part]
  return minimal(next)
}

/** Sum of the saved prices, only when both exist in the same currency; no conversion. */
export function myTripTotal(trip: MyTrip): { total: number; currency: string } | null {
  const { flight, hotel } = trip
  if (!flight || !hotel || flight.price === null || hotel.price === null || flight.currency !== hotel.currency) return null
  return { total: Math.round((flight.price + hotel.price) * 100) / 100, currency: flight.currency }
}

/** Adds the activity, or removes it when it is already part of the trip. Null when the list is full. */
export function toggleTripActivity(current: MyTrip | null, context: TripContext, activity: TripActivity, now = new Date()): MyTrip | null {
  const base = updateMyTrip(current, context, {}, now)
  const list = base.activities ?? []
  if (list.some(item => item.key === activity.key)) return minimal({ ...base, activities: list.filter(item => item.key !== activity.key) })
  if (list.length >= MAX_TRIP_ACTIVITIES) return null
  return minimal({ ...base, activities: [...list, activity] })
}
export function removeTripActivity(trip: MyTrip, key: string, now = new Date()): MyTrip {
  return minimal({ ...trip, activities: (trip.activities ?? []).filter(item => item.key !== key), updatedAt: now.toISOString() })
}
/** Sum of the activities' "from" prices per person, only when every one has a price in one currency. */
export function tripActivitiesTotal(trip: MyTrip): { total: number; currency: string } | null {
  const list = trip.activities ?? []
  if (!list.length || list.some(item => item.price === null || !item.currency || item.currency !== list[0].currency)) return null
  return { total: Math.round(list.reduce((sum, item) => sum + (item.price ?? 0), 0) * 100) / 100, currency: list[0].currency }
}
