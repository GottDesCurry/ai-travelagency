export interface ProviderFailure {
  status: number
  /** Upstream HTTP status (or network code) for server logs only, never sent to the browser. */
  upstream: string
  code: 'PROVIDER_ACCESS_UNAVAILABLE' | 'PROVIDER_RATE_LIMITED' | 'PROVIDER_TIMEOUT' | 'PROVIDER_INVALID_RESPONSE'
  message: string
}

// Never forward upstream bodies, request headers or credentials to the browser/logs.
export function providerFailure(error: unknown, label: 'Flug' | 'Hotel'): ProviderFailure {
  const value = error && typeof error === 'object' ? error as { code?: unknown; name?: unknown; response?: { status?: unknown } } : {}
  const status = value.response?.status
  // fetch with AbortSignal.timeout() throws a DOMException named «TimeoutError».
  const fetchTimeout = value.name === 'TimeoutError'
  const upstream = typeof status === 'number' ? `HTTP ${status}` : typeof value.code === 'string' ? value.code : fetchTimeout ? 'TimeoutError' : 'unknown'
  if (status === 401 || status === 403) return { upstream, status: 503, code: 'PROVIDER_ACCESS_UNAVAILABLE', message: `Die ${label === 'Flug' ? 'Flug' : 'Hotel'}suche ist aktuell nicht verfügbar. Bitte später erneut versuchen.` }
  if (status === 429) return { upstream, status: 429, code: 'PROVIDER_RATE_LIMITED', message: 'Der Suchanbieter hat sein Anfragelimit erreicht. Bitte später erneut versuchen.' }
  if (value.code === 'ECONNABORTED' || value.code === 'ETIMEDOUT' || fetchTimeout) return { upstream, status: 504, code: 'PROVIDER_TIMEOUT', message: 'Der Suchanbieter antwortet zu langsam. Bitte erneut versuchen.' }
  return { upstream, status: 502, code: 'PROVIDER_INVALID_RESPONSE', message: `Der ${label}anbieter hat keine gültige Antwort geliefert. Bitte später erneut versuchen.` }
}

export function aiInputFailure(error: unknown): { status: number; code: string; message: string; upstream: string } {
  const value = error && typeof error === 'object' ? error as { status?: unknown; code?: unknown } : {}
  const result = aiFailure(value)
  return { ...result, upstream: `${typeof value.status === 'number' ? `HTTP ${value.status}` : 'no status'}${typeof value.code === 'string' ? ` ${value.code}` : ''}` }
}

function aiFailure(value: { status?: unknown; code?: unknown }): { status: number; code: string; message: string } {
  if (value.status === 429 && (value.code === 'insufficient_quota' || value.code === 'credit_balance_exhausted')) return { status: 503, code: 'AI_QUOTA_UNAVAILABLE', message: 'Die KI ist aktuell nicht verfügbar. Bitte die Felder direkt ausfüllen.' }
  if (value.status === 401) return { status: 503, code: 'AI_KEY_INVALID', message: 'Die KI ist aktuell nicht verfügbar. Bitte die Felder direkt ausfüllen.' }
  if (value.status === 404 || value.code === 'model_not_found') return { status: 503, code: 'AI_MODEL_UNAVAILABLE', message: 'Die KI ist aktuell nicht verfügbar. Bitte die Felder direkt ausfüllen.' }
  if (value.status === 429) return { status: 429, code: 'AI_RATE_LIMITED', message: 'Die KI ist gerade ausgelastet. Bitte die Felder direkt ausfüllen oder später erneut versuchen.' }
  return { status: 502, code: 'AI_INVALID_RESPONSE', message: 'Die KI hat keine gültigen Reiseangaben geliefert. Bitte die Felder direkt ausfüllen.' }
}

/** Short, log-safe reason for a failed partner request: our own error texts (e.g. «Viator products HTTP 400»), no query strings or keys. */
export function safeReason(error: unknown): string {
  const text = error instanceof Error ? `${error.name === 'Error' ? '' : `${error.name}: `}${error.message}` : 'unknown'
  return text.replace(/[^\x20-\x7e]/g, '').replace(/\?\S*/g, '?…').slice(0, 160)
}
