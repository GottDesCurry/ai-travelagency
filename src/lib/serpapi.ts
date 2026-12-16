import { isoDuration, record, type BagAllowance, type FlightBaggage, type FlightLeg, type FlightOffer, type FlightSegment } from './flight-offers'
import { hotelLocation, MAX_HOTELS, type HotelOffer } from './hotel-offers'

// Google Flights through SerpApi (operator approval 2026-12-09, free plan: 250 searches a month,
// no costs). Google Flights compares airlines and booking sites live. Search only: the link
// opens the same search on Google Flights, where the traveller picks a booking site.
// Field names follow serpapi.com/google-flights-api; not yet checked against the live API.
// Searches run in English (hl=en) because the baggage notes are free text that is read below;
// the link for travellers is switched back to German.
const API = 'https://serpapi.com/search.json'
type Env = Record<string, string | undefined>
type FetchLike = (input: string, init?: RequestInit) => Promise<Response>

export interface GoogleFlightsQuery { origin: string; destination: string; date: string; returnDate?: string; adults: number }

// For a round trip SerpApi lists outbound flights first; the return flights of one outbound
// flight need a further search each. To stay within the free plan only the cheapest outbound
// flights get that follow-up.
export const ROUND_TRIP_OUTBOUNDS = 2

// A new Google Flights search can take more than 15 seconds at SerpApi (live 16.12.2026: three
// searches cut off after 15 s, the same search answered at once a minute later from SerpApi's
// cache). Below the 60 s limit of the search endpoints, also for a round trip (two waits).
export const SERPAPI_TIMEOUT_MS = 25000

export function serpApiKey(env: Env = process.env): string | null {
  const key = env.SERPAPI_KEY?.trim()
  return key && /^[A-Za-z0-9]{32,128}$/.test(key) ? key : null
}

// Google Flights does not know IATA city codes such as LON or ROM (live 16.12.2026: «SerpApi
// error» for ZRH-LON and ZRH-ROM, ZRH-IST fine). SerpApi takes several airports separated by
// commas instead. The lists hold the main passenger airports of each city code that the site
// uses (METRO_CODES in booking-deeplinks.ts).
export const CITY_AIRPORTS: Readonly<Record<string, string>> = {
  PAR: 'CDG,ORY,BVA', NYC: 'JFK,EWR,LGA', LON: 'LHR,LGW,STN,LTN,LCY,SEN', CHI: 'ORD,MDW', TYO: 'HND,NRT', OSA: 'KIX,ITM',
  YTO: 'YYZ,YTZ', ROM: 'FCO,CIA', MIL: 'MXP,LIN,BGY', STO: 'ARN,BMA,NYO', WAS: 'IAD,DCA,BWI', BUE: 'EZE,AEP',
  SAO: 'GRU,CGH,VCP', RIO: 'GIG,SDU', MOW: 'SVO,DME,VKO', BJS: 'PEK,PKX', SEL: 'ICN,GMP', YMQ: 'YUL', JKT: 'CGK,HLP',
}
export const googleAirportIds = (code: string): string => CITY_AIRPORTS[code] ?? code

// sortByPrice=false is the second try when Google answers «no results» for a route that has
// flights (live 16.12.2026: ZRH-BCN 22.–25.1.2027 round trip for 2 adults, sorted by price, had
// none while the one-way search for 2 adults found 9). Our own list is sorted by price anyway.
export function googleFlightsUrl(query: GoogleFlightsQuery, key: string, departureToken?: string, sortByPrice = true): string {
  const params = new URLSearchParams({
    engine: 'google_flights', departure_id: googleAirportIds(query.origin), arrival_id: googleAirportIds(query.destination), outbound_date: query.date,
    type: query.returnDate ? '1' : '2', currency: 'CHF', hl: 'en', gl: 'ch', adults: String(query.adults), travel_class: '1',
  })
  if (sortByPrice) params.set('sort_by', '2')
  if (query.returnDate) params.set('return_date', query.returnDate)
  if (departureToken) params.set('departure_token', departureToken)
  params.set('api_key', key)
  return `${API}?${params}`
}

/** Only a Google Flights search page may be linked (no redirect pages on google.com). */
export function googleFlightsLink(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || url.hostname !== 'www.google.com' || !url.pathname.startsWith('/travel/flights') || url.username || url.password || url.port) return undefined
    if (url.searchParams.has('hl')) url.searchParams.set('hl', 'de')
    return url.href
  } catch { return undefined }
}

// Baggage notes Google shows for a whole itinerary («extensions»), e.g. «Checked baggage for a
// fee». Only clear statements count; anything else stays unknown (never guessed).
const NOT_INCLUDED = /\b(?:for a fee|not included|fee applies|extra fee)\b/i
function googleBag(notes: string[], kind: RegExp, none: RegExp): BagAllowance | undefined {
  for (const note of notes) {
    if (!kind.test(note)) continue
    if (none.test(note) || NOT_INCLUDED.test(note)) return { included: false }
    const count = /\b(\d)\s+(?:free\s+)?(?:checked|carry-on)/i.exec(note)
    if (count) return Number(count[1]) > 0 ? { included: true, pieces: Number(count[1]) } : { included: false }
    if (/\b(?:free|included)\b/i.test(note)) return { included: true, pieces: 1 }
  }
  return undefined
}
export function googleBaggage(extensions: unknown): FlightBaggage | undefined {
  const notes = Array.isArray(extensions) ? extensions.filter((note): note is string => typeof note === 'string' && note.length < 200).flatMap(note => note.split(/[,;·]|\band\b/)) : []
  const cabin = googleBag(notes, /\bcarry-?on\b|\boverhead bin\b/i, /\bno (?:free )?(?:carry-?on|overhead bin)\b/i)
  const checked = googleBag(notes, /\bchecked (?:bag|baggage|luggage)/i, /\bno (?:free )?checked\b/i)
  return cabin || checked ? { ...(cabin ? { cabin } : {}), ...(checked ? { checked } : {}) } : undefined
}
/** Baggage notes that could not be read, for the log (generic Google text, no traveller data). */
export function unreadBaggageNotes(extensions: unknown): string[] {
  if (!Array.isArray(extensions)) return []
  return extensions.filter((note): note is string => typeof note === 'string' && /bag|luggage|carry/i.test(note) && note.length < 200 && !/depend on the return flight/i.test(note))
    .filter(note => !googleBaggage([note]))
}

const airportCode = (value: unknown) => {
  const id = record(value).id
  return typeof id === 'string' && /^[A-Z]{3}$/.test(id) ? id : null
}
// «2027-01-15 10:25» (local airport time, no zone) → «2027-01-15T10:25:00».
const localTime = (value: unknown) => {
  const time = record(value).time
  if (typeof time !== 'string') return null
  const match = /^(\d{4}-\d{2}-\d{2}) (\d{1,2}):(\d{2})$/.exec(time)
  if (!match) return null
  const at = `${match[1]}T${match[2].padStart(2, '0')}:${match[3]}:00`
  return Number.isFinite(Date.parse(at)) ? at : null
}
const positiveMinutes = (value: unknown) => typeof value === 'number' && Number.isInteger(value) && value > 0 && value < 96 * 60 ? value : null

function leg(value: unknown): FlightLeg | null {
  const option = record(value)
  if (!Array.isArray(option.flights) || !option.flights.length) return null
  const segments: FlightSegment[] = []
  let airline = '', airlineLogo: string | undefined
  for (const raw of option.flights) {
    const flight = record(raw)
    const from = airportCode(flight.departure_airport), to = airportCode(flight.arrival_airport)
    const departure = localTime(flight.departure_airport), arrival = localTime(flight.arrival_airport)
    if (!from || !to || !departure || !arrival) return null
    const number = typeof flight.flight_number === 'string' ? flight.flight_number.trim() : ''
    const code = /^([A-Z0-9]{2})\s?\d{1,4}$/.exec(number)?.[1] ?? ''
    if (!airline && typeof flight.airline === 'string') airline = flight.airline
    if (!airlineLogo && typeof flight.airline_logo === 'string' && flight.airline_logo.startsWith('https://')) airlineLogo = flight.airline_logo
    segments.push({ departure: { iataCode: from, at: departure }, arrival: { iataCode: to, at: arrival }, airlineCode: code })
  }
  const total = positiveMinutes(option.total_duration)
  if (!total) return null
  return {
    duration: isoDuration(total * 60), stops: segments.length - 1, departure: segments[0].departure, arrival: segments[segments.length - 1].arrival,
    airline: airline || segments[0].airlineCode || 'Unbekannt', airlineCode: segments[0].airlineCode, ...(airlineLogo ? { airlineLogo } : {}), segments,
  }
}

export interface GoogleOption { leg: FlightLeg; price: number; departureToken?: string; baggage?: FlightBaggage }
export interface GoogleFlightsPage { options: GoogleOption[]; link?: string }

/** SerpApi's own error text for the log: short, printable, without anything that looks like a key or URL. */
export function serpApiErrorText(text: string): string {
  return text.replace(/[^\x20-\x7e]/g, '').replace(/https?:\/\/\S+/g, '…').replace(/[A-Za-z0-9]{32,}/g, '…').slice(0, 140)
}

