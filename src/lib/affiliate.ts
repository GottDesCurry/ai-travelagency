// Affiliate partners (operator approval 2026-12-08, «Stufe 1»): Travelpayouts (Aviasales flight
// prices, partner links for brands such as Booking.com) and Viator (activities). They only add
// tracking to links that lead to the partner's own page; price and booking stay with the partner.
// Without the environment variables everything falls back to the plain provider links.
type Env = Record<string, string | undefined>

export interface TravelpayoutsConfig { marker: string; token: string | null; trs: string | null }
export interface PartnerStatus { flightPrices: boolean; links: boolean; activities: boolean }

const MARKER = /^\d{3,12}$/
const TRS = /^\d{2,12}$/
const TOKEN = /^[A-Za-z0-9]{16,64}$/
const VIATOR_KEY = /^[A-Za-z0-9-]{16,80}$/

export function travelpayoutsConfig(env: Env = process.env): TravelpayoutsConfig | null {
  const marker = env.TRAVELPAYOUTS_MARKER?.trim()
  if (!marker || !MARKER.test(marker)) return null
  const token = env.TRAVELPAYOUTS_TOKEN?.trim(), trs = env.TRAVELPAYOUTS_TRS?.trim()
  return { marker, token: token && TOKEN.test(token) ? token : null, trs: trs && TRS.test(trs) ? trs : null }
}

export function viatorApiKey(env: Env = process.env): string | null {
  const key = env.VIATOR_API_KEY?.trim()
  return key && VIATOR_KEY.test(key) ? key : null
}

/**
 * Travelpayouts «Drive» script (required by Travelpayouts onboarding, turns travel links into
 * partner links in the browser). Drive belongs to the project, so its URL is built from the
 * project id TRAVELPAYOUTS_TRS (base64 file name + t=id), never from free text. Only with
 * TRAVELPAYOUTS_DRIVE=on.
 */
export function travelpayoutsDriveScript(env: Env = process.env): string | null {
  if (env.TRAVELPAYOUTS_DRIVE?.trim().toLowerCase() !== 'on') return null
  const trs = env.TRAVELPAYOUTS_TRS?.trim()
  if (!trs || !TRS.test(trs)) return null
  return `https://tpembars.com/${Buffer.from(trs).toString('base64').replace(/=+$/, '')}.js?t=${trs}`
}

/** Which partner features are switched on. Never exposes key values. */
export function partnerStatus(env: Env = process.env): PartnerStatus {
  const tp = travelpayoutsConfig(env)
  return { flightPrices: Boolean(tp?.token), links: Boolean(tp?.token && tp.trs), activities: Boolean(viatorApiKey(env)) }
}
export function isPartnerStatus(value: unknown): value is PartnerStatus {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return typeof item.flightPrices === 'boolean' && typeof item.links === 'boolean' && typeof item.activities === 'boolean'
}

// Sites our partner redirect (/api/go) may lead to. Anything else is refused (no open redirect).
// Travel extras (operator approval 2026-12-09): car rental, airport transfer, eSIM, sight tickets, luggage storage, flight delay compensation.
// Go City city passes: program joined by the operator on Travelpayouts (2026-12-16).
export const EXTRA_SITES: readonly string[] = ['economybookings.com', 'kiwitaxi.com', 'airalo.com', 'tiqets.com', 'gocity.com', 'radicalstorage.com', 'airhelp.com']
export const PARTNER_SITES: readonly string[] = ['booking.com', 'aviasales.com', 'viator.com', ...EXTRA_SITES]
// Brands that Travelpayouts converts into partner links through its link API. Each brand must be
// joined in the Travelpayouts project; otherwise the API refuses it and the plain link is used.
export const TRAVELPAYOUTS_BRANDS: readonly string[] = ['booking.com', ...EXTRA_SITES]

