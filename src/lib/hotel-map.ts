import type { HotelOffer } from './hotel-offers'

/** Hotels that can be placed on the map: only those with a position from the provider. */
export function mappableHotels(hotels: HotelOffer[]): HotelOffer[] {
  return hotels.filter(hotel => hotel.location !== undefined)
}

/** Short price for a map pin («CHF 1’240»), or null when the provider sent no price. */
export function pinLabel(hotel: Pick<HotelOffer, 'price' | 'currency'>, format = 'de-CH'): string | null {
  if (hotel.price === null) return null
  return `${hotel.currency} ${Math.round(hotel.price).toLocaleString(format)}`
}