/** Reads one SerpApi Google Flights answer. An error answer or unknown envelope throws. */
export function readGoogleFlights(payload: unknown): GoogleFlightsPage {
  const body = record(payload)
  if (typeof body.error === 'string') {
    // «no results» is an empty search, not a failure (as for Google Hotels).
    if (/hasn't returned any results/i.test(body.error)) return { options: [] }
    throw new Error(`SerpApi error: ${serpApiErrorText(body.error)}`)
  }
  const meta = record(body.search_metadata)
  if (meta.status !== 'Success') throw new Error('Unexpected SerpApi response')
  const lists = [body.best_flights, body.other_flights].filter(Array.isArray)
  const options: GoogleOption[] = []
  const unread = new Set<string>()
  for (const list of lists) for (const raw of list) {
    const item = record(raw)
    const price = item.price
    if (typeof price !== 'number' || !Number.isFinite(price) || price <= 0) continue
    const parsed = leg(item)
    if (!parsed) continue
    const baggage = googleBaggage(item.extensions)
    for (const note of unreadBaggageNotes(item.extensions)) unread.add(note)
    options.push({ leg: parsed, price, ...(typeof item.departure_token === 'string' && item.departure_token ? { departureToken: item.departure_token } : {}), ...(baggage ? { baggage } : {}) })
  }
  if (unread.size) console.warn(`[google-flights] unread baggage notes: ${JSON.stringify(Array.from(unread).slice(0, 5))}`)
  const link = googleFlightsLink(meta.google_flights_url)
  return { options, ...(link ? { link } : {}) }
}

function offer(outbound: FlightLeg, inbound: FlightLeg | null, price: number, link: string | undefined, baggage?: FlightBaggage): FlightOffer {
  const id = `google:${[outbound, inbound].filter((item): item is FlightLeg => !!item).map(item => item.segments.map(s => `${s.airlineCode}${s.departure.iataCode}${s.departure.at.slice(0, 16)}`).join('-')).join('_')}`
  return {
    id, price, currency: 'CHF', duration: outbound.duration, stops: outbound.stops, departure: outbound.departure, arrival: outbound.arrival,
    airline: outbound.airline, airlineCode: outbound.airlineCode, outboundLeg: outbound, ...(inbound ? { returnLeg: inbound } : {}),
    ...(link ? { bookingLink: link } : {}), ...(baggage ? { baggage } : {}), provider: 'google',
  }
}

/**
 * Shape of an answer without its values (digits become 9, other text is left out), for the log
 * when no offer could be read. Contains no key, prices or traveller data.
 */
export function describeGoogleFlights(payload: unknown): string {
  const body = record(payload)
  const shape = (value: unknown): string => typeof value === 'string' ? `"${value.replace(/\d/g, '9').replace(/[A-Za-z]+/g, 'a').slice(0, 24)}"` : Array.isArray(value) ? `array(${value.length})` : value === null ? 'null' : typeof value
  const fields = (value: unknown) => Object.entries(record(value)).map(([key, item]) => `${key}:${shape(item)}`).join(',')
  const lists = ['best_flights', 'other_flights'].map(key => `${key}=${shape(body[key])}`).join(' ')
  const first = record([body.best_flights, body.other_flights].filter(Array.isArray).flat()[0])
  const flight = Array.isArray(first.flights) ? first.flights[0] : undefined
  return `keys=${Object.keys(body).join(',')} status=${String(record(body.search_metadata).status)} ${lists} item={${fields(first)}} flight={${fields(flight)}} departure={${fields(record(flight).departure_airport)}}`
}

async function page(url: string, fetchImpl: FetchLike): Promise<GoogleFlightsPage> {
  const response = await fetchImpl(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(SERPAPI_TIMEOUT_MS) })
  // The key is part of the URL (SerpApi's format): only the status leaves this function.
  if (!response.ok) throw Object.assign(new Error('SerpApi request failed'), { response: { status: response.status } })
  const payload: unknown = await response.json()
  const result = readGoogleFlights(payload)
  if (!result.options.length) {
    const info = record(payload).error
    console.warn(`[google-flights] no usable options: ${describeGoogleFlights(payload)}${typeof info === 'string' ? ` error="${serpApiErrorText(info)}"` : ''}`)
  }
  return result
}

/**
 * Google Flights offers for the shared result list. One-way: one search. Round trip: one search
 * for the outbound flights plus one per cheapest outbound flight for its return flights; the
 * price of a return option is the round-trip price Google shows for that pair.
 */
