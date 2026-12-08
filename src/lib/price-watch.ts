import { record } from './flight-offers'
import { validTravelDate } from './trip-search'

// «Preis beobachten»: routes saved only in this browser with the price seen at saving time.
// Prices are updated only when the traveller searches the route again or presses «Jetzt prüfen»
// (one normal search, cached). No background checks, so no hidden API costs and no e-mail.
export const PRICE_WATCH_KEY = 'book-repeat:price-watch:v1'
export const MAX_WATCHES = 10
export interface PriceWatch {
  id: string; origin: string; destination: string; date: string; returnDate: string; people: number
  firstPrice: number; currency: string; firstSeen: string
  lastPrice: number; lastSeen: string
}

const code = (value: unknown): value is string => typeof value === 'string' && /^[A-Z]{3}$/.test(value)
const price = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0
const time = (value: unknown): value is string => typeof value === 'string' && value.length <= 40 && Number.isFinite(Date.parse(value))

export function isPriceWatch(value: unknown): value is PriceWatch {
  const w = record(value)
  return typeof w.id === 'string' && /^[A-Z]{3}-[A-Z]{3}-[0-9-]{10,21}-[1-9]$/.test(w.id) && code(w.origin) && code(w.destination) && validTravelDate(w.date)
    && (w.returnDate === '' || (validTravelDate(w.returnDate) && w.returnDate >= w.date)) && typeof w.people === 'number' && Number.isInteger(w.people) && w.people >= 1 && w.people <= 9
    && price(w.firstPrice) && price(w.lastPrice) && typeof w.currency === 'string' && /^[A-Z]{3}$/.test(w.currency) && time(w.firstSeen) && time(w.lastSeen)
}
export function watchId(search: { origin: string; destination: string; date: string; returnDate: string; people: number }): string {
  return `${search.origin}-${search.destination}-${search.date}${search.returnDate ? `-${search.returnDate}` : ''}-${search.people}`
}
export function decodeWatches(raw: string | null): PriceWatch[] {
  if (!raw || raw.length > 20000) return []
  try {
    const value = record(JSON.parse(raw))
    if (value.version !== 1 || !Array.isArray(value.watches)) return []
    const ids = new Set<string>()
    return value.watches.filter(isPriceWatch).filter(watch => { if (ids.has(watch.id)) return false; ids.add(watch.id); return true }).slice(0, MAX_WATCHES)
  } catch { return [] }
}
export function encodeWatches(watches: PriceWatch[]): string {
  return JSON.stringify({ version: 1, watches: watches.filter(isPriceWatch).slice(0, MAX_WATCHES) })
}
/** Adds or restarts a watch at the current price; newest first. */
export function addWatch(list: PriceWatch[], search: Omit<PriceWatch, 'id' | 'firstPrice' | 'firstSeen' | 'lastPrice' | 'lastSeen'>, current: number, now: string): PriceWatch[] {
  const watch: PriceWatch = { ...search, id: watchId(search), firstPrice: current, firstSeen: now, lastPrice: current, lastSeen: now }
  return [watch, ...list.filter(item => item.id !== watch.id)].slice(0, MAX_WATCHES)
}
/** Records a newly seen price for a watched route (same currency only). Unchanged list when nothing matches. */
export function recordPrice(list: PriceWatch[], id: string, current: number, currency: string, now: string): PriceWatch[] {
  return list.map(item => item.id === id && item.currency === currency ? { ...item, lastPrice: current, lastSeen: now } : item)
}
/** Negative = cheaper than when the watch started. */
export function priceChange(watch: PriceWatch): number {
  return Math.round((watch.lastPrice - watch.firstPrice) * 100) / 100
}
