import { duffelTestToken, liteApiSandboxKey } from './sandbox-providers'
import { serpApiKey } from './serpapi'
import { travelpayoutsConfig } from './affiliate'

// Which features are switched on in this deployment. Only checks whether a key is set;
// it never calls a paid provider and never exposes key values.
export interface ServiceStatus { search: boolean; ai: boolean; testMode: boolean }
/** Which flight sources answer the shared search (no key values). */
export interface FlightSources { booking: boolean; googleFlights: boolean; aviasalesCached: boolean; duffelTest: boolean }

const configured = (value: string | undefined) => typeof value === 'string' && value.trim().length > 0

export function serviceStatus(env: Record<string, string | undefined> = process.env): ServiceStatus {
  const testMode = Boolean(duffelTestToken(env) || liteApiSandboxKey(env))
  const sources = flightSources(env)
  return { search: configured(env.RAPIDAPI_KEY) || testMode || sources.googleFlights || sources.aviasalesCached, ai: configured(env.OPENAI_API_KEY), testMode }
}

export function flightSources(env: Record<string, string | undefined> = process.env): FlightSources {
  return { booking: configured(env.RAPIDAPI_KEY), googleFlights: Boolean(serpApiKey(env)), aviasalesCached: Boolean(travelpayoutsConfig(env)?.token), duffelTest: Boolean(duffelTestToken(env)) }
}

export function isServiceStatus(value: unknown): value is ServiceStatus {
  return !!value && typeof value === 'object' && 'search' in value && typeof value.search === 'boolean' && 'ai' in value && typeof value.ai === 'boolean' && 'testMode' in value && typeof value.testMode === 'boolean'
}
