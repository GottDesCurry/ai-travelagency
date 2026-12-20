// Aviasales links carry the itinerary in their «t» parameter: a carrier code, then per direction
// departure and arrival time (10-digit timestamps), duration (6 digits, minutes) and the airports passed, e.g.
// «GVALGWSTNBGY». A direction with n transfers passes n + 2 airports; more means the traveller has
// to change airports on their own (London Gatwick → Stansted), which we do not offer.
const LEG = /(\d{10})(\d{10})(\d{6})((?:[A-Z]{3})+)/g

/** Airports per direction from an Aviasales link, or null when the link has no readable itinerary. */
export function linkAirports(link: unknown): string[][] | null {
  if (typeof link !== 'string') return null
  const t = link.match(/[?&]t=([A-Z0-9]+)_/)?.[1]
  if (!t || t.length < 3) return null
  const legs = Array.from(t.slice(2).matchAll(LEG), match => match[4].match(/[A-Z]{3}/g) ?? [])
  return legs.length ? legs : null
}

/** True only when the link clearly shows an airport change between two flights. */
export function changesAirport(link: unknown, transfers: unknown, returnTransfers: unknown): boolean {
  const legs = linkAirports(link)
  if (!legs) return false
  const stops = [transfers, returnTransfers]
  return legs.slice(0, 2).some((airports, index) => {
    const count = stops[index]
    return typeof count === 'number' && Number.isInteger(count) && count >= 0 && airports.length > count + 2
  })
}
