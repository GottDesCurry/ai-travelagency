import type { HotelOffer } from './hotel-offers'

// Client-side filters on the hotels a search already returned. No provider calls.
export interface HotelFilters { minStars: number; minScore: number; maxPrice: number | null }
export const NO_HOTEL_FILTERS: HotelFilters = { minStars: 0, minScore: 0, maxPrice: null }
export const STAR_OPTIONS = [3, 4, 5]
export const SCORE_OPTIONS: { value: number; label: string }[] = [
  { value: 7, label: 'Gut 7+' },
  { value: 8, label: 'Sehr gut 8+' },
  { value: 9, label: 'Hervorragend 9+' },
]

/** Lowest and highest known price, rounded outward to steps of 10, for the price slider. */
export function priceBounds(hotels: HotelOffer[]): { min: number; max: number } | null {
  const prices = hotels.map(hotel => hotel.price).filter((price): price is number => price !== null)
  if (prices.length < 2) return null
  const min = Math.floor(Math.min(...prices) / 10) * 10, max = Math.ceil(Math.max(...prices) / 10) * 10
  return max > min ? { min, max } : null
}
/** Hotels without the asked-for information (stars, score, price) are hidden while that filter is on. */
export function filterHotels(hotels: HotelOffer[], filters: HotelFilters): HotelOffer[] {
  return hotels.filter(hotel =>
    (!filters.minStars || (hotel.stars ?? 0) >= filters.minStars)
    && (!filters.minScore || (hotel.reviewScore ?? 0) >= filters.minScore)
    && (filters.maxPrice === null || (hotel.price !== null && hotel.price <= filters.maxPrice)))
}
export function countWith(hotels: HotelOffer[], filters: HotelFilters, change: Partial<HotelFilters>): number {
  return filterHotels(hotels, { ...filters, ...change }).length
}
