// Sentry in the browser: JavaScript errors visitors hit, plus page-load timing.
// Events go through our own server (tunnel: same origin, so the CSP stays 'self' and the
// visitor's browser never talks to Sentry directly). No session replay, no feedback widget,
// no cookies or browser storage. Privacy rules: src/lib/sentry-privacy.ts.
// SENTRY_DSN is inlined at build time by next.config.ts; without it the SDK stays off.
import * as Sentry from '@sentry/nextjs'
import { scrubBreadcrumb, scrubEvent, scrubSpan, sentryDataCollection } from '@/lib/sentry-privacy'

const dsn = process.env.SENTRY_DSN

Sentry.init({
  dsn,
  enabled: Boolean(dsn),
  environment: process.env.SENTRY_ENVIRONMENT,
  tunnel: true,
  transportOptions: { fetchOptions: { credentials: 'omit' } },
  tracesSampleRate: 0.1,
  dataCollection: sentryDataCollection,
  beforeSend: event => scrubEvent(event),
  beforeBreadcrumb: breadcrumb => scrubBreadcrumb(breadcrumb),
  beforeSendSpan: span => scrubSpan(span),
})

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart
