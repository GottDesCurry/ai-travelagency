import { record } from './flight-offers'

// KI-Reiseberater: the AI only suggests destinations from our own airport list and explains
// why they fit the wish. It never returns prices, dates, offers or links; real prices come
// afterwards from a normal provider request that the traveller starts per destination.
export interface AdvisorRequest { wish: string; origin: string | null }
export interface AdvisorSuggestion { code: string; city: string; country: string; reason: string }
export interface Advice { intro: string; budget: number | null; month: number | null; suggestions: AdvisorSuggestion[] }
export interface Destination { code: string; city: string; country: string }
export const MAX_SUGGESTIONS = 5

export function validateAdvisorRequest(value: unknown): { ok: true; request: AdvisorRequest } | { ok: false; error: string } {
  const input = record(value)
  const wish = typeof input.wish === 'string' ? input.wish.trim() : ''
  if (wish.length < 3 || wish.length > 500) return { ok: false, error: 'Bitte deinen Reisewunsch in 3 bis 500 Zeichen beschreiben.' }
  const origin = typeof input.origin === 'string' && /^[A-Z]{3}$/.test(input.origin) ? input.origin : null
  return { ok: true, request: { wish, origin } }
}

const text = (value: unknown, max: number): value is string => typeof value === 'string' && value.trim().length > 0 && value.length <= max && !/https?:\/\/|www\./i.test(value)
// Prices belong to providers: a suggestion that names an amount is rejected, not shown.
const noPrice = (value: string) => !/(CHF|EUR|USD|€|\$|Fr\.)\s?\d|\d\s?(CHF|EUR|USD|€|Franken|Euro)/i.test(value)

/** Keeps only suggestions for known destinations (not the origin), without prices or links. Null when nothing usable remains. */
export function readAdvice(value: unknown, destinations: Destination[], origin: string | null): Advice | null {
  const input = record(value)
  if (!text(input.intro, 400) || !noPrice(input.intro) || !Array.isArray(input.suggestions)) return null
  const known = new Map(destinations.map(item => [item.code, item]))
  const seen = new Set<string>()
  const suggestions: AdvisorSuggestion[] = []
  for (const raw of input.suggestions) {
    const item = record(raw), code = typeof item.code === 'string' ? item.code.toUpperCase() : ''
    const place = known.get(code)
    if (!place || code === origin || seen.has(code) || !text(item.reason, 300) || !noPrice(item.reason)) continue
    seen.add(code); suggestions.push({ code, city: place.city, country: place.country, reason: item.reason.trim() })
    if (suggestions.length === MAX_SUGGESTIONS) break
  }
  if (!suggestions.length) return null
  const budget = typeof input.budget === 'number' && Number.isFinite(input.budget) && input.budget > 0 && input.budget < 100000 ? Math.round(input.budget) : null
  const month = typeof input.month === 'number' && Number.isInteger(input.month) && input.month >= 1 && input.month <= 12 ? input.month : null
  return { intro: input.intro.trim(), budget, month, suggestions }
}
export function isAdvice(value: unknown): value is Advice {
  const a = record(value)
  if (!Array.isArray(a.suggestions)) return false
  const destinations = a.suggestions.map(record).flatMap(s => typeof s.code === 'string' && typeof s.city === 'string' && typeof s.country === 'string' ? [{ code: s.code, city: s.city, country: s.country }] : [])
  const read = readAdvice(a, destinations, null)
  return !!read && read.suggestions.length === a.suggestions.length && read.budget === (a.budget ?? null) && read.month === (a.month ?? null)
}
