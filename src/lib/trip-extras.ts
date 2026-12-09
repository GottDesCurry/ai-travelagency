// Travel extras from Travelpayouts partner programs the operator joined (approval 2026-12-09).
// We only link to the provider's own start page: no prices, availability or offers on our side.
export type TripExtraId = 'car' | 'transfer' | 'esim' | 'tickets' | 'luggage' | 'delay'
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

/** Extras for a trip: the eSIM card opens the destination country when we know it. */
export function tripExtras(country?: string | null): TripExtra[] {
  return TRIP_EXTRAS.map(extra => extra.id === 'esim' ? { ...extra, link: airaloLink(country) } : extra)
}
