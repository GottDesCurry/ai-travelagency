import { NextResponse } from 'next/server'
import { serviceStatus } from '@/lib/service-status'
import { partnerStatus } from '@/lib/affiliate'

export const dynamic = 'force-dynamic'

export function GET() {
  return NextResponse.json({ ...serviceStatus(), partners: partnerStatus() }, { headers: { 'Cache-Control': 'no-store' } })
}
