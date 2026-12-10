import type { FlightOffer } from './flight-offers'

// Client-side sorting and filtering of the offers a search already returned. No provider calls.
export type FlightSort = 'best' | 'price' | 'fastest'
export type DayTime = 'morning' | 'afternoon' | 'evening' | 'night'
/** Checked bag: any fare, only fares with a bag in the hold, or only fares without (usually cheaper). */
export type CheckedBagFilter = 'any' | 'included' | 'none'
export interface FlightFilters { directOnly: boolean; airlines: string[]; departureTimes: DayTime[]; cabinBag: boolean; checkedBag: CheckedBagFilter }
export const NO_FLIGHT_FILTERS: FlightFilters = { directOnly: false, airlines: [], departureTimes: [], cabinBag: false, checkedBag: 'any' }
export function hasActiveFlightFilters(filters: FlightFilters): boolean {
  return filters.directOnly || filters.airlines.length > 0 || filters.departureTimes.length > 0 || filters.cabinBag || filters.checkedBag !== 'any'
}
/**
 * Baggage filters only keep offers whose source states the baggage. Offers without that
 * information are left out (and counted, so the page can say so) rather than guessed.
 */
function baggageMatches(flight: FlightOffer, filters: FlightFilters): boolean | 'unknown' {
  const { cabin, checked } = flight.baggage ?? {}
  if (filters.cabinBag) {
    if (!cabin) return 'unknown'
    if (!cabin.included) return false
  }
  if (filters.checkedBag !== 'any') {
    if (!checked) return 'unknown'
    if (checked.included !== (filters.checkedBag === 'included')) return false
  }
  return true
}
/** Offers hidden only because their source says nothing about the filtered baggage. */
export function unknownBaggageCount(flights: FlightOffer[], filters: FlightFilters): number {
  return flights.filter(flight => filterFlights([flight], { ...filters, cabinBag: false, checkedBag: 'any' }).length === 1 && baggageMatches(flight, filters) === 'unknown').length
}
export const DAY_TIMES: { value: DayTime; label: string; hours: string }[] = [
  { value: 'morning', label: 'Morgen', hours: '05–11 Uhr' },
  { value: 'afternoon', label: 'Nachmittag', hours: '12–17 Uhr' },
  { value: 'evening', label: 'Abend', hours: '18–21 Uhr' },
  { value: 'night', label: 'Nacht', hours: '22–04 Uhr' },
]

export function durationMinutes(iso: string): number | null {
  const match = /^PT(?:(\d+)H)?(?:(\d+)M)?$/.exec(iso)
  if (!match || (!match[1] && !match[2])) return null
  return Number(match[1] ?? 0) * 60 + Number(match[2] ?? 0)
}
/** Flight time of both directions; null when a duration is unreadable. */
export function travelMinutes(flight: FlightOffer): number | null {
  const outbound = durationMinutes(flight.outboundLeg?.duration ?? flight.duration)
  if (outbound === null) return null
  if (!flight.returnLeg) return outbound
  const back = durationMinutes(flight.returnLeg.duration)
  return back === null ? null : outbound + back
}
export function totalStops(flight: FlightOffer): number {
  return (flight.outboundLeg?.stops ?? flight.stops) + (flight.returnLeg?.stops ?? 0)
}
// Provider times are local airport times (2099-01-01T10:00:00), so read the hour as written.
export function departureHour(flight: FlightOffer): number | null {
  const match = /T(\d{2}):/.exec(flight.departure.at)
  const hour = match ? Number(match[1]) : NaN
  return hour >= 0 && hour <= 23 ? hour : null
}
export function dayTime(hour: number): DayTime {
  if (hour >= 5 && hour <= 11) return 'morning'
  if (hour >= 12 && hour <= 17) return 'afternoon'
  if (hour >= 18 && hour <= 21) return 'evening'
  return 'night'
}
function airlinesOf(flight: FlightOffer): string[] {
  return Array.from(new Set([flight.outboundLeg?.airline ?? flight.airline, flight.returnLeg?.airline].filter((name): name is string => !!name)))
}
export interface AirlineOption { name: string; count: number; minPrice: number }
export function airlineOptions(flights: FlightOffer[]): AirlineOption[] {
  const options = new Map<string, AirlineOption>()
  for (const flight of flights) for (const name of airlinesOf(flight)) {
    const current = options.get(name)
    options.set(name, current ? { name, count: current.count + 1, minPrice: Math.min(current.minPrice, flight.price) } : { name, count: 1, minPrice: flight.price })
  }
  return Array.from(options.values()).sort((a, b) => a.minPrice - b.minPrice || a.name.localeCompare(b.name, 'de-CH'))
}
export function filterFlights(flights: FlightOffer[], filters: FlightFilters): FlightOffer[] {
  return flights.filter(flight => {
    if (filters.directOnly && totalStops(flight) > 0) return false
    if (baggageMatches(flight, filters) !== true) return false
    if (filters.airlines.length && !airlinesOf(flight).some(name => filters.airlines.includes(name))) return false
    if (filters.departureTimes.length) {
      const hour = departureHour(flight)
      if (hour === null || !filters.departureTimes.includes(dayTime(hour))) return false
    }
    return true
  })
}
// «Best» weighs price and travel time equally against the cheapest and fastest offer, plus a penalty per stop.
function bestScores(flights: FlightOffer[]): Map<FlightOffer, number> {
  const prices = flights.map(flight => flight.price), minutes = flights.map(travelMinutes).filter((value): value is number => value !== null)
  const minPrice = Math.max(Math.min(...prices), 1), minMinutes = Math.max(Math.min(...minutes), 1)
  return new Map(flights.map(flight => {
    const time = travelMinutes(flight)
    return [flight, flight.price / minPrice + (time === null ? 2 : time / minMinutes) + 0.25 * totalStops(flight)]
  }))
}
export function sortFlights(flights: FlightOffer[], sort: FlightSort): FlightOffer[] {
  const list = [...flights]
  if (sort === 'price') return list.sort((a, b) => a.price - b.price || totalStops(a) - totalStops(b))
  if (sort === 'fastest') return list.sort((a, b) => (travelMinutes(a) ?? Infinity) - (travelMinutes(b) ?? Infinity) || a.price - b.price)
  const scores = bestScores(list)
  return list.sort((a, b) => (scores.get(a) ?? 0) - (scores.get(b) ?? 0) || a.price - b.price)
}
/** First offer per sort tab, for the price and time shown on the tab itself. */
export function sortLeaders(flights: FlightOffer[]): Record<FlightSort, FlightOffer | undefined> {
  return { best: sortFlights(flights, 'best')[0], price: sortFlights(flights, 'price')[0], fastest: sortFlights(flights, 'fastest')[0] }
}