export async function searchGoogleFlights(key: string, query: GoogleFlightsQuery, fetchImpl: FetchLike = fetch, onExtraSearch?: () => void): Promise<FlightOffer[]> {
  let first = await page(googleFlightsUrl(query, key), fetchImpl)
  // One more search (unsorted) only when the first one found nothing at all.
  if (!first.options.length) { onExtraSearch?.(); first = await page(googleFlightsUrl(query, key, undefined, false), fetchImpl) }
  const outbound = first.options.filter(option => option.leg.departure.at.slice(0, 10) === query.date)
  if (!query.returnDate) return outbound.map(option => offer(option.leg, null, option.price, first.link, option.baggage)).sort((a, b) => a.price - b.price)
  const returnDate = query.returnDate
  const cheapest = outbound.filter(option => option.departureToken).sort((a, b) => a.price - b.price).slice(0, ROUND_TRIP_OUTBOUNDS)
  const pairs = await Promise.all(cheapest.map(async option => {
    try {
      const back = await page(googleFlightsUrl(query, key, option.departureToken), fetchImpl)
      return back.options.filter(item => item.leg.departure.at.slice(0, 10) === returnDate).map(item => offer(option.leg, item.leg, item.price, back.link ?? first.link, item.baggage))
    } catch { return [] }
  }))
  return pairs.flat().sort((a, b) => a.price - b.price)
}

// ---- Google Hotels (same key and free allowance; one search per hotel query) ----

export interface GoogleHotelsQuery { city: string; checkin: string; checkout: string; adults: number }

export function googleHotelsUrl(query: GoogleHotelsQuery, key: string): string {
  const params = new URLSearchParams({ engine: 'google_hotels', q: `Hotels ${query.city}`, check_in_date: query.checkin, check_out_date: query.checkout, adults: String(query.adults), currency: 'CHF', hl: 'de', gl: 'ch' })
  params.set('api_key', key)
  return `${API}?${params}`
}

const httpsUrl = (value: unknown) => {
  if (typeof value !== 'string') return undefined
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password ? url.href : undefined } catch { return undefined }
}

/**
 * Google Hotels properties as hotel offers. Price = total for the whole stay (`total_rate`), as
 * Google shows it; rating = Google's own score out of 5 with its review count. Link = the
 * hotel's own website from the answer, when it sends one.
 */
export function readGoogleHotels(payload: unknown): HotelOffer[] {
  const body = record(payload)
  if (typeof body.error === 'string') {
    // «no results» is an empty search, not a failure.
    if (/hasn't returned any results/i.test(body.error)) return []
    throw new Error('SerpApi error')
  }
  if (record(body.search_metadata).status !== 'Success' || !Array.isArray(body.properties)) throw new Error('Unexpected SerpApi response')
  const hotels: HotelOffer[] = []
  for (const raw of body.properties.slice(0, MAX_HOTELS)) {
    const item = record(raw)
    if (typeof item.name !== 'string' || !item.name.trim() || (item.type !== undefined && item.type !== 'hotel')) continue
    const total = record(item.total_rate).extracted_lowest
    const price = typeof total === 'number' && Number.isFinite(total) && total > 0 ? Math.round(total * 100) / 100 : null
    const rating = item.overall_rating
    const score = typeof rating === 'number' && Number.isFinite(rating) && rating > 0 && rating <= 5 ? rating : undefined
    const reviews = item.reviews
    const stars = item.extracted_hotel_class
    const images: unknown[] = Array.isArray(item.images) ? item.images : []
    const photo = httpsUrl(record(images[0]).original_image) ?? httpsUrl(record(images[0]).thumbnail)
    const link = httpsUrl(item.link)
    const gps = record(item.gps_coordinates)
    const location = hotelLocation(gps.latitude, gps.longitude)
    const token = typeof item.property_token === 'string' && item.property_token ? item.property_token : item.name.trim()
    hotels.push({
      id: `google:${token}`, name: item.name.trim(), address: '', rating: score !== undefined ? `Google ${score.toFixed(1)}/5` : '', price, currency: 'CHF',
      ...(photo ? { photo } : {}), ...(link ? { bookingLink: link } : {}), ...(location ? { location } : {}),
      ...(typeof stars === 'number' && Number.isInteger(stars) && stars >= 1 && stars <= 5 ? { stars } : {}),
      ...(typeof reviews === 'number' && Number.isInteger(reviews) && reviews >= 0 ? { reviewCount: reviews } : {}),
      provider: 'google',
    })
  }
  return hotels
}

export async function searchGoogleHotels(key: string, query: GoogleHotelsQuery, fetchImpl: FetchLike = fetch): Promise<HotelOffer[]> {
  const response = await fetchImpl(googleHotelsUrl(query, key), { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(SERPAPI_TIMEOUT_MS) })
  if (!response.ok) throw Object.assign(new Error('SerpApi request failed'), { response: { status: response.status } })
  const payload: unknown = await response.json()
  const hotels = readGoogleHotels(payload)
  if (!hotels.length) console.warn(`[google-hotels] no usable hotels: keys=${Object.keys(record(payload)).join(',')}`)
  return hotels
}
