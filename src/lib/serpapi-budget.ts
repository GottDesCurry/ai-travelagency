// Spreads the SerpApi allowance (free plan: 250 searches a month) over the billing month, so a
// few busy hours after launch cannot use up Google Flights and Google Hotels for weeks.
// SerpApi's Account API is free and does not count toward the quota
// (serpapi.com/account-api). Field names from that page; not yet checked against the live API.
// If the account cannot be read, searches go ahead as before (no false «limit reached»).

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>
export type SerpApiUse = 'flights' | 'hotels'

export interface SerpApiAccount { searchesPerMonth: number; used: number; left: number; renewal: number | null }

// Head start above the even pace. Hotels (1 search) stop earlier than flights (1 search,
// 3 for a round trip), so the allowance that is left goes to flights first.
export const BURST: Record<SerpApiUse, number> = { flights: 40, hotels: 30 }
const CACHE_MS = 5 * 60 * 1000
const MONTH_MS = 30.4 * 24 * 60 * 60 * 1000

function count(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null
}

/** Reads the parts of an Account API answer that the budget needs; null if it does not fit. */
export function readAccount(data: unknown): SerpApiAccount | null {
  if (data === null || typeof data !== 'object') return null
  const item = data as Record<string, unknown>
  const searchesPerMonth = count(item.searches_per_month), used = count(item.this_month_usage), left = count(item.total_searches_left)
  if (searchesPerMonth === null || used === null || left === null || searchesPerMonth === 0) return null
  const renewalDate = typeof item.plan_renewal_date === 'string' ? Date.parse(`${item.plan_renewal_date}T00:00:00Z`) : NaN
  return { searchesPerMonth, used, left, renewal: Number.isFinite(renewalDate) ? renewalDate : null }
}

/** true while usage is within the even pace for this point of the billing month plus a head start. */
export function withinPace(account: SerpApiAccount, use: SerpApiUse, now = Date.now()): boolean {
  if (account.left <= 0) return false
  let end = account.renewal
  if (end === null || end <= now || end - now > MONTH_MS * 1.1) {
    const date = new Date(now)
    end = Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1)
  }
  const start = end - MONTH_MS
  const elapsed = Math.min(1, Math.max(0, (now - start) / MONTH_MS))
  return account.used < account.searchesPerMonth * elapsed + BURST[use]
}

let cached: { expires: number; account: SerpApiAccount | null } | null = null
export function clearSerpApiBudget(): void { cached = null }

async function account(key: string, fetchImpl: FetchLike, now: number): Promise<SerpApiAccount | null> {
  if (cached && cached.expires > now) return cached.account
  let result: SerpApiAccount | null = null
  try {
    const response = await fetchImpl(`https://serpapi.com/account.json?${new URLSearchParams({ api_key: key })}`, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(5000) })
    if (response.ok) result = readAccount(await response.json())
    else console.warn(`[serpapi-budget] account HTTP ${response.status}`)
  } catch {
    console.warn('[serpapi-budget] account not readable')
  }
  cached = { expires: now + CACHE_MS, account: result }
  return result
}

/** false when this use should skip SerpApi for now to keep the monthly allowance. */
export async function serpApiAllowed(key: string, use: SerpApiUse, fetchImpl: FetchLike = fetch, now = Date.now()): Promise<boolean> {
  const current = await account(key, fetchImpl, now)
  if (!current) return true
  const allowed = withinPace(current, use, now)
  if (!allowed) console.warn(`[serpapi-budget] ${use} paused: ${current.used}/${current.searchesPerMonth} used`)
  return allowed
}

/** Counts a search made by this instance, so the cached account does not lag five minutes behind. */
export function noteSerpApiSearches(searches: number): void {
  if (cached?.account) cached.account = { ...cached.account, used: cached.account.used + searches, left: Math.max(0, cached.account.left - searches) }
}