function matchHost(host: string, bases: readonly string[]): string | null {
  return bases.find(base => host === base || host.endsWith(`.${base}`)) ?? null
}
/** The partner site of an https link, or null when the link is not one of ours to forward. */
export function partnerSite(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 8192) return null
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return null
    return matchHost(url.hostname, PARTNER_SITES)
  } catch { return null }
}

/** Link through our redirect, so the partner tracking is added server-side; other links stay as they are. */
export function partnerRedirect(link: string): string {
  return partnerSite(link) ? `/api/go?u=${encodeURIComponent(link)}` : link
}

export function withMarker(link: string, marker: string): string {
  const url = new URL(link)
  url.searchParams.set('marker', marker)
  return url.href
}

// Cached Aviasales prices (Travelpayouts Data API) carry the day a traveller found them in the
// link («search_date=DDMMYYYY»). The docs speak of 48 hours, but live links were up to 7 days
// old (checked 2026-12-15). Older prices are dropped; the day is shown next to the price.
export const MAX_CACHED_PRICE_AGE_DAYS = 7
const AVIASALES_ORIGIN = 'https://www.aviasales.com'
const zurichToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Zurich' })

/** Day (YYYY-MM-DD) a cached Aviasales price was found, read from its link; null when unknown. */
export function aviasalesFoundDay(link: string): string | null {
  let value: string | null
  try { value = new URL(link, AVIASALES_ORIGIN).searchParams.get('search_date') } catch { return null }
  const match = value ? /^(\d{2})(\d{2})(\d{4})$/.exec(value) : null
  if (!match) return null
  const iso = `${match[3]}-${match[2]}-${match[1]}`
  const parsed = new Date(`${iso}T00:00:00Z`)
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === iso ? iso : null
}

/** «9. Dezember» etc.: the found day for the page language. */
export const foundDayLabel = (day: string, locale: string): string => new Date(`${day}T12:00:00Z`).toLocaleDateString(locale, { day: 'numeric', month: 'long', timeZone: 'UTC' })

/** Whole days between the day a price was found and `today` (both YYYY-MM-DD). */
export function cachedPriceAgeDays(foundDay: string, today: string): number {
  return Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${foundDay}T00:00:00Z`)) / 86400000)
}

/**
 * Link of a cached Aviasales price (a path like «/search/ZRH1101BCN1?…»), with our marker.
 * Null when it is not an Aviasales path, or when the price was found more than
 * MAX_CACHED_PRICE_AGE_DAYS days ago (then it is not shown at all). Unknown day: kept.
 */
export function cachedAviasalesLink(path: unknown, marker: string, today: string = zurichToday()): string | null {
  if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//')) return null
  let url: URL
  try { url = new URL(path, AVIASALES_ORIGIN) } catch { return null }
  if (url.origin !== AVIASALES_ORIGIN) return null
  const found = aviasalesFoundDay(url.href)
  if (found && cachedPriceAgeDays(found, today) > MAX_CACHED_PRICE_AGE_DAYS) return null
  return withMarker(url.href, marker)
}

const ddmm = (date: string) => `${date.slice(8, 10)}${date.slice(5, 7)}`
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
export interface AviasalesQuery { origin: string; destination: string; date: string; returnDate?: string; adults: number }

/** Aviasales search page, e.g. ZRH1003BER14031 = ZRH 10.03 → BER, back 14.03, 1 adult. */
export function aviasalesSearchLink(query: AviasalesQuery, marker?: string): string | undefined {
  const { origin, destination, date, returnDate, adults } = query
  if (!/^[A-Z]{3}$/.test(origin) || !/^[A-Z]{3}$/.test(destination) || !ISO_DATE.test(date)) return undefined
  if (returnDate && !ISO_DATE.test(returnDate)) return undefined
  if (!Number.isInteger(adults) || adults < 1 || adults > 9) return undefined
  const link = `https://www.aviasales.com/search/${origin}${ddmm(date)}${destination}${returnDate ? ddmm(returnDate) : ''}${adults}`
  return marker ? withMarker(link, marker) : link
}
