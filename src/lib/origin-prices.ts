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

export async function loadOriginPrices(origin: string, months: string[], token: string, client: string, scope: string, fetchImpl: FetchLike = fetch): Promise<OriginPrices> {
  const payloads: unknown[] = []
  let failed = 0
  for (const month of months) {
    const key = cacheKey('explore-origin', { origin, month })
    let payload = readCache(key, isPayload)
    if (!payload) {
      if (!allowRequest('provider', client)) return { payloads, failed, limited: true }
      try {
        const response = await fetchImpl(originPricesUrl(origin, month), { headers: { 'X-Access-Token': token, Accept: 'application/json' }, signal: AbortSignal.timeout(8000) })
        if (!response.ok) throw new Error(`Travelpayouts HTTP ${response.status}`)
        payload = await response.json() as object
        writeCache(key, payload)
      } catch (error) { failed++; console.warn(`[${scope}] prices failed for ${origin} ${month}: ${safeReason(error)}`); continue }
    }
    payloads.push(payload)
  }
  return { payloads, failed, limited: false }
}
