// Travel extras from Travelpayouts partner programs (operator approval 2026-12-09). We only link
// to the provider's own start page: no prices, availability or offers are shown on our side.
export type TripExtraId = 'car' | 'transfer' | 'esim' | 'insurance'
export interface TripExtra { id: TripExtraId; brand: string; link: string; icon: string }

export const TRIP_EXTRAS: readonly TripExtra[] = [
  { id: 'car', brand: 'Discover Cars', link: 'https://www.discovercars.com/', icon: '🚗' },
  { id: 'transfer', brand: 'Kiwitaxi', link: 'https://kiwitaxi.com/', icon: '🚕' },
  { id: 'esim', brand: 'Airalo', link: 'https://www.airalo.com/', icon: '📶' },
  { id: 'insurance', brand: 'EKTA', link: 'https://ekta.insure/', icon: '🛡️' },
]
