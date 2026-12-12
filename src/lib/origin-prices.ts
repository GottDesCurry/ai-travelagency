import { originPricesUrl } from './trip-fallback'
import { safeReason } from './provider-errors'
import { cacheKey, readCache, writeCache } from './provider-cache'
import { allowRequest } from './rate-limit'

// Origin price lists (Aviasales Data API, free): one call per origin and month, kept in the
// provider cache. Shared by «Reiseziele» (/api/explore) and «Wochenend-Trips» (/api/weekends),
// so both pages read the same cached list without calling Aviasales twice.
const isPayload = (value: unknown): value is object => !!value && typeof value === 'object'
type FetchLike = (input: string, init?: RequestInit) => Promise<Response>

export interface OriginPrices { payloads: unknown[]; failed: number; limited: boolean }

/**
 * A month to look up: «YYYY-MM» (out and back in that month, the list /reiseziele uses), or
 * «YYYY-MM>YYYY-MM» (out in the first, back in the second month, for weekends over a month end).
 */
export type MonthSpan = string
const splitSpan = (span: MonthSpan): [string, string] => {
  const [month, returnMonth = month] = span.split('>')
  return [month, returnMonth]
}

export async function loadOriginPrices(origin: string, months: MonthSpan[], token: string, client: string, scope: string, fetchImpl: FetchLike = fetch): Promise<OriginPrices> {
  const payloads: unknown[] = []
  let failed = 0
  for (const span of months) {
    const [month, returnMonth] = splitSpan(span)
    // Same key as before for one month, so the cache stays shared with /reiseziele.
    const key = cacheKey('explore-origin', returnMonth === month ? { origin, month } : { origin, month, returnMonth })
    let payload = readCache(key, isPayload)
    if (!payload) {
      if (!allowRequest('provider', client)) return { payloads, failed, limited: true }
      try {
        const response = await fetchImpl(originPricesUrl(origin, month, 'chf', returnMonth), { headers: { 'X-Access-Token': token, Accept: 'application/json' }, signal: AbortSignal.timeout(8000) })
        if (!response.ok) throw new Error(`Travelpayouts HTTP ${response.status}`)
        payload = await response.json() as object
        writeCache(key, payload)
      } catch (error) { failed++; console.warn(`[${scope}] prices failed for ${origin} ${span}: ${safeReason(error)}`); continue }
    }
    payloads.push(payload)
  }
  return { payloads, failed, limited: false }
}
