import { decodeMyTrip, encodeMyTrip, type MyTrip } from './my-trip'
import { trustedProviderLink } from './flight-offers'
import type { Favorite } from './favorites'
import { BRAND } from './brand'

// Export «Meine Reise» without a server: an iCalendar file (all-day entries; exact flight times are
// not stored in the trip) and a share link that carries the trip in the URL fragment, which
// browsers never send to the server.

function escapeText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r\n|\r|\n/g, '\\n')
}
// RFC 5545: lines longer than 75 octets are folded; continuation lines start with a space.
function fold(line: string): string {
  const bytes = (text: string) => new TextEncoder().encode(text).length
  const parts: string[] = []
  let current = ''
  for (const char of line) {
    if (bytes(current + char) > (parts.length ? 74 : 75)) { parts.push(current); current = '' }
    current += char
  }
  parts.push(current)
  return parts.join('\r\n ')
}
function compactDate(date: string): string { return date.replace(/-/g, '') }
function addDays(date: string, days: number): string {
  const value = new Date(`${date}T12:00:00Z`)
  value.setUTCDate(value.getUTCDate() + days)
  return value.toISOString().slice(0, 10)
}
function stamp(now: Date): string { return now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '') }

interface CalendarEntry { uid: string; start: string; end: string; summary: string; description?: string; url?: string }

export function tripCalendarEntries(trip: MyTrip): CalendarEntry[] {
  const place = trip.destination || 'Reise'
  const entries: CalendarEntry[] = []
  const base = `${compactDate(trip.date || 'x')}-${place.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
  if (trip.date && trip.flight) entries.push({ uid: `${base}-flight-out`, start: trip.date, end: addDays(trip.date, 1), summary: `Hinreise: ${trip.flight.title}`, description: [trip.flight.detail, 'Zeiten und Buchung beim Anbieter prüfen.'].filter(Boolean).join('\n'), url: trip.flight.link })
  if (trip.returnDate && trip.flight && trip.flight.title.endsWith('und zurück')) entries.push({ uid: `${base}-flight-back`, start: trip.returnDate, end: addDays(trip.returnDate, 1), summary: `Rückreise: ${trip.flight.title.replace(/ und zurück$/, '').split(' → ').reverse().join(' → ')}`, description: 'Zeiten und Buchung beim Anbieter prüfen.', url: trip.flight.link })
  if (trip.date && trip.returnDate && trip.hotel) entries.push({ uid: `${base}-hotel`, start: trip.date, end: trip.returnDate, summary: `Hotel: ${trip.hotel.title}`, description: [trip.hotel.detail, 'Check-in und Buchung beim Anbieter prüfen.'].filter(Boolean).join('\n'), url: trip.hotel.link })
  if (trip.date && trip.plan) for (const day of trip.plan.days) entries.push({ uid: `${base}-day-${day.day}`, start: addDays(trip.date, day.day - 1), end: addDays(trip.date, day.day), summary: `${place} Tag ${day.day}: ${day.title}`, description: `Vormittag: ${day.morning}\nNachmittag: ${day.afternoon}\nAbend: ${day.evening}\n(KI-Vorschlag, nichts gebucht)` })
  return entries
}

export function tripToIcs(trip: MyTrip, now = new Date()): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//${BRAND.name}//Meine Reise//DE`, 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH']
  for (const entry of tripCalendarEntries(trip)) {
    lines.push('BEGIN:VEVENT', `UID:${entry.uid}@book-repeat`, `DTSTAMP:${stamp(now)}`, `DTSTART;VALUE=DATE:${compactDate(entry.start)}`, `DTEND;VALUE=DATE:${compactDate(entry.end)}`, `SUMMARY:${escapeText(entry.summary)}`)
    if (entry.description) lines.push(`DESCRIPTION:${escapeText(entry.description)}`)
    if (entry.url) lines.push(`URL:${entry.url}`)
    lines.push('END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.map(fold).join('\r\n') + '\r\n'
}

const SHARE_PREFIX = '#reise='
function toBase64Url(text: string): string {
  let binary = ''
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
function fromBase64Url(value: string): string | null {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) return null
  try {
    const binary = atob(value.replace(/-/g, '+').replace(/_/g, '/'))
    return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(binary, char => char.charCodeAt(0)))
  } catch { return null }
}
export function tripShareHash(trip: MyTrip): string {
  return SHARE_PREFIX + toBase64Url(encodeMyTrip(trip))
}
/** Reads a shared trip from a URL fragment; anything invalid is ignored. */
export function tripFromShareHash(hash: string): MyTrip | null {
  if (!hash.startsWith(SHARE_PREFIX) || hash.length > 140000) return null
  const trip = decodeMyTrip(fromBase64Url(hash.slice(SHARE_PREFIX.length)))
  if (!trip) return null
  // Anyone can craft a share link. Booking buttons only keep links to known provider sites.
  const safe = (item: Favorite): Favorite => {
    const link = trustedProviderLink(item.link)
    const rest: Favorite = { ...item }
    delete rest.link
    return link ? { ...rest, link } : rest
  }
  return { ...trip, ...(trip.flight ? { flight: safe(trip.flight) } : {}), ...(trip.hotel ? { hotel: safe(trip.hotel) } : {}) }
}
