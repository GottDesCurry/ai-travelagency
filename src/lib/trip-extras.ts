// Travel extras from Travelpayouts partner programs the operator joined (approval 2026-12-09).
// We only link to the provider's own start page: no prices, availability or offers on our side.
export type TripExtraId = 'car' | 'transfer' | 'esim' | 'tickets' | 'citypass' | 'luggage' | 'delay'
export interface TripExtra { id: TripExtraId; brand: string; link: string; icon: string }

export const TRIP_EXTRAS: readonly TripExtra[] = [
  { id: 'car', brand: 'Economybookings', link: 'https://www.economybookings.com/', icon: '🚗' },
  { id: 'transfer', brand: 'Kiwitaxi', link: 'https://kiwitaxi.com/', icon: '🚕' },
  { id: 'esim', brand: 'Airalo', link: 'https://www.airalo.com/', icon: '📶' },
  { id: 'tickets', brand: 'Tiqets', link: 'https://www.tiqets.com/', icon: '🎫' },
  { id: 'luggage', brand: 'Radical Storage', link: 'https://radicalstorage.com/', icon: '🧳' },
  { id: 'delay', brand: 'AirHelp', link: 'https://www.airhelp.com/', icon: '⏱️' },
]

// Airalo country pages are https://www.airalo.com/<country>-esim (e.g. germany-esim,
// united-states-esim, czech-republic-esim; checked in search results 2026-12-09).
const AIRALO_SLUG_ALIASES: Record<string, string> = { USA: 'united-states' }

/** Airalo page for the destination country, or the start page when the country is unknown. */
export function airaloLink(country: string | null | undefined): string {
  if (!country) return 'https://www.airalo.com/'
  const slug = AIRALO_SLUG_ALIASES[country] ?? country.toLowerCase().trim().replace(/\s+/g, '-')
  return /^[a-z]+(-[a-z]+)*$/.test(slug) ? `https://www.airalo.com/${slug}-esim` : 'https://www.airalo.com/'
}

// Go City sells city passes (many sights for one price) only in these cities. The list and the
// page format https://gocity.com/en/<city> were read from gocity.com/en on 2026-12-16.
// Keys are English city names as in iata-codes.json (Oahu = Honolulu).
const GO_CITY_SLUGS: Record<string, string> = {
  'new york': 'new-york', 'san diego': 'san-diego', 'las vegas': 'las-vegas', honolulu: 'oahu',
  chicago: 'chicago', boston: 'boston', 'los angeles': 'los-angeles', miami: 'miami',
  'new orleans': 'new-orleans', orlando: 'orlando', philadelphia: 'philadelphia',
  'san antonio': 'san-antonio', 'san francisco': 'san-francisco', london: 'london', paris: 'paris',
  barcelona: 'barcelona', dublin: 'dublin', madrid: 'madrid', rome: 'rome', stockholm: 'stockholm',
  dubai: 'dubai', 'hong kong': 'hong-kong', singapore: 'singapore', sydney: 'sydney',
}

/** Go City pass page for a city (English name, any case), or null where Go City has no pass. */
export function goCityLink(city: string | null | undefined): string | null {
  if (!city) return null
  const key = city.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]+/g, ' ').trim()
  const slug = Object.hasOwn(GO_CITY_SLUGS, key) ? GO_CITY_SLUGS[key] : undefined
  return slug ? `https://gocity.com/en/${slug}` : null
}

const GO_CITY: TripExtra = { id: 'citypass', brand: 'Go City', link: 'https://gocity.com/en', icon: '🏛️' }

/**
 * Extras for a trip: the eSIM card opens the destination country when we know it, and the city
 * pass card appears only for cities where Go City really sells a pass (`city` in English).
 */
export function tripExtras(country?: string | null, city?: string | null): TripExtra[] {
  const pass = goCityLink(city)
  return TRIP_EXTRAS.flatMap(extra => {
    if (extra.id === 'esim') return [{ ...extra, link: airaloLink(country) }]
    if (extra.id === 'tickets' && pass) return [extra, { ...GO_CITY, link: pass }]
    return [extra]
  })
}
