import { NextRequest, NextResponse } from 'next/server'
import axios from 'axios'
import { activityDestinationId, normalizeActivities } from '@/lib/activities'
import { providerFailure } from '@/lib/provider-errors'
import { allowRequest, routeClient, RATE_LIMIT_MESSAGE } from '@/lib/rate-limit'

// RapidAPI «Booking COM» by DataCrawler. Two requests per click; only on the user's request.
const API_HOST = 'booking-com15.p.rapidapi.com'

export async function GET(req: NextRequest): Promise<NextResponse> {
  const city = new URL(req.url).searchParams.get('city')?.trim()
  if (!city || city.length > 120) return NextResponse.json({ error: 'Bitte ein Reiseziel mit maximal 120 Zeichen angeben.' }, { status: 400 })
  if (!process.env.RAPIDAPI_KEY) return NextResponse.json({ error: 'Die Aktivitätensuche ist noch nicht konfiguriert.' }, { status: 503 })
  if (!allowRequest('provider', routeClient(req))) return NextResponse.json({ error: RATE_LIMIT_MESSAGE }, { status: 429 })
  const options = { timeout: 15000, headers: { 'X-RapidAPI-Key': process.env.RAPIDAPI_KEY, 'X-RapidAPI-Host': API_HOST } }
  try {
    const location = await axios.get(`https://${API_HOST}/api/v1/attraction/searchLocation`, { ...options, params: { query: city, languagecode: 'de' } })
    const id = activityDestinationId(location.data)
    if (!id) return NextResponse.json({ city, results: [] })
    const response = await axios.get(`https://${API_HOST}/api/v1/attraction/searchAttractions`, { ...options, params: { id, sortBy: 'trending', page: '1', currency_code: 'CHF', languagecode: 'de' } })
    return NextResponse.json({ city, results: normalizeActivities(response.data) })
  } catch (error) {
    const failure = providerFailure(error, 'Aktivitäten')
    console.warn(`[activity-provider] ${failure.code} (${failure.upstream})`)
    return NextResponse.json({ error: failure.message }, { status: failure.status })
  }
}
