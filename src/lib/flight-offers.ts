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
  /** Connecting airports when the provider names them but not the single flights (Aviasales cache). */
  stopovers?: string[]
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
  /** Source that delivered this offer. */
  provider?: FlightProvider
  /** The same itinerary at other sources (only real provider prices, never estimates). */
  alsoAt?: PriceElsewhere[]
  /** Price from a cache (seen by other travellers in the last 48 h), not a live quote. */
  cached?: boolean
  /** Bags in the fare, per traveller, as the source states them. Missing = the source says nothing. */
  baggage?: FlightBaggage
}
/** One kind of bag in a fare. `included: false` = not in the price (not allowed or for a fee). */
export interface BagAllowance { included: boolean; pieces?: number; weightKg?: number }
/** Cabin = carry-on in the overhead bin; checked = bag in the hold. A missing kind is unknown. */
export interface FlightBaggage { cabin?: BagAllowance; checked?: BagAllowance; personalItem?: boolean }
export type FlightProvider = 'booking' | 'duffel' | 'aviasales' | 'google'
export interface PriceElsewhere { provider: FlightProvider; price: number; currency: string; testData?: boolean; cached?: boolean; link?: string }
export const PROVIDER_LABELS: Record<FlightProvider, string> = { booking: 'Booking.com', duffel: 'Duffel (Test)', aviasales: 'Aviasales', google: 'Google Flights' }
function isProvider(value: unknown): value is FlightProvider {
  return value === 'booking' || value === 'duffel' || value === 'aviasales' || value === 'google'
}
function isPriceElsewhere(value: unknown): value is PriceElsewhere {
  const p = record(value)
  return isProvider(p.provider) && typeof p.price === 'number' && Number.isFinite(p.price) && p.price >= 0 && typeof p.currency === 'string' && /^[A-Z]{3}$/.test(p.currency) && (p.testData === undefined || typeof p.testData === 'boolean') && (p.cached === undefined || typeof p.cached === 'boolean') && (p.link === undefined || trustedProviderLink(p.link) !== undefined)
}

function isBagAllowance(value: unknown): value is BagAllowance {
  const b = record(value)
  return typeof b.included === 'boolean' && (b.pieces === undefined || (isNonNegativeInteger(b.pieces) && b.pieces <= 9)) && (b.weightKg === undefined || (typeof b.weightKg === 'number' && Number.isFinite(b.weightKg) && b.weightKg > 0 && b.weightKg <= 50))
}
function isFlightBaggage(value: unknown): value is FlightBaggage {
  const b = record(value)
  return (b.cabin === undefined || isBagAllowance(b.cabin)) && (b.checked === undefined || isBagAllowance(b.checked)) && (b.personalItem === undefined || typeof b.personalItem === 'boolean')
}
/**
 * One allowance for a whole trip from the allowances of every flight in it: included only when
 * every flight includes it (smallest number of pieces and weight), not included as soon as one
 * flight leaves it out, otherwise unknown.
 */
