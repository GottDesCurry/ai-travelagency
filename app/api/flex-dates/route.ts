import { NextRequest, NextResponse } from 'next/server'
import { safeReason } from '@/lib/provider-errors'
import { travelpayoutsConfig } from '@/lib/affiliate'
import { cacheKey, readCache, writeCache, PROVIDER_CACHE_HEADER } from '@/lib/provider-cache'
import { allowRequest, routeClient, RATE_LIMIT_MESSAGE } from '@/lib/rate-limit'
import { validateTravelDates } from '@/lib/trip-search'
import { daysBetween } from '@/lib/flight-calendar'
import { cheapestForDay, cheapestPerMonth, dayPricesUrl, flexWindow, isFlexDatesResult, monthPricesUrl, type FlexDatesResult, type FlexMonth, type FlexPrice } from '@/lib/flex-dates'

export const dynamic = 'force-dynamic'
const CODE = /^[A-Z]{3}$/

// Flexible dates (±3 days) and cheapest months from the free Aviasales cache (Travelpayouts).
// No SerpApi or RapidAPI quota is used. Without Travelpayouts the answer says `configured: false`.
async function travelpayouts(url: string, token: string): Promise<unknown> {
  const response = await fetch(url, { headers: { 'X-Access-Token': token, Accept: 'application/json' }, signal: AbortSignal.timeout(8000) })
  if (!response.ok) throw new Error(`Travelpayouts HTTP ${response.status}`)
  return response.json()
}

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams
  const origin = params.get('origin') ?? '', destination = params.get('destination') ?? '', date = params.get('date') ?? ''
  const returnDate = params.get('returnDate') || undefined
  if (!CODE.test(origin) || !CODE.test(destination) || origin === destination) return NextResponse.json({ error: 'Zwei unterschiedliche IATA-Flughafencodes sind erforderlich.' }, { status: 400 })
  const dateError = validateTravelDates(date, returnDate)
  if (dateError) return NextResponse.json({ error: dateError }, { status: 400 })
  const config = travelpayoutsConfig()
  if (!config?.token) {
    const empty: FlexDatesResult = { configured: false, days: [], months: [], roundTripMonths: false }
    return NextResponse.json(empty, { headers: { 'Cache-Control': 'no-store' } })
  }
  const key = cacheKey('flex-dates', { origin, destination, date, returnDate })
  const cached = readCache(key, isFlexDatesResult)
  if (cached) return NextResponse.json(cached, { headers: { 'Cache-Control': PROVIDER_CACHE_HEADER } })
  if (!allowRequest('provider', routeClient(req))) return NextResponse.json({ error: RATE_LIMIT_MESSAGE }, { status: 429 })

  const token = config.token, marker = config.marker
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Zurich' })
  const nights = returnDate ? daysBetween(date, returnDate) : null
  const window = flexWindow(date, returnDate, today)
  const dayResults = await Promise.allSettled(window.map(async item => cheapestForDay(await travelpayouts(dayPricesUrl(origin, destination, item.date, item.returnDate), token), origin, destination, item.date, item.returnDate, marker)))
  const days = dayResults.flatMap(result => result.status === 'fulfilled' && result.value ? [result.value] : [])
  const failedDays = dayResults.filter(result => result.status === 'rejected').length

  let months: FlexMonth[] = [], roundTripMonths = nights !== null, monthsFailed = false
  try {
    months = cheapestPerMonth(await travelpayouts(monthPricesUrl(origin, destination, nights), token), origin, destination, nights, today, marker)
    // No round trip of this length in the cache: show the cheapest outbound flight per month instead (labelled so).
    if (!months.length && nights !== null) {
      months = cheapestPerMonth(await travelpayouts(monthPricesUrl(origin, destination, null), token), origin, destination, null, today, marker)
      roundTripMonths = false
    }
  } catch (error) {
    monthsFailed = true
    console.warn(`[flex-dates] months failed: ${safeReason(error)}`)
  }
  if (failedDays) console.warn(`[flex-dates] ${failedDays} of ${window.length} days failed`)
  if (failedDays === window.length && monthsFailed) return NextResponse.json({ error: 'Der Preiskalender ist gerade nicht verfügbar.' }, { status: 502 })

  const result: FlexDatesResult = { configured: true, days: days.sort((a: FlexPrice, b: FlexPrice) => a.date.localeCompare(b.date)), months, roundTripMonths }
  console.info(`[flex-dates] ${origin}-${destination}: ${days.length} days, ${months.length} months (${roundTripMonths ? 'round trip' : 'one way'})`)
  if (!failedDays && !monthsFailed) writeCache(key, result)
  return NextResponse.json(result, { headers: { 'Cache-Control': failedDays || monthsFailed ? 'no-store' : PROVIDER_CACHE_HEADER } })
}
