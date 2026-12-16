import { NextRequest, NextResponse } from 'next/server'
import { travelpayoutsConfig } from '@/lib/affiliate'
import { cacheKey, readCache, writeCache } from '@/lib/provider-cache'
import { allowRequest, routeClient, RATE_LIMIT_MESSAGE } from '@/lib/rate-limit'
import { bestTimeMonths, cheapestPerDay, dailyPricesUrl, isBestTimeResult, MAX_NIGHTS, mergeDays, monthEnd, monthListUrl, type BestTimeResult } from '@/lib/best-time'
import type { FlexPrice } from '@/lib/flex-dates'

export const dynamic = 'force-dynamic'
const CODE = /^[A-Z]{3}$/
/** Cached Aviasales prices change slowly; one answer is kept for an hour per instance. */
const CACHE_MS = 60 * 60 * 1000
const CACHE_HEADER = 'public, s-maxage=3600, stale-while-revalidate=600'

// «Beste Reisezeit»: cheapest cached price per departure day for this and the next three months,
// from the free Aviasales cache (Travelpayouts). No SerpApi or RapidAPI quota is used.
async function travelpayouts(url: string, token: string): Promise<unknown> {
  const response = await fetch(url, { headers: { 'X-Access-Token': token, Accept: 'application/json' }, signal: AbortSignal.timeout(8000) })
  if (!response.ok) throw new Error(`Travelpayouts HTTP ${response.status}`)
  return response.json()
}

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams
  const origin = params.get('origin') ?? '', destination = params.get('destination') ?? ''
  const rawNights = params.get('nights')
  const nights = rawNights ? Number(rawNights) : null
  if (!CODE.test(origin) || !CODE.test(destination) || origin === destination) return NextResponse.json({ error: 'Zwei unterschiedliche IATA-Flughafencodes sind erforderlich.' }, { status: 400 })
  if (nights !== null && (!Number.isInteger(nights) || nights < 1 || nights > MAX_NIGHTS)) return NextResponse.json({ error: 'Die Reisedauer muss zwischen 1 und 30 Nächten liegen.' }, { status: 400 })

  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Zurich' })
  const months = bestTimeMonths(today)
  const range = { from: today, to: monthEnd(months[months.length - 1]), nights }
  const config = travelpayoutsConfig()
  if (!config?.token) {
    const empty: BestTimeResult = { configured: false, ...range, days: [] }
    return NextResponse.json(empty, { headers: { 'Cache-Control': 'no-store' } })
  }
  const key = cacheKey('best-time', { origin, destination, nights, today })
  const cached = readCache(key, isBestTimeResult)
  if (cached) return NextResponse.json(cached, { headers: { 'Cache-Control': CACHE_HEADER } })
  if (!allowRequest('provider', routeClient(req))) return NextResponse.json({ error: RATE_LIMIT_MESSAGE }, { status: 429 })

  const token = config.token, marker = config.marker
  const load = (urlFor: (month: string) => string) => Promise.allSettled(months.map(async month => cheapestPerDay(await travelpayouts(urlFor(month), token), origin, destination, nights, today, marker)))
  const collect = (results: PromiseSettledResult<FlexPrice[]>[]) => ({
    days: mergeDays(results.flatMap(result => result.status === 'fulfilled' ? [result.value] : [])),
    failed: results.filter(result => result.status === 'rejected').length,
  })

  let source = 'grouped', { days, failed } = collect(await load(month => dailyPricesUrl(origin, destination, month, nights)))
  // Day grouping gave nothing (or failed): try the plain month lists, same format as the flight search.
  if (!days.length) {
    const fallback = collect(await load(month => monthListUrl(origin, destination, month, nights)))
    if (fallback.days.length || fallback.failed < failed) { source = 'list'; days = fallback.days; failed = fallback.failed }
  }
  if (failed === months.length) {
    console.warn(`[best-time] ${origin}-${destination}: all months failed`)
    return NextResponse.json({ error: 'Die beste Reisezeit ist gerade nicht verfügbar.' }, { status: 502 })
  }
  if (failed) console.warn(`[best-time] ${failed} of ${months.length} months failed`)
  const result: BestTimeResult = { configured: true, ...range, days }
  console.info(`[best-time] ${origin}-${destination} ${nights === null ? 'one way' : `${nights} nights`}: ${days.length} days (${source})`)
  if (!failed) writeCache(key, result, Date.now(), CACHE_MS)
  return NextResponse.json(result, { headers: { 'Cache-Control': failed ? 'no-store' : CACHE_HEADER } })
}
