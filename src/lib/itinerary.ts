import { record } from './flight-offers'
import { validateTravelDates } from './trip-search'

// KI-Tagesplan (ported from the former PR #1). The AI only writes suggestions; it never gets
// or returns prices, availability or links, and the output is validated before display.
export const INTERESTS = ['Kultur', 'Essen', 'Natur', 'Strand', 'Nachtleben', 'Shopping', 'Familie', 'Sport'] as const
export type Interest = typeof INTERESTS[number]
export interface PlanRequest { destination: string; date: string; returnDate: string; people: number; interests: Interest[]; days: number }
export interface PlanDay { day: number; title: string; morning: string; afternoon: string; evening: string }
export interface Itinerary { summary: string; days: PlanDay[]; tips: string[] }
export const MAX_PLAN_DAYS = 14

export function validatePlanRequest(value: unknown): { ok: true; trip: PlanRequest } | { ok: false; error: string } {
  const input = record(value)
  const dateError = validateTravelDates(input.date, input.returnDate, true)
  if (dateError) return { ok: false, error: dateError }
  const date = String(input.date), returnDate = String(input.returnDate)
  const days = planDays(date, returnDate)
  if (days > MAX_PLAN_DAYS) return { ok: false, error: `Der Tagesplan unterstützt Reisen bis ${MAX_PLAN_DAYS} Tage.` }
  if (typeof input.destination !== 'string' || !input.destination.trim() || input.destination.length > 100) return { ok: false, error: 'Bitte ein Reiseziel eingeben.' }
  const people = input.people
  if (typeof people !== 'number' || !Number.isInteger(people) || people < 1 || people > 9) return { ok: false, error: 'Bitte 1–9 Personen angeben.' }
  const interests = Array.isArray(input.interests) ? INTERESTS.filter(item => (input.interests as unknown[]).includes(item)) : []
  return { ok: true, trip: { destination: input.destination.trim(), date, returnDate, people, interests, days } }
}

const text = (value: unknown, max = 600): value is string => typeof value === 'string' && value.trim().length > 0 && value.length <= max
// Links are not allowed in suggestions: nothing in the plan may look like a booking.
const noLink = (value: string) => !/https?:\/\/|www\./i.test(value)

export function readItinerary(value: unknown, expectedDays: number): Itinerary | null {
  const input = record(value)
  if (!text(input.summary, 800) || !Array.isArray(input.days) || input.days.length !== expectedDays || !Array.isArray(input.tips) || input.tips.length > 6) return null
  const days: PlanDay[] = []
  for (let index = 0; index < input.days.length; index++) {
    const day = record(input.days[index])
    if (day.day !== index + 1 || !text(day.title, 120) || !text(day.morning) || !text(day.afternoon) || !text(day.evening)) return null
    days.push({ day: index + 1, title: day.title, morning: day.morning, afternoon: day.afternoon, evening: day.evening })
  }
  const tips = input.tips.filter((tip): tip is string => text(tip, 300))
  if (tips.length !== input.tips.length) return null
  const all = [input.summary, ...tips, ...days.flatMap(day => [day.title, day.morning, day.afternoon, day.evening])]
  if (!all.every(noLink)) return null
  return { summary: input.summary, days, tips }
}

/** Number of plan days for a stay, counting arrival and departure day. */
export function planDays(date: string, returnDate: string): number {
  return Math.round((Date.parse(returnDate) - Date.parse(date)) / 86400000) + 1
}

export function isItinerary(value: unknown, expectedDays: number): value is Itinerary {
  return readItinerary(value, expectedDays) !== null
}
