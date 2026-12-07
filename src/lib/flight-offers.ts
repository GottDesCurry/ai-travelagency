export interface FlightSegment {
  departure: { iataCode: string; at: string }
  arrival: { iataCode: string; at: string }
  airlineCode: string
}
export interface FlightLeg {
  duration: string
  stops: number
  departure: { iataCode: string; at: string }
  arrival: { iataCode: string; at: string }
  airline: string
  airlineCode: string
  airlineLogo?: string
  segments: FlightSegment[]
}
export interface FlightOffer {
  id: string
  price: number
  currency: string
  duration: string
  stops: number
  departure: { iataCode: string; at: string }
  arrival: { iataCode: string; at: string }
  airline: string
  airlineCode: string
  bookingLink?: string
  outboundLeg?: FlightLeg
  returnLeg?: FlightLeg
  /** Offer from a provider sandbox/test mode: shown, but marked and not bookable. */
  testData?: boolean
}

export type UnknownRecord = Record<string, unknown>
export function record(value: unknown): UnknownRecord {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as UnknownRecord : {}
}
function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
}
function airport(value: unknown) {
  const item = record(value)
  if (typeof item.iataCode !== 'string' || !/^[A-Z]{3}$/.test(item.iataCode) || typeof item.at !== 'string' || !Number.isFinite(Date.parse(item.at))) return null
  return { iataCode: item.iataCode, at: item.at }
}
export function httpsBookingLink(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password ? url.href : undefined } catch { return undefined }
}
function isFlightLeg(value: unknown): value is FlightLeg {
  const leg = record(value)
  return typeof leg.duration === 'string' && isNonNegativeInteger(leg.stops) && !!airport(leg.departure) && !!airport(leg.arrival) && typeof leg.airline === 'string' && typeof leg.airlineCode === 'string' && (leg.airlineLogo === undefined || httpsBookingLink(leg.airlineLogo) !== undefined) && Array.isArray(leg.segments) && leg.segments.length > 0 && leg.segments.every((segment: unknown) => {
    const item = record(segment)
    return !!airport(item.departure) && !!airport(item.arrival) && typeof item.airlineCode === 'string'
  })
}
function code(value: unknown): string {
  const raw = record(value).code
  return typeof raw === 'string' ? raw : ''
}
function seconds(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null
}
// ISO 8601 duration, the format FlightCard already displays (e.g. PT2H5M).
export function isoDuration(totalSeconds: number): string {
  const minutes = Math.round(totalSeconds / 60), hours = Math.floor(minutes / 60), rest = minutes % 60
  return `PT${hours ? `${hours}H` : ''}${rest || !hours ? `${rest}M` : ''}`
}
// Booking COM (booking-com15): a segment is one direction, its legs are the individual flights.
function normalizeLeg(value: unknown): FlightLeg | null {
  const segment = record(value)
  if (!Array.isArray(segment.legs) || !segment.legs.length) return null
  const segments: FlightSegment[] = []
  let airline = '', airlineLogo: string | undefined
  for (const value of segment.legs) {
    const raw = record(value)
    const departure = airport({ iataCode: code(raw.departureAirport), at: raw.departureTime })
    const arrival = airport({ iataCode: code(raw.arrivalAirport), at: raw.arrivalTime })
    if (!departure || !arrival) return null
    const carriers: unknown[] = Array.isArray(raw.carriersData) ? raw.carriersData : []
    const carrier = record(carriers[0])
    if (!airline && typeof carrier.name === 'string') airline = carrier.name
    airlineLogo ??= httpsBookingLink(carrier.logo)
    segments.push({ departure, arrival, airlineCode: typeof carrier.code === 'string' ? carrier.code : '' })
  }
  const departure = airport({ iataCode: code(segment.departureAirport), at: segment.departureTime }) ?? segments[0].departure
  const arrival = airport({ iataCode: code(segment.arrivalAirport), at: segment.arrivalTime }) ?? segments[segments.length - 1].arrival
  const total = seconds(segment.totalTime) ?? (Date.parse(arrival.at) - Date.parse(departure.at)) / 1000
  if (!(total > 0)) return null
  const airlineCode = segments[0].airlineCode
  return { duration: isoDuration(total), stops: segments.length - 1, departure, arrival, airlineCode, airline: airline || airlineCode || 'Unbekannt', ...(airlineLogo ? { airlineLogo } : {}), segments }
}
function money(value: unknown): { amount: number; currency: unknown } | null {
  const total = record(value)
  if (typeof total.units !== 'number' || !Number.isFinite(total.units)) return null
  const nanos = typeof total.nanos === 'number' && Number.isFinite(total.nanos) ? total.nanos : 0
  return { amount: Math.round((total.units + nanos / 1e9) * 100) / 100, currency: total.currencyCode }
}
export function isFlightOffer(value: unknown): value is FlightOffer {
  const f = record(value)
  return typeof f.id === 'string' && f.id.length > 0 && typeof f.price === 'number' && Number.isFinite(f.price) && f.price >= 0 && typeof f.currency === 'string' && /^[A-Z]{3}$/.test(f.currency) && typeof f.duration === 'string' && isNonNegativeInteger(f.stops) && !!airport(f.departure) && !!airport(f.arrival) && typeof f.airline === 'string' && typeof f.airlineCode === 'string' && (f.bookingLink === undefined || httpsBookingLink(f.bookingLink) !== undefined) && (f.outboundLeg === undefined || isFlightLeg(f.outboundLeg)) && (f.returnLeg === undefined || isFlightLeg(f.returnLeg)) && (f.testData === undefined || typeof f.testData === 'boolean')
}
// Adapter for Booking COM (booking-com15) /api/v1/flights/searchFlights: { data: { flightOffers: [] } }.
// Unknown upstream envelopes are errors, rather than successful empty searches.
// The provider sends no booking URL, so offers carry none (no invented links).
export function normalizeFlightOffers(payload: unknown, requireReturn = false): FlightOffer[] {
  const data = record(record(payload).data).flightOffers
  if (!Array.isArray(data)) throw new Error('Unexpected flight provider response')
  const offers: FlightOffer[] = []
  const ids = new Set<string>()
  for (const raw of data) {
    const f = record(raw)
    const directions: unknown[] = Array.isArray(f.segments) ? f.segments : []
    const outboundLeg = normalizeLeg(directions[0])
    const hasReturn = directions.length > 1
    const returnLeg = hasReturn ? normalizeLeg(directions[1]) : null
    if (!outboundLeg || (hasReturn && !returnLeg) || (requireReturn && !returnLeg)) continue
    const price = money(record(f.priceBreakdown).total)
    if (!price) continue
    const id = typeof f.token === 'string' ? f.token : ''
    const offer = { id, price: price.amount, currency: price.currency, duration: outboundLeg.duration, stops: outboundLeg.stops, departure: outboundLeg.departure, arrival: outboundLeg.arrival, airline: outboundLeg.airline, airlineCode: outboundLeg.airlineCode, outboundLeg, ...(returnLeg ? { returnLeg } : {}) }
    if (!isFlightOffer(offer) || ids.has(id)) continue
    ids.add(id); offers.push(offer)
  }
  if (data.length && !offers.length) throw new Error('No valid offers in flight provider response')
  return offers
}
export function fallbackFlights(offers: FlightOffer[]): FlightOffer[] {
  return [...offers].sort((a, b) => a.price - b.price || a.stops - b.stops).slice(0, 3)
}
export function selectFlightIds(offers: FlightOffer[], ids: unknown): FlightOffer[] {
  if (!Array.isArray(ids) || ids.length !== Math.min(3, offers.length) || ids.some(id => typeof id !== 'string') || new Set(ids).size !== ids.length) return fallbackFlights(offers)
  const lookup = new Map(offers.map(offer => [offer.id, offer]))
  if (ids.some(id => !lookup.has(id))) return fallbackFlights(offers)
  return ids.map(id => lookup.get(id)!)
}
