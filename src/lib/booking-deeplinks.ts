// Links to Booking.com built only from provider data (offer token, hotel name) and the
// traveller's own search. They open the provider's page; price and availability are
// confirmed there. Nothing here invents an offer.
export interface FlightLinkContext { origin: string; destination: string; date: string; returnDate?: string; adults: number }
export interface HotelLinkContext { city: string; checkin: string; checkout: string; adults: number }

// IATA metropolitan-area codes (several airports). Booking COM addresses them as «.CITY»
// (e.g. LON.CITY = Heathrow, Gatwick, Stansted …), single airports as «.AIRPORT».
// Searching the whole city lets the provider return offers from every airport there.
export const METRO_CODES: ReadonlySet<string> = new Set(['PAR', 'NYC', 'LON', 'CHI', 'TYO', 'OSA', 'YTO', 'ROM', 'MIL', 'STO', 'WAS', 'BUE', 'SAO', 'RIO', 'MOW', 'BJS', 'SEL', 'YMQ', 'JKT'])
export function placeId(code: string): string {
  return `${code}.${METRO_CODES.has(code) ? 'CITY' : 'AIRPORT'}`
}

// Real Booking COM tokens are long (often > 1000 characters) and base64-like; they are
// percent-encoded into one path segment, so only length and printable ASCII are checked.
const TOKEN = /^[\x21-\x7e]{1,4096}$/

export function bookingFlightLink(token: string, ctx: FlightLinkContext): string | undefined {
  if (!TOKEN.test(token)) return undefined
  const params = new URLSearchParams({ type: ctx.returnDate ? 'ROUNDTRIP' : 'ONEWAY', adults: String(ctx.adults), cabinClass: 'ECONOMY', from: placeId(ctx.origin), to: placeId(ctx.destination), depart: ctx.date, ...(ctx.returnDate ? { return: ctx.returnDate } : {}), sort: 'BEST' })
  return `https://flights.booking.com/flights/${placeId(ctx.origin)}-${placeId(ctx.destination)}/${encodeURIComponent(token)}/?${params}`
}

export function bookingHotelLink(hotelName: string, ctx: HotelLinkContext): string | undefined {
  const name = hotelName.trim(), city = ctx.city.trim()
  if (!name) return undefined
  const params = new URLSearchParams({ ss: city && !name.toLowerCase().includes(city.toLowerCase()) ? `${name}, ${city}` : name, checkin: ctx.checkin, checkout: ctx.checkout, group_adults: String(ctx.adults), no_rooms: '1', group_children: '0', selected_currency: 'CHF', lang: 'de' })
  return `https://www.booking.com/searchresults.html?${params}`
}
