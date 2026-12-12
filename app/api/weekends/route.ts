import { NextRequest, NextResponse } from 'next/server'
import { travelpayoutsConfig } from '@/lib/affiliate'
import { airports } from '@/lib/city-lookup'
import { loadOriginPrices } from '@/lib/origin-prices'
import { safeReason } from '@/lib/provider-errors'
import { PROVIDER_CACHE_HEADER } from '@/lib/provider-cache'
import { routeClient, RATE_LIMIT_MESSAGE } from '@/lib/rate-limit'
import { readWeekendRequest, upcomingWeekends, weekendMonths, weekendTrips, type WeekendResult } from '@/lib/weekends'

export const dynamic = 'force-dynamic'
const DESTINATIONS = airports.map(({ code, city, country }) => ({ code, city, country }))
const UNAVAILABLE = 'Die Preise sind gerade nicht erreichbar. Bitte später nochmals versuchen.'

// «Wochenend-Trips»: cheapest cached Fri/Sat → Sun/Mon round trips from one origin over the
// next weekends (Aviasales, free). Same cached origin price lists as /api/explore.
export async function GET(req: NextRequest) {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Zurich' })
  const input = readWeekendRequest(req.nextUrl.searchParams, today)
  if (!input.ok) return NextResponse.json({ error: 'Ungültige Anfrage.' }, { status: 400 })
  const { origin, weekend, budget } = input.request
  const weekends = upcomingWeekends(today)
  const chosen = weekend === 'all' ? weekends : [weekend]
  const empty: WeekendResult = { configured: false, origin, weekends, weekend, budget, trips: [], aboveBudget: 0 }
  const config = travelpayoutsConfig()
  if (!config?.token) return NextResponse.json(empty, { headers: { 'Cache-Control': 'no-store' } })
  const months = weekendMonths(chosen)
  const { payloads, failed, limited } = await loadOriginPrices(origin, months, config.token, routeClient(req), 'weekends')
  if (limited) return NextResponse.json({ error: RATE_LIMIT_MESSAGE }, { status: 429 })
  if (!payloads.length) return NextResponse.json({ error: UNAVAILABLE }, { status: 503 })
  let found
  try { found = weekendTrips(payloads, origin, chosen, today, config.marker, DESTINATIONS, budget) }
  catch (error) { console.warn(`[weekends] prices unreadable: ${safeReason(error)}`); return NextResponse.json({ error: UNAVAILABLE }, { status: 503 }) }
  console.info(`[weekends] ${origin} ${weekend} ${months.join(',')}: ${found.trips.length} trips, ${found.aboveBudget} above budget, ${failed} months failed`)
  const result: WeekendResult = { configured: true, origin, weekends, weekend, budget, ...found }
  return NextResponse.json(result, { headers: { 'Cache-Control': PROVIDER_CACHE_HEADER } })
}
