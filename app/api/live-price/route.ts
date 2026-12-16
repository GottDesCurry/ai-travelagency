import { NextRequest, NextResponse } from 'next/server'
import { unstable_cache } from 'next/cache'
import { aviasalesSearchLink, travelpayoutsConfig } from '@/lib/affiliate'
import { fetchLivePrice, type LivePrice, type LivePriceAnswer } from '@/lib/live-price'
import { safeReason } from '@/lib/provider-errors'
import { allowRequest, routeClient, RATE_LIMIT_MESSAGE } from '@/lib/rate-limit'
import { serpApiKey } from '@/lib/serpapi'
import { noteSerpApiSearches, serpApiAllowed } from '@/lib/serpapi-budget'
import { validateTravelDates } from '@/lib/trip-search'

export const dynamic = 'force-dynamic'
const CODE = /^[A-Z]{3}$/
const THREE_HOURS = 3 * 60 * 60

class BudgetPaused extends Error {}

// Shared by all server instances (Vercel data cache): a route and day is asked at most once in
// three hours. Errors and a paused allowance are not cached, so the next visitor tries again.
const livePrice = unstable_cache(async (origin: string, destination: string, date: string, returnDate: string): Promise<LivePrice> => {
  const key = serpApiKey()
  if (!key || !await serpApiAllowed(key, 'flights')) throw new BudgetPaused()
  noteSerpApiSearches(1)
  const result = await fetchLivePrice(key, { origin, destination, date, ...(returnDate ? { returnDate } : {}), adults: 1 }, undefined, undefined, () => noteSerpApiSearches(1))
  console.info(`[live-price] ${origin}-${destination} ${date}${returnDate ? `/${returnDate}` : ''}: ${result.status === 'live' ? `${result.currency} ${result.price}` : 'no flight'}`)
  return result
}, ['live-price-v1'], { revalidate: THREE_HOURS })

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams
  const origin = params.get('origin') ?? '', destination = params.get('destination') ?? '', date = params.get('date') ?? ''
  const returnDate = params.get('returnDate') || ''
  if (!CODE.test(origin) || !CODE.test(destination) || origin === destination) return NextResponse.json({ error: 'Zwei unterschiedliche IATA-Flughafencodes sind erforderlich.' }, { status: 400 })
  const dateError = validateTravelDates(date, returnDate || undefined)
  if (dateError) return NextResponse.json({ error: dateError }, { status: 400 })
  if (!allowRequest('provider', routeClient(req))) return NextResponse.json({ error: RATE_LIMIT_MESSAGE }, { status: 429 })
  const marker = travelpayoutsConfig()?.marker
  const fallback = aviasalesSearchLink({ origin, destination, date, ...(returnDate ? { returnDate } : {}), adults: 1 }, marker)
  const extra = fallback ? { fallback } : {}
  let answer: LivePriceAnswer
  try { answer = { ...await livePrice(origin, destination, date, returnDate), ...extra } }
  catch (error) {
    if (!(error instanceof BudgetPaused)) console.warn(`[live-price] failed ${origin}-${destination}: ${safeReason(error)}`)
    answer = { status: 'unavailable', ...extra }
  }
  return NextResponse.json(answer, { headers: { 'Cache-Control': 'no-store' } })
}
