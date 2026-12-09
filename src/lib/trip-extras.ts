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