export function combineBags(parts: (BagAllowance | undefined)[]): BagAllowance | undefined {
  if (!parts.length) return undefined
  if (parts.some(part => part && !part.included)) return { included: false }
  if (parts.some(part => !part)) return undefined
  const known = parts.filter((part): part is BagAllowance => !!part)
  const pieces = known.map(part => part.pieces), weights = known.map(part => part.weightKg)
  return {
    included: true,
    ...(pieces.every((n): n is number => n !== undefined) ? { pieces: Math.min(...pieces) } : {}),
    ...(weights.every((n): n is number => n !== undefined) ? { weightKg: Math.min(...weights) } : {}),
  }
}
export function combineBaggage(parts: (FlightBaggage | undefined)[]): FlightBaggage | undefined {
  const cabin = combineBags(parts.map(part => part?.cabin)), checked = combineBags(parts.map(part => part?.checked))
  const personalItem = parts.length > 0 && parts.every(part => part?.personalItem === true)
  return cabin || checked ? { ...(cabin ? { cabin } : {}), ...(checked ? { checked } : {}), ...(personalItem ? { personalItem: true } : {}) } : undefined
}
const KG_PER_LB = 0.45359237
function kilos(weight: unknown, unit: unknown): number | undefined {
  if (typeof weight !== 'number' || !Number.isFinite(weight) || weight <= 0) return undefined
  const kg = unit === 'KG' ? weight : unit === 'LB' ? weight * KG_PER_LB : NaN
  return Number.isFinite(kg) && kg <= 50 ? Math.round(kg) : undefined
}
// Booking COM: segment.travellerCabinLuggage / travellerCheckedLuggage list one entry per
// traveller: { travellerReference, luggageAllowance: { luggageType, maxPiece, maxWeightPerPiece, massUnit }, personalItem }.
function bookingBag(value: unknown, type: 'HAND' | 'CHECKED_IN', emptyMeansNone: boolean): BagAllowance | undefined {
  if (!Array.isArray(value)) return undefined
  if (!value.length) return emptyMeansNone ? { included: false } : undefined
  const bags: (BagAllowance | undefined)[] = value.map(entry => {
    const allowance = record(record(entry).luggageAllowance)
    if (allowance.luggageType !== type || !isNonNegativeInteger(allowance.maxPiece)) return undefined
    if (allowance.maxPiece === 0) return { included: false }
    const weightKg = kilos(allowance.maxWeightPerPiece, allowance.massUnit)
    return { included: true, pieces: Math.min(allowance.maxPiece, 9), ...(weightKg ? { weightKg } : {}) }
  })
  return combineBags(bags)
}
/** Baggage of one Booking COM direction (segment), plus the fare flags of the offer. */
export function bookingBaggage(segment: unknown, fare: unknown): FlightBaggage | undefined {
  const s = record(segment), f = record(fare)
  // The fare flags win: «excluded» there means the bag costs extra on this fare.
  const cabin = f.cabinBaggageExcluded === true ? { included: false } : bookingBag(s.travellerCabinLuggage, 'HAND', false)
  const checked = f.checkinBaggageExcluded === true ? { included: false } : bookingBag(s.travellerCheckedLuggage, 'CHECKED_IN', true)
  const cabinList: unknown[] = Array.isArray(s.travellerCabinLuggage) ? s.travellerCabinLuggage : []
  const personalItem = cabinList.length > 0 && cabinList.every(entry => record(entry).personalItem === true)
  return cabin || checked ? { ...(cabin ? { cabin } : {}), ...(checked ? { checked } : {}), ...(personalItem ? { personalItem: true } : {}) } : undefined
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
// Providers whose pages we link to. A shared trip arrives from someone else's URL, so its
// links are only kept when they point to one of these sites (no phishing via share links).
export const TRUSTED_PROVIDER_HOSTS: readonly string[] = ['booking.com', 'aviasales.com']
export function trustedProviderLink(value: unknown): string | undefined {
  const link = httpsBookingLink(value)
  if (!link) return undefined
  const url = new URL(link), host = url.hostname
  // Google only for its flight search pages, never for redirect pages such as google.com/url.
  if (host === 'www.google.com') return url.pathname.startsWith('/travel/flights') ? link : undefined
  return TRUSTED_PROVIDER_HOSTS.some(base => host === base || host.endsWith(`.${base}`)) ? link : undefined
}
/** Host name shown next to a booking button, e.g. "booking.com". */
export function linkHost(value: string): string {
  try { return new URL(value).hostname.replace(/^www\./, '') } catch { return '' }
}
function isFlightLeg(value: unknown): value is FlightLeg {
  const leg = record(value)
  return typeof leg.duration === 'string' && isNonNegativeInteger(leg.stops) && !!airport(leg.departure) && !!airport(leg.arrival) && typeof leg.airline === 'string' && typeof leg.airlineCode === 'string' && (leg.airlineLogo === undefined || httpsBookingLink(leg.airlineLogo) !== undefined) && (leg.stopovers === undefined || (Array.isArray(leg.stopovers) && leg.stopovers.every((stop: unknown) => typeof stop === 'string' && /^[A-Z]{3}$/.test(stop)))) && Array.isArray(leg.segments) && leg.segments.length > 0 && leg.segments.every((segment: unknown) => {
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
  return typeof f.id === 'string' && f.id.length > 0 && typeof f.price === 'number' && Number.isFinite(f.price) && f.price >= 0 && typeof f.currency === 'string' && /^[A-Z]{3}$/.test(f.currency) && typeof f.duration === 'string' && isNonNegativeInteger(f.stops) && !!airport(f.departure) && !!airport(f.arrival) && typeof f.airline === 'string' && typeof f.airlineCode === 'string' && (f.bookingLink === undefined || httpsBookingLink(f.bookingLink) !== undefined) && (f.outboundLeg === undefined || isFlightLeg(f.outboundLeg)) && (f.returnLeg === undefined || isFlightLeg(f.returnLeg)) && (f.testData === undefined || typeof f.testData === 'boolean') && (f.provider === undefined || isProvider(f.provider)) && (f.alsoAt === undefined || (Array.isArray(f.alsoAt) && f.alsoAt.every(isPriceElsewhere))) && (f.cached === undefined || typeof f.cached === 'boolean') && (f.baggage === undefined || isFlightBaggage(f.baggage))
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
    const fare = f.brandedFareInfo
    const baggage = combineBaggage(directions.slice(0, returnLeg ? 2 : 1).map(direction => bookingBaggage(direction, fare)))
    const offer = { id, price: price.amount, currency: price.currency, duration: outboundLeg.duration, stops: outboundLeg.stops, departure: outboundLeg.departure, arrival: outboundLeg.arrival, airline: outboundLeg.airline, airlineCode: outboundLeg.airlineCode, outboundLeg, ...(returnLeg ? { returnLeg } : {}), ...(baggage ? { baggage } : {}) }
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

/** Same flights (airline code, airports and local times of every segment, both directions) → same key. */
export function itineraryKey(offer: FlightOffer): string {
  const legs = [offer.outboundLeg, offer.returnLeg].filter((leg): leg is FlightLeg => !!leg)
  if (!legs.length) return `${offer.airlineCode}|${offer.departure.iataCode}@${offer.departure.at}|${offer.arrival.iataCode}@${offer.arrival.at}`
  return legs.map(leg => leg.segments.map(s => `${s.airlineCode}|${s.departure.iataCode}@${s.departure.at.slice(0, 16)}|${s.arrival.iataCode}@${s.arrival.at.slice(0, 16)}`).join('>')).join('<>')
}
/**
 * Looser key for cached prices, which know airline, airports, departure time and stops of each
 * direction but not the individual connecting flights.
 */
export function departureKey(offer: FlightOffer): string {
  const legs = [offer.outboundLeg, offer.returnLeg].filter((leg): leg is FlightLeg => !!leg)
  const parts = legs.length ? legs : [{ airlineCode: offer.airlineCode, departure: offer.departure, arrival: offer.arrival, stops: offer.stops }]
  return parts.map(leg => `${leg.airlineCode}|${leg.departure.iataCode}@${leg.departure.at.slice(0, 16)}|${leg.arrival.iataCode}|${leg.stops}`).join('<>')
}
function elsewhere(offer: FlightOffer): PriceElsewhere {
  const link = offer.cached ? trustedProviderLink(offer.bookingLink) : undefined
  return { provider: offer.provider!, price: offer.price, currency: offer.currency, ...(offer.testData ? { testData: true } : {}), ...(offer.cached ? { cached: true } : {}), ...(link ? { link } : {}) }
}
/**
 * Merges the offers of several sources. When two sources sell the same itinerary in the same
 * currency, one offer stays and the other price is kept in `alsoAt`, so the traveller sees where
 * it costs what. A live price always stays in front of a cached one (cached prices may be out of
 * date); otherwise the cheaper one does. Different currencies are never compared (no conversion).
 */
export function mergeFlightOffers(lists: FlightOffer[][]): FlightOffer[] {
  const byKey = new Map<string, FlightOffer>()
  const byDeparture = new Map<string, FlightOffer>()
  const ids = new Set<string>()
  const result: FlightOffer[] = []
  for (const list of lists) for (const offer of list) {
    if (ids.has(offer.id)) continue
    const key = `${itineraryKey(offer)}#${offer.currency}`
    const looseKey = `${departureKey(offer)}#${offer.currency}`
    const loose = byDeparture.get(looseKey)
    const existing = byKey.get(key) ?? (loose && (loose.cached || offer.cached) ? loose : undefined)
    if (existing && existing.provider !== offer.provider && offer.provider && existing.provider) {
      const offerFirst = existing.cached && !offer.cached ? true : offer.cached && !existing.cached ? false : offer.price < existing.price
      const [winner, loser] = offerFirst ? [offer, existing] : [existing, offer]
      const merged: FlightOffer = { ...winner, alsoAt: [...(winner.alsoAt ?? []), elsewhere(loser), ...(loser.alsoAt ?? [])] }
      result[result.indexOf(existing)] = merged
      for (const map of [byKey, byDeparture]) for (const [k, v] of map) if (v === existing) map.set(k, merged)
      byKey.set(key, merged); byDeparture.set(looseKey, merged); ids.add(offer.id)
      continue
    }
    if (!existing) { byKey.set(key, offer); if (!byDeparture.has(looseKey)) byDeparture.set(looseKey, offer) }
    ids.add(offer.id); result.push(offer)
  }
  return result
}
