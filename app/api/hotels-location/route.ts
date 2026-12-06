import { NextRequest, NextResponse } from 'next/server'
import { allowRequest, routeClient, RATE_LIMIT_MESSAGE } from '@/lib/rate-limit'
export async function GET(req: NextRequest): Promise<NextResponse> {
  const name = new URL(req.url).searchParams.get('name')?.trim()
  if (!name || name.length > 120) return NextResponse.json({ error: 'Bitte einen Ortsnamen mit maximal 120 Zeichen eingeben.' }, { status: 400 })
  if (!process.env.RAPIDAPI_KEY) return NextResponse.json({ error: 'Die Ortssuche ist noch nicht konfiguriert.' }, { status: 503 })
  if (!allowRequest('provider', routeClient(req))) return NextResponse.json({ error: RATE_LIMIT_MESSAGE }, { status: 429 })
  try {
    const query = new URLSearchParams({ query: name })
    const response = await fetch(`https://booking-com15.p.rapidapi.com/api/v1/hotels/searchDestination?${query}`, {
      signal: AbortSignal.timeout(15000), cache: 'no-store',
      headers: { 'X-RapidAPI-Key': process.env.RAPIDAPI_KEY, 'X-RapidAPI-Host': 'booking-com15.p.rapidapi.com' }
    })
    if (!response.ok) throw new Error('Provider error')
    const body: unknown = await response.json()
    const data = body !== null && typeof body === 'object' && 'data' in body ? body.data : undefined
    if (!Array.isArray(data)) throw new Error('Invalid provider response')
    if (!data.length) return NextResponse.json({ error: 'Kein Ort gefunden.' }, { status: 404 })
    if (!data[0] || typeof data[0] !== 'object' || typeof data[0].dest_id !== 'string' && typeof data[0].dest_id !== 'number') throw new Error('Invalid location')
    return NextResponse.json(data[0])
  } catch {
    return NextResponse.json({ error: 'Der Anbieter der Ortssuche ist derzeit nicht verfügbar.' }, { status: 502 })
  }
}
