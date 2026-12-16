// «Dieses / nächstes Wochenende» in a travel wish, decided by fixed rules instead of the AI.
// The AI sometimes leaves the date empty (ambiguous, as its prompt asks) and sometimes guesses;
// «nächstes Wochenende» on a Tuesday can mean the coming weekend or the one after. These rules
// win over the AI's date whenever the wish names such a weekend:
// - «dieses Wochenende» (and the same in the other UI languages) → the coming weekend.
// - «nächstes Wochenende» on a Friday or Saturday → the following weekend (the current one is
//   «dieses»); on a Sunday → the coming one; Monday to Thursday it is ambiguous → the visitor
//   picks one of both.
// A weekend trip is Friday out, Sunday back; on a Saturday «this weekend» starts today.

export interface WeekendDates { date: string; returnDate: string }
export type WeekendResult =
  | { kind: 'dates'; dates: WeekendDates }
  | { kind: 'choice'; thisWeekend: WeekendDates; nextWeekend: WeekendDates }

const THIS = [
  /\b(dieses|diesem|am)\s+wochenende\b/, /\bthis\s+weekend\b/, /\bce\s+week-?end\b/,
  /\bquesto\s+(fine\s+settimana|weekend)\b/, /\beste\s+fin\s+de\s+semana\b/, /\bdit\s+weekend\b/,
]
const NEXT = [
  /\b(nächste[ns]?|naechste[ns]?|kommende[ns]?)\s+wochenende\b/, /\bnext\s+weekend\b/, /\bweek-?end\s+prochain\b/, /\bprochain\s+week-?end\b/,
  /\bprossimo\s+(fine\s+settimana|weekend)\b/, /\b(fine\s+settimana|weekend)\s+prossimo\b/, /\bpróximo\s+fin\s+de\s+semana\b/, /\bfin\s+de\s+semana\s+que\s+viene\b/,
  /\b(volgend|komend)\s+weekend\b/,
]
// «übernächstes Wochenende» names one weekend clearly; the AI reads it.
const AFTER_NEXT = /übernächste|uebernaechste|weekend after next|dans deux week-?ends/

function addDays(isoDate: string, days: number): string {
  const day = new Date(`${isoDate}T12:00:00Z`)
  day.setUTCDate(day.getUTCDate() + days)
  return day.toISOString().slice(0, 10)
}

/** Friday (or today on a Saturday) to Sunday of the weekend that starts this week or is under way. */
function comingWeekend(today: string): WeekendDates {
  const weekday = new Date(`${today}T12:00:00Z`).getUTCDay() // 0 Sunday … 6 Saturday
  if (weekday === 6) return { date: today, returnDate: addDays(today, 1) }
  // On a Sunday the weekend is over for travel planning: take the next one.
  const toFriday = weekday === 0 ? 5 : 5 - weekday
  const friday = addDays(today, toFriday)
  return { date: friday, returnDate: addDays(friday, 2) }
}

function followingWeekend(today: string): WeekendDates {
  const weekday = new Date(`${today}T12:00:00Z`).getUTCDay()
  const coming = comingWeekend(today)
  // The «coming» weekend on a Saturday starts today; the following one starts six days later.
  const friday = weekday === 6 ? addDays(today, 6) : addDays(coming.date, 7)
  return { date: friday, returnDate: addDays(friday, 2) }
}

/** Reads a weekend wish; null when the text names no weekend this rule decides. */
export function weekendFromWish(text: string, today: string): WeekendResult | null {
  const wish = text.toLowerCase()
  if (AFTER_NEXT.test(wish)) return null
  if (THIS.some(pattern => pattern.test(wish))) return { kind: 'dates', dates: comingWeekend(today) }
  if (!NEXT.some(pattern => pattern.test(wish))) return null
  const weekday = new Date(`${today}T12:00:00Z`).getUTCDay()
  // On a Sunday the current weekend is ending, so «next» clearly means the coming one.
  if (weekday === 0) return { kind: 'dates', dates: comingWeekend(today) }
  if (weekday === 5 || weekday === 6) return { kind: 'dates', dates: followingWeekend(today) }
  return { kind: 'choice', thisWeekend: comingWeekend(today), nextWeekend: followingWeekend(today) }
}
