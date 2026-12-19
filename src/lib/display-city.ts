import { resolveCity } from './city-lookup'
import { localCityName } from './city-names'
import type { Locale } from './i18n'

/**
 * A city name as stored for searches (mostly English, e.g. «Rome») in the interface language
 * («Rom»). Only for display: searches, saved trips and partner links keep the stored name.
 */
export function displayCity(name: string, locale: Locale): string {
  const found = resolveCity(name)
  return found.kind === 'found' ? localCityName(found.code, name, locale) : name
}
