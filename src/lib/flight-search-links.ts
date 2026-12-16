import { aviasalesSearchLink } from './affiliate'

// Plain search links for when no live flight source answers (e.g. the free SerpApi allowance is
// paused and Booking.com has no quota). No price is shown: the traveller sees the real prices
// on the provider's own page. Aviasales goes through /api/go (partner link), Google Flights
// earns nothing but is the most complete comparison.
export interface FlightLinkQuery { origin: string; destination: string; date: string; returnDate?: string; adults: number }

export function googleFlightsSearchLink(query: FlightLinkQuery, language: string): string | undefined {
  const { origin, destination, date, returnDate } = query
  if (!/^[A-Z]{3}$/.test(origin) || !/^[A-Z]{3}$/.test(destination) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return undefined
  if (returnDate && !/^\d{4}-\d{2}-\d{2}$/.test(returnDate)) return undefined
  const q = `Flights from ${origin} to ${destination} on ${date}${returnDate ? ` through ${returnDate}` : ' one way'}`
  const params = new URLSearchParams({ q, curr: 'CHF', hl: /^[a-z]{2}$/.test(language) ? language : 'de', gl: 'ch' })
  return `https://www.google.com/travel/flights?${params}`
}

export function flightSearchLinks(query: FlightLinkQuery, language: string): { google?: string; aviasales?: string } {
  const google = googleFlightsSearchLink(query, language)
  const aviasales = aviasalesSearchLink(query)
  return { ...(google ? { google } : {}), ...(aviasales ? { aviasales } : {}) }
}
