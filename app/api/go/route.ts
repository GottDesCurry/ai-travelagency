import { NextRequest, NextResponse } from 'next/server'
import { safeReason } from '@/lib/provider-errors'
import { partnerSite, travelpayoutsConfig, withMarker, TRAVELPAYOUTS_BRANDS } from '@/lib/affiliate'
import { convertPartnerLink } from '@/lib/travelpayouts'
import { allowRequest, routeClient } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'
const HEADERS = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'no-referrer' }

// Partner redirect: forwards only to approved partner sites (no open redirect) and adds the
// affiliate tracking server-side. If anything fails the traveller still reaches the plain link.
export async function GET(req: NextRequest) {
  const link = req.nextUrl.searchParams.get('u')
  const site = partnerSite(link)
  if (!link || !site) return NextResponse.json({ error: 'Unbekanntes Ziel.' }, { status: 400, headers: HEADERS })
  const target = new URL(link).href
  const config = travelpayoutsConfig()
  let destination = target
  if (config && site === 'aviasales.com') destination = withMarker(target, config.marker)
  else if (config && TRAVELPAYOUTS_BRANDS.includes(site) && allowRequest('provider', routeClient(req))) {
    try { destination = await convertPartnerLink(target, config) ?? target }
    catch (error) { console.warn(`[partner-link] conversion failed: ${safeReason(error)}`) }
  }
  return NextResponse.redirect(destination, { status: 302, headers: HEADERS })
}
