// Sentry in the Edge runtime (middleware). Same privacy rules as the server: src/lib/sentry-privacy.ts.
import * as Sentry from '@sentry/nextjs'
import { scrubBreadcrumb, scrubEvent, scrubSpan, sentryDataCollection, sentryEnvironment } from '@/lib/sentry-privacy'

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  enabled: Boolean(process.env.SENTRY_DSN),
  environment: sentryEnvironment(process.env.VERCEL_ENV, process.env.NODE_ENV),
  tracesSampleRate: 0.2,
  dataCollection: sentryDataCollection,
  integrations: [Sentry.serveTunnelIntegration()],
  beforeSend: event => scrubEvent(event),
  beforeBreadcrumb: breadcrumb => scrubBreadcrumb(breadcrumb),
  beforeSendSpan: span => scrubSpan(span),
})
