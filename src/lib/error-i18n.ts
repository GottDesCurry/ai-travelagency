// Server routes answer in German. For other interface languages the known messages are mapped
// to translated keys here; anything else that is still German becomes a general message, so a
// visitor never sees a half-German screen. Messages already in the visitor's language pass through.
import type { Locale, MessageKey } from './i18n'

const PATTERNS: ReadonlyArray<readonly [RegExp, MessageKey]> = [
  [/Internetverbindung/, 'error.offline'],
  [/abgebrochen/, 'error.cancelled'],
  [/Reisewunsch in 3 bis 500/, 'error.wishLength'],
  [/keine passenden Ziele/, 'error.noIdeas'],
  [/\bKI\b|KI-/, 'error.ai'],
  [/Anfragelimit|Zu viele Anfragen|ausgelastet/, 'error.busy'],
  [/zu lange|zu langsam/, 'error.timeout'],
  [/Reiseziel eingeben/, 'error.destination'],
  [/Abflugort eingeben/, 'error.origin'],
  [/unterschiedliche Städte|unterschiedliche IATA/, 'error.sameCity'],
  [/Erwachsene|Personen angeben/, 'error.people'],
  [/Reisedatum ab heute/, 'error.dateFuture'],
  [/Abreisedatum/, 'error.checkout'],
  [/Enddatum/, 'error.dateOrder'],
  [/nicht konfiguriert|nicht verfügbar|nicht erreichbar|keine gültige|nicht richtig geantwortet/, 'error.unavailable'],
]
const LOOKS_GERMAN = /[äöüßÄÖÜ]|\b(Bitte|bitte|nicht|Ungültig|ungültig|erneut|derzeit|Anfrage|Suche|eingeben|wählen|Fehler)\b/

/** Key for a German server or validation message, or null when the message is not German. */
export function errorKey(message: string): MessageKey | null {
  for (const [pattern, key] of PATTERNS) if (pattern.test(message)) return key
  return LOOKS_GERMAN.test(message) ? 'error.generic' : null
}

/** The message in the interface language: German stays as it is. */
export function localizeError(message: string, locale: Locale, t: (key: MessageKey) => string): string {
  if (!message || locale === 'de') return message
  const key = errorKey(message)
  return key ? t(key) : message
}
