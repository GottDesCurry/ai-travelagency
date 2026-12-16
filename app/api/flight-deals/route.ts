import { NextRequest, NextResponse } from 'next/server'
import { safeReason } from '@/lib/provider-errors'
import { aviasalesSearchLink, travelpayoutsConfig, type AviasalesQuery } from '@/lib/affiliate'
import { fetchCachedPrices, type CachedFlightPrice } from '@/lib/travelpayouts'
import { cacheKey, readCache, writeCache, PROVIDER_CACHE_HEADER } from '@/lib/provider-cache'
import { allowRequest, routeClient, RATE_LIMIT_MESSAGE } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'
const isPrices = (value: unknown): value is CachedFlightPrice[] => Array.isArray(value)

// Aviasales prices from the Travelpayouts cache (found by other travellers in the last 7 days)
// plus a tracked Aviasales search link. Empty when Travelpayouts is not set up.
export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams
  const query: AviasalesQuery = { origin: params.get('origin') ?? '', destination: params.get('destination') ?? '', date: params.get('date') ?? '', ...(params.get('returnDate') ? { returnDate: params.get('returnDate') ?? '' } : {}), adults: Number(params.get('adults') ?? '1') }
  if (!aviasalesSearchLink(query) || query.origin === query.destination) return NextResponse.json({ error: 'Ungültige Suche.' }, { status: 400 })
  const config = travelpayoutsConfig()
  if (!config) return NextResponse.json({ configured: false, deals: [] }, { headers: { 'Cache-Control': 'no-store' } })
  const searchLink = aviasalesSearchLink(query, config.marker)
  if (!config.token) return NextResponse.json({ configured: true, deals: [], searchLink })
  const key = cacheKey('aviasales', { ...query })
  let deals = readCache(key, isPrices)
  if (!deals) {
    if (!allowRequest('provider', routeClient(req))) return NextResponse.json({ error: RATE_LIMIT_MESSAGE }, { status: 429 })
    try { deals = await fetchCachedPrices(query, config); writeCache(key, deals); console.info(`[aviasales-prices] ${deals.length} prices for ${query.origin}-${query.destination}`) }
    catch (error) { console.warn(`[aviasales-prices] request failed: ${safeReason(error)}`); return NextResponse.json({ configured: true, deals: [], searchLink }) }
  }
  return NextResponse.json({ configured: true, deals, searchLink }, { headers: { 'Cache-Control': PROVIDER_CACHE_HEADER } })
}
