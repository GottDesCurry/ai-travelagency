import { sortFlights, totalStops, travelMinutes } from './flight-filters'
import type { FlightOffer, FlightProvider } from './flight-offers'

// Price check for one search result: only facts computed from the offers the provider returned.
// Nothing is estimated, converted or predicted.
export interface TradeOff { kind: 'direct' | 'faster'; offer: FlightOffer; extra: number; savedMinutes: number; savedStops: number }
export interface PriceInsights {
  cheapest: FlightOffer
  currency: string
  count: number
  median: number
  /** Percent the cheapest offer lies below the median of this search, rounded. */
  belowMedianPercent: number
  /** Price spread of this search: most expensive minus cheapest. */
  spread: number
  tradeOffs: TradeOff[]
  sources: FlightProvider[]
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b), mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}
const round = (value: number) => Math.round(value * 100) / 100

/** Insights for offers in the currency of the cheapest offer; null when there is nothing to compare. */
export function priceInsights(flights: FlightOffer[]): PriceInsights | null {
  const cheapest = sortFlights(flights, 'price')[0]
  if (!cheapest) return null
  const same = flights.filter(flight => flight.currency === cheapest.currency)
  const prices = same.map(flight => flight.price)
  const mid = median(prices)
  const cheapMinutes = travelMinutes(cheapest), cheapStops = totalStops(cheapest)
  const tradeOffs: TradeOff[] = []
  // Cheapest offer without any stop, when the cheapest overall has stops.
  if (cheapStops > 0) {
    const direct = sortFlights(same.filter(flight => totalStops(flight) === 0), 'price')[0]
    const minutes = direct ? travelMinutes(direct) : null
    if (direct) tradeOffs.push({ kind: 'direct', offer: direct, extra: round(direct.price - cheapest.price), savedMinutes: cheapMinutes !== null && minutes !== null ? Math.max(cheapMinutes - minutes, 0) : 0, savedStops: cheapStops })
  }
  // Fastest offer, when it saves at least one hour against the cheapest.
  const fastest = sortFlights(same, 'fastest')[0]
  const fastMinutes = fastest ? travelMinutes(fastest) : null
  if (fastest && fastest !== cheapest && cheapMinutes !== null && fastMinutes !== null && cheapMinutes - fastMinutes >= 60 && !tradeOffs.some(item => item.offer === fastest)) {
    tradeOffs.push({ kind: 'faster', offer: fastest, extra: round(fastest.price - cheapest.price), savedMinutes: cheapMinutes - fastMinutes, savedStops: Math.max(cheapStops - totalStops(fastest), 0) })
  }
  const sources = Array.from(new Set(same.flatMap(flight => [flight.provider, ...(flight.alsoAt ?? []).map(item => item.provider)]).filter((value): value is FlightProvider => !!value)))
  return {
    cheapest, currency: cheapest.currency, count: same.length, median: round(mid),
    belowMedianPercent: mid > 0 ? Math.round((1 - cheapest.price / mid) * 100) : 0,
    spread: round(Math.max(...prices) - cheapest.price),
    tradeOffs, sources,
  }
}

export function readableMinutes(total: number): string {
  const hours = Math.floor(total / 60), minutes = total % 60
  return hours ? `${hours} Std.${minutes ? ` ${minutes} Min.` : ''}` : `${minutes} Min.`
}
