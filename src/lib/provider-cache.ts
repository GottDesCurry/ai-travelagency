// Small in-memory cache for successful provider searches, so the same search within a few
// minutes does not use RapidAPI quota again. Per server instance; the CDN header below
// lets Vercel's edge cache identical GET requests across instances as well.
const TTL_MS = 15 * 60 * 1000
/** AI texts (day plan, destination advice) do not change with prices, so they are kept longer. */
export const AI_CACHE_MS = 6 * 60 * 60 * 1000
const MAX_ENTRIES = 200
const store = new Map<string, { expires: number; value: unknown }>()

export const PROVIDER_CACHE_HEADER = 'public, s-maxage=900, stale-while-revalidate=300'

export function cacheKey(scope: string, parts: Record<string, unknown>): string {
  return `${scope}:${Object.keys(parts).sort().map(key => `${key}=${String(parts[key] ?? '')}`).join('&')}`
}
export function readCache<T>(key: string, isValid: (value: unknown) => value is T, now = Date.now()): T | undefined {
  const hit = store.get(key)
  if (!hit) return undefined
  if (hit.expires <= now) { store.delete(key); return undefined }
  return isValid(hit.value) ? hit.value : undefined
}
export function writeCache(key: string, value: unknown, now = Date.now(), ttlMs = TTL_MS): void {
  if (store.size >= MAX_ENTRIES) { const oldest = store.keys().next().value; if (oldest !== undefined) store.delete(oldest) }
  store.set(key, { expires: now + ttlMs, value })
}
export function clearProviderCache(): void { store.clear() }
