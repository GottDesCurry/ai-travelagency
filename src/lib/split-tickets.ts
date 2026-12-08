import type { FlightOffer } from './flight-offers'

// Two one-way tickets instead of one round trip. Only real offers from two normal one-way
// searches are combined; nothing is estimated. Separate tickets: no protection if the first
// flight is late, luggage and changes per ticket. The UI says so.
export interface SplitTrip { outbound: FlightOffer; inbound: FlightOffer; total: number; currency: string }
export interface SplitComparison { split: SplitTrip; roundTrip: FlightOffer | null; saving: number | null }

const cheapest = (offers: FlightOffer[], currency?: string) => offers.filter(offer => !offer.returnLeg && (!currency || offer.currency === currency)).sort((a, b) => a.price - b.price)[0]

export function bestSplit(outbound: FlightOffer[], inbound: FlightOffer[]): SplitTrip | null {
  const out = cheapest(outbound)
  if (!out) return null
  const back = cheapest(inbound.filter(offer => Date.parse(offer.departure.at) > Date.parse(out.arrival.at)), out.currency)
  if (!back) return null
  return { outbound: out, inbound: back, total: Math.round((out.price + back.price) * 100) / 100, currency: out.currency }
}

/** Positive saving = the two one-way tickets are cheaper than the cheapest round trip (same currency only). */
export function compareSplit(split: SplitTrip, roundTrips: FlightOffer[]): SplitComparison {
  const roundTrip = roundTrips.filter(offer => offer.returnLeg && offer.currency === split.currency).sort((a, b) => a.price - b.price)[0] ?? null
  return { split, roundTrip, saving: roundTrip ? Math.round((roundTrip.price - split.total) * 100) / 100 : null }
}
