// Sentry on the Node.js server (API routes, server components). Privacy rules: src/lib/sentry-privacy.ts.
// Without SENTRY_DSN (local development, tests) the SDK stays off.
import * as Sentry from '@sentry/nextjs'
import { scrubBreadcrumb, scrubEvent, scrubSpan, sentryDataCollection, sentryEnvironment } from '@/lib/sentry-privacy'

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  enabled: Boolean(process.env.SENTRY_DSN),
  environment: sentryEnvironment(process.env.VERCEL_ENV, process.env.NODE_ENV),
  // Tracing: 20 % of requests, enough to see slow provider calls within the free plan.
  tracesSampleRate: 0.2,
  dataCollection: sentryDataCollection,
  // The server logs only route names, codes and counts (see provider-errors.ts); send them as Sentry logs.
  integrations: [
    Sentry.serveTunnelIntegration(),
    Sentry.consoleLoggingIntegration({ levels: ['info', 'warn', 'error'] }),
  ],
  beforeSend: event => scrubEvent(event),
  beforeBreadcrumb: breadcrumb => scrubBreadcrumb(breadcrumb),
  beforeSendSpan: span => scrubSpan(span),
})
