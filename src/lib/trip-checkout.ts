import { httpsBookingLink, linkHost } from './flight-offers'
import type { Favorite } from './favorites'
import type { MyTrip } from './my-trip'

// «Alles buchen»: one checklist for every part of «Meine Reise». We take no payment; each part is
// booked and paid on the provider's page. The traveller ticks off what they have booked, and the
// list shows how much (laut Anbieter) is still open. Kept only in this browser.
export const BOOKED_KEY = 'book-repeat:booked:v1'

export interface CheckoutStep {
  key: string
  part: 'flight' | 'hotel'
  label: string
  title: string
  detail: string
  price: number | null
  currency: string
  link?: string
  host: string
}

export function checkoutSteps(trip: MyTrip): CheckoutStep[] {
  const parts: Array<['flight' | 'hotel', string, Favorite | undefined]> = [['flight', 'Flug', trip.flight], ['hotel', 'Hotel', trip.hotel]]
  return parts.flatMap(([part, label, item]) => {
    if (!item) return []
    const link = httpsBookingLink(item.link)
    return [{ key: item.key, part, label, title: item.title, detail: item.detail, price: item.price, currency: item.currency, ...(link ? { link } : {}), host: link ? linkHost(link) : '' }]
  })
}

export type BookedState = Record<string, string>

export function decodeBooked(raw: string | null): BookedState {
  if (!raw || raw.length > 20000) return {}
  try {
    const value: unknown = JSON.parse(raw)
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
    const result: BookedState = {}
    for (const [key, at] of Object.entries(value).slice(0, 50)) {
      if (/^(flight|hotel|activity):.{1,200}$/.test(key) && typeof at === 'string' && Number.isFinite(Date.parse(at))) result[key] = at
    }
    return result
  } catch { return {} }
}

/** Only keys of the current trip are kept, so an old trip's ticks never carry over. */
export function encodeBooked(state: BookedState, steps: CheckoutStep[]): string {
  const keys = new Set(steps.map(step => step.key))
  return JSON.stringify(Object.fromEntries(Object.entries(state).filter(([key]) => keys.has(key))))
}

export interface CheckoutSummary {
  booked: number
  count: number
  /** Sum of all prices, only when every part has a price in the same currency. */
  total: { amount: number; currency: string } | null
  /** Price of the parts not yet ticked off, same rule as total. */
  open: { amount: number; currency: string } | null
}

const round = (value: number) => Math.round(value * 100) / 100

export function checkoutSummary(steps: CheckoutStep[], booked: BookedState): CheckoutSummary {
  const currencies = new Set(steps.map(step => step.currency))
  const priced = steps.length > 0 && steps.every(step => step.price !== null) && currencies.size === 1
  const currency = steps[0]?.currency ?? ''
  const sum = (list: CheckoutStep[]) => round(list.reduce((total, step) => total + (step.price ?? 0), 0))
  const open = steps.filter(step => !booked[step.key])
  return {
    booked: steps.length - open.length,
    count: steps.length,
    total: priced ? { amount: sum(steps), currency } : null,
    open: priced ? { amount: sum(open), currency } : null,
  }
}
