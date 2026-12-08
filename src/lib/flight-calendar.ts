import { record } from './flight-offers'
import { validTravelDate } from './trip-search'

// Price calendar: the lowest flight price per departure day around the searched date, as
// returned by Booking COM `flights/getMinPrice`. Only days with a real provider price appear.
// The response schema is not live-verified yet; anything unexpected is an error, never a guess.
export interface CalendarDay { date: string; returnDate?: string; price: number; currency: string }

function amount(value: unknown): { price: number; currency: string } | null {
  const money = record(value)
  if (typeof money.units !== 'number' || !Number.isFinite(money.units) || money.units < 0) return null
  if (typeof money.currencyCode !== 'string' || !/^[A-Z]{3}$/.test(money.currencyCode)) return null
  const nanos = typeof money.nanos === 'number' && Number.isFinite(money.nanos) ? money.nanos : 0
  return { price: Math.round((money.units + nanos / 1e9) * 100) / 100, currency: money.currencyCode }
}

export function normalizeCalendar(payload: unknown): CalendarDay[] {
  const data = record(payload).data
  if (!Array.isArray(data)) throw new Error('Unexpected calendar response')
  const days = new Map<string, CalendarDay>()
  for (const raw of data) {
    const item = record(raw)
    const date = item.departureDate ?? item.departDate
    const back = item.returnDate
    const price = amount(item.price)
    if (!validTravelDate(date) || !price || (back !== undefined && !validTravelDate(back))) continue
    const day: CalendarDay = { date, ...(validTravelDate(back) ? { returnDate: back } : {}), ...price }
    const known = days.get(date)
    if (!known || day.price < known.price) days.set(date, day)
  }
  if (data.length && !days.size) throw new Error('No valid days in calendar response')
  return Array.from(days.values()).sort((a, b) => a.date.localeCompare(b.date))
}

export function isCalendarDay(value: unknown): value is CalendarDay {
  const d = record(value)
  return validTravelDate(d.date) && (d.returnDate === undefined || validTravelDate(d.returnDate)) && typeof d.price === 'number' && Number.isFinite(d.price) && d.price >= 0 && typeof d.currency === 'string' && /^[A-Z]{3}$/.test(d.currency)
}

/** Shifts an ISO date by whole days (UTC, no time zone surprises). */
export function shiftDate(date: string, days: number): string {
  const value = new Date(`${date}T00:00:00Z`)
  value.setUTCDate(value.getUTCDate() + days)
  return value.toISOString().slice(0, 10)
}
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000)
}
/** New outbound/return dates when the traveller picks another day; the trip length stays the same. */
export function moveTrip(date: string, returnDate: string, day: CalendarDay): { date: string; returnDate: string } {
  if (day.returnDate) return { date: day.date, returnDate: day.returnDate }
  return { date: day.date, returnDate: returnDate ? shiftDate(returnDate, daysBetween(date, day.date)) : '' }
}
