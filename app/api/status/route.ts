import { NextResponse } from 'next/server'
import { flightSources, serviceStatus } from '@/lib/service-status'
import { partnerStatus } from '@/lib/affiliate'

export const dynamic = 'force-dynamic'

export function GET() {
  return NextResponse.json({ ...serviceStatus(), partners: partnerStatus(), flightSources: flightSources() }, { headers: { 'Cache-Control': 'no-store' } })
}
