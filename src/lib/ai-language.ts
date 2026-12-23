import { DEFAULT_LOCALE, isLocale, type Locale } from './i18n'

// AI answers (day plan, travel advisor) are written in the interface language the visitor chose.
const AI_LANGUAGE: Record<Locale, string> = {
  de: 'auf Deutsch (Schweizer Rechtschreibung, kein ß)',
  en: 'auf Englisch (britische Rechtschreibung)',
  fr: 'auf Französisch',
  it: 'auf Italienisch',
  es: 'auf Spanisch',
  nl: 'auf Niederländisch',
  sq: 'auf Albanisch (Standardalbanisch)',
  ta: 'auf Tamilisch (in tamilischer Schrift, Ortsnamen und Airline-Namen dürfen in lateinischer Schrift bleiben)',
}
export function aiLanguage(locale: Locale): string { return AI_LANGUAGE[locale] }
/** Reads an optional `language` field from a request body; anything unknown falls back to German. */
export function requestLocale(body: unknown): Locale {
  const value = typeof body === 'object' && body !== null && 'language' in body ? body.language : undefined
  return isLocale(value) ? value : DEFAULT_LOCALE
}
