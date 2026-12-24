import { NextRequest, NextResponse } from 'next/server'
import { safeReason } from '@/lib/provider-errors'
import { viatorApiKey } from '@/lib/affiliate'
import { searchTours, isTour, type Tour } from '@/lib/viator'
import { isLocale } from '@/lib/i18n'
import { cacheKey, readCache, writeCache, PROVIDER_CACHE_HEADER } from '@/lib/provider-cache'
import { allowRequest, routeClient, RATE_LIMIT_MESSAGE } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'
const isTours = (value: unknown): value is Tour[] => Array.isArray(value) && value.every(isTour)
const DATE = /^\d{4}-\d{2}-\d{2}$/

// Activities from Viator (affiliate). Empty when VIATOR_API_KEY is not set.
export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams
  const city = (params.get('city') ?? '').trim(), iata = params.get('iata') ?? '', start = params.get('start') ?? '', end = params.get('end') ?? '', lang = params.get('lang')
  if (!city || city.length > 80 || (iata && !/^[A-Z]{3}$/.test(iata)) || (start && !DATE.test(start)) || (end && !DATE.test(end))) return NextResponse.json({ error: 'Ungültige Suche.' }, { status: 400 })
  const key = viatorApiKey()
  if (!key) return NextResponse.json({ configured: false, tours: [] }, { headers: { 'Cache-Control': 'no-store' } })
  const locale = isLocale(lang) ? lang : 'de'
  const cached = cacheKey('viator', { city: city.toLowerCase(), iata, start, end, locale })
  let tours = readCache(cached, isTours)
  if (!tours) {
    if (!allowRequest('provider', routeClient(req))) return NextResponse.json({ error: RATE_LIMIT_MESSAGE }, { status: 429 })
    try { tours = await searchTours(key, { city, ...(iata ? { iata } : {}), ...(start ? { startDate: start } : {}), ...(end ? { endDate: end } : {}), locale }); writeCache(cached, tours); console.info(`[viator] ${tours.length} tours for ${iata || 'a city without airport code'}`) }
    catch (error) { console.warn(`[viator] request failed: ${safeReason(error)}`); return NextResponse.json({ error: 'Aktivitäten sind gerade nicht verfügbar.' }, { status: 502 }) }
  }
  return NextResponse.json({ configured: true, tours }, { headers: { 'Cache-Control': PROVIDER_CACHE_HEADER } })
}
