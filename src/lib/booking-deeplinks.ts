// Links to Booking.com built only from provider data (offer token, hotel name) and the
// traveller's own search. They open the provider's page; price and availability are
// confirmed there. Nothing here invents an offer.
export interface FlightLinkContext { origin: string; destination: string; date: string; returnDate?: string; adults: number }
export interface HotelLinkContext { city: string; checkin: string; checkout: string; adults: number }

// Real Booking COM tokens are long (often > 1000 characters) and base64-like; they are
// percent-encoded into one path segment, so only length and printable ASCII are checked.
const TOKEN = /^[\x21-\x7e]{1,4096}$/

export function bookingFlightLink(token: string, ctx: FlightLinkContext): string | undefined {
  if (!TOKEN.test(token)) return undefined
  const params = new URLSearchParams({ type: ctx.returnDate ? 'ROUNDTRIP' : 'ONEWAY', adults: String(ctx.adults), cabinClass: 'ECONOMY', from: `${ctx.origin}.AIRPORT`, to: `${ctx.destination}.AIRPORT`, depart: ctx.date, ...(ctx.returnDate ? { return: ctx.returnDate } : {}), sort: 'BEST' })
  return `https://flights.booking.com/flights/${ctx.origin}.AIRPORT-${ctx.destination}.AIRPORT/${encodeURIComponent(token)}/?${params}`
}

export function bookingHotelLink(hotelName: string, ctx: HotelLinkContext): string | undefined {
  const name = hotelName.trim(), city = ctx.city.trim()
  if (!name) return undefined
  const params = new URLSearchParams({ ss: city && !name.toLowerCase().includes(city.toLowerCase()) ? `${name}, ${city}` : name, checkin: ctx.checkin, checkout: ctx.checkout, group_adults: String(ctx.adults), no_rooms: '1', group_children: '0', selected_currency: 'CHF', lang: 'de' })
  return `https://www.booking.com/searchresults.html?${params}`
}
