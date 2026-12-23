import { readWishLocally } from './trip-fallback'
import { MAX_NIGHTS, monthPart } from './trip-planner'
import type { WeekendDates } from './weekend-dates'

// «Barcelona im Mai, 4 Nächte» names a month but no day. The AI rightly leaves the date empty,
// and the search used to stop with «Bitte ein Datum wählen». Fixed rule instead: the first Friday
// of that month, or of its named part («Ende Februar»: from the 20th; «Mitte»: from the 11th)
// (from tomorrow on, if the month has begun), for the nights in the wish or 3.
// The visitor is told which days were searched and can change them; the flexible-dates box under
// the flights then shows the cheapest day of the month. No price or offer is assumed here.

export const DEFAULT_MONTH_NIGHTS = 3

export interface MonthTrip extends WeekendDates { nights: number; nightsFromWish: boolean }

function addDays(isoDate: string, days: number): string {
  const day = new Date(`${isoDate}T12:00:00Z`)
  day.setUTCDate(day.getUTCDate() + days)
  return day.toISOString().slice(0, 10)
}

// English «may» is also a verb («I may go to Rome»): count it as a month only after words
// that introduce a month.
const MAY_AS_MONTH = /\b(?:in|during|early|late|mid|of|this|next|until|end of|beginning of)\s+may\b|\bmay\s+\d{4}\b/

/** Departure and return for a wish that names a month without a day; null when no month is named. */
export function monthTripFromWish(text: string, today: string): MonthTrip | null {
  const wish = readWishLocally(text)
  if (wish.month === null) return null
  const lower = text.toLowerCase()
  if (wish.month === 5 && /\bmay\b/.test(lower) && !/\b(?:mai|maggio|mayo|mei)\b/.test(lower) && !MAY_AS_MONTH.test(lower)) return null

  const [year, month] = today.split('-').map(Number)
  const tomorrow = addDays(today, 1)
  let targetYear = wish.month < month ? year + 1 : year
  const startDay = { early: '01', mid: '11', late: '20' }[monthPart(text) ?? 'early']
  let first = `${targetYear}-${String(wish.month).padStart(2, '0')}-${startDay}`
  let friday = firstFridayFrom(first < tomorrow ? tomorrow : first)
  // The month has (almost) run out this year: take it next year.
  if (friday.slice(0, 7) !== first.slice(0, 7)) {
    targetYear += 1
    first = `${targetYear}-${String(wish.month).padStart(2, '0')}-${startDay}`
    friday = firstFridayFrom(first)
  }
  const nightsFromWish = wish.nights !== null
  const nights = Math.min(wish.nights ?? DEFAULT_MONTH_NIGHTS, MAX_NIGHTS)
  return { date: friday, returnDate: addDays(friday, nights), nights, nightsFromWish }
}

function firstFridayFrom(isoDate: string): string {
  const weekday = new Date(`${isoDate}T12:00:00Z`).getUTCDay() // 0 Sunday … 5 Friday
  return addDays(isoDate, (5 - weekday + 7) % 7)
}
