// Privacy rules for Sentry error monitoring (browser, Node.js and Edge share them).
//
// Sentry only needs to know WHAT broke and WHERE (page path, API route, stack trace). It must not
// receive who the visitor is or what they searched for:
// - no user data, IP address, cookies or request bodies (prompts can hold personal travel plans)
// - no query strings or #hashes: search details live in the query, a shared trip in #reise=,
//   and some provider requests carry API keys as query parameters
// - no OpenAI prompts or answers in traces
//
// The functions below are plain data transforms so they can be unit-tested without the SDK.

type UnknownRecord = Record<string, unknown>

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Removes the query string and hash from a URL or path; other text is returned unchanged. */
export function stripUrl(value: string): string {
  return value.split(/[?#]/, 1)[0] ?? ''
}

// Attribute / breadcrumb keys that hold a full URL or a part of one.
const URL_KEYS = new Set(['url', 'from', 'to', 'http.url', 'url.full', 'http.target', 'url.path', 'server.address.url'])
// Keys that only hold the query or hash part: dropped completely.
const DROPPED_KEY = /(^|\.)(query|fragment|query_string)$|^http\.(query|fragment)$/

function scrubValue(value: unknown): unknown {
  if (typeof value === 'string') return stripUrl(value)
  // Streamed span attributes can be { value, type } pairs.
  if (isRecord(value) && typeof value.value === 'string') return { ...value, value: stripUrl(value.value) }
  return value
}

/** Strips URLs and drops query/hash fields in a flat key-value map (breadcrumb data, span attributes). */
export function scrubAttributes<T extends UnknownRecord>(data: T): T {
  const result: UnknownRecord = {}
  for (const [key, value] of Object.entries(data)) {
    if (DROPPED_KEY.test(key)) continue
    result[key] = URL_KEYS.has(key) ? scrubValue(value) : value
  }
  return result as T
}

// Request headers that help to reproduce a bug and say nothing about the person.
const KEPT_HEADERS = new Set(['user-agent', 'content-type', 'accept-language'])

type ScrubbableEvent = {
  user?: unknown
  request?: {
    url?: string
    query_string?: unknown
    cookies?: unknown
    data?: unknown
    env?: unknown
    headers?: Record<string, string>
  }
  breadcrumbs?: Array<{ data?: UnknownRecord; message?: string }>
}

/** Removes personal and search data from an error or transaction event before it leaves the app. */
export function scrubEvent<T extends ScrubbableEvent>(event: T): T {
  delete event.user
  const request = event.request
  if (request) {
    if (typeof request.url === 'string') request.url = stripUrl(request.url)
    delete request.query_string
    delete request.cookies
    delete request.data
    delete request.env
    if (request.headers) {
      const headers: Record<string, string> = {}
      for (const [name, value] of Object.entries(request.headers)) {
        if (KEPT_HEADERS.has(name.toLowerCase())) headers[name] = value
      }
      request.headers = headers
    }
  }
  if (Array.isArray(event.breadcrumbs)) event.breadcrumbs = event.breadcrumbs.map(scrubBreadcrumb)
  return event
}

/** Strips query strings and hashes from navigation, fetch and XHR breadcrumbs. */
export function scrubBreadcrumb<T extends { data?: UnknownRecord; message?: string; category?: string }>(breadcrumb: T): T {
  const result = { ...breadcrumb }
  if (result.data) result.data = scrubAttributes(result.data)
  // Navigation / fetch breadcrumbs can carry the URL in the message text as well.
  if (typeof result.message === 'string' && /^(navigation|fetch|xhr|http)$/.test(result.category ?? '')) result.message = stripUrl(result.message)
  return result
}

/** Strips query strings and hashes from span attributes (tracing). */
export function scrubSpan<T extends { attributes?: UnknownRecord; name?: string }>(span: T): T {
  if (span.attributes) span.attributes = scrubAttributes(span.attributes)
  // Span names of HTTP calls look like "GET https://host/path?key=…".
  if (typeof span.name === 'string' && /[?#]/.test(span.name)) span.name = stripUrl(span.name)
  return span
}

type DataCollection = NonNullable<NonNullable<Parameters<typeof import('@sentry/nextjs').init>[0]>['dataCollection']>

/** Shared SDK options: what the SDK may collect in the first place. */
export const sentryDataCollection: DataCollection = {
  userInfo: false,
  cookies: false,
  httpHeaders: { request: { allow: Array.from(KEPT_HEADERS) }, response: false },
  httpBodies: [],
  urlQueryParams: false,
  genAI: { inputs: false, outputs: false },
  stackFrameVariables: false,
}

/** Deployment environment: production, preview or development. */
export function sentryEnvironment(vercelEnv: string | undefined, nodeEnv: string | undefined): string {
  return vercelEnv || nodeEnv || 'development'
}
