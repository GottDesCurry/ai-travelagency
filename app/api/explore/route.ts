import { NextRequest, NextResponse } from 'next/server'
import { travelpayoutsConfig } from '@/lib/affiliate'
import { airports } from '@/lib/city-lookup'
import { exploreDestinations, exploreMonths, readExploreRequest, type ExploreResult } from '@/lib/explore'
import { loadOriginPrices } from '@/lib/origin-prices'
import { safeReason } from '@/lib/provider-errors'
import { PROVIDER_CACHE_HEADER } from '@/lib/provider-cache'
import { routeClient, RATE_LIMIT_MESSAGE } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'
const DESTINATIONS = airports.map(({ code, city, country }) => ({ code, city, country }))

// «Reiseziele für dein Budget»: cheapest cached round trips from one origin (Aviasales, free).
// One request per month (at most three), each cached for the provider cache time.
export async function GET(req: NextRequest) {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Zurich' })
  const input = readExploreRequest(req.nextUrl.searchParams, today)
  if (!input.ok) return NextResponse.json({ error: 'Ungültige Anfrage.' }, { status: 400 })
  const { origin, nights, budget } = input.request
  const months = exploreMonths(input.request.month, today)
  const empty: ExploreResult = { configured: false, origin, months, nights, budget, destinations: [], aboveBudget: 0 }
  const config = travelpayoutsConfig()
  if (!config?.token) return NextResponse.json(empty, { headers: { 'Cache-Control': 'no-store' } })
  const { payloads, failed, limited } = await loadOriginPrices(origin, months, config.token, routeClient(req), 'explore')
  if (limited) return NextResponse.json({ error: RATE_LIMIT_MESSAGE }, { status: 429 })
  if (!payloads.length) return NextResponse.json({ error: 'Die Preise sind gerade nicht erreichbar. Bitte später nochmals versuchen.' }, { status: 503 })
  let found
  try { found = exploreDestinations(payloads, origin, nights, today, config.marker, DESTINATIONS, budget) }
  catch (error) { console.warn(`[explore] prices unreadable: ${safeReason(error)}`); return NextResponse.json({ error: 'Die Preise sind gerade nicht erreichbar. Bitte später nochmals versuchen.' }, { status: 503 }) }
  console.info(`[explore] ${origin} ${months.join(',')} ${nights}n: ${found.destinations.length} destinations, ${found.aboveBudget} above budget, ${failed} months failed`)
  const result: ExploreResult = { configured: true, origin, months, nights, budget, ...found }
  return NextResponse.json(result, { headers: { 'Cache-Control': PROVIDER_CACHE_HEADER } })
}
