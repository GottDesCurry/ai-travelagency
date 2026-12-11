'use client'

import { Analytics, type BeforeSendEvent } from '@vercel/analytics/next'
import { SpeedInsights } from '@vercel/speed-insights/next'
import { analyticsUrl } from '@/lib/analytics-url'

// Vercel Web Analytics + Speed Insights: cookieless, no cross-site tracking, same-origin
// endpoints (/_vercel/...). Only the page path is reported: query strings can hold search
// details and the #reise= hash holds a shared trip, so both are removed before sending.
function stripEvent<T extends { url: string }>(event: T): T {
  return { ...event, url: analyticsUrl(event.url) }
}

export default function SiteAnalytics() {
  return (
    <>
      <Analytics beforeSend={(event: BeforeSendEvent) => stripEvent(event)}/>
      <SpeedInsights beforeSend={(data) => stripEvent(data)}/>
    </>
  )
}
