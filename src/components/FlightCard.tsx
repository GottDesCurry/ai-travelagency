'use client'
import Image from 'next/image'
import BookingLink from './BookingLink'
import FavoriteButton from './FavoriteButton'
import { PROVIDER_LABELS, type FlightOffer, type FlightLeg } from '@/lib/flight-offers'

function valid(value: string): Date | null {
  const date = new Date(value)
  return Number.isFinite(date.getTime()) ? date : null
}
function time(value: string): string {
  return valid(value)?.toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' }) ?? '–'
}
function day(value: string): string {
  return valid(value)?.toLocaleDateString('de-CH', { weekday: 'short', day: 'numeric', month: 'short' }) ?? 'Datum nicht verfügbar'
}
function dayShift(from: string, to: string): number {
  const a = valid(from), b = valid(to)
  if (!a || !b) return 0
  return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000)
}
export function readableDuration(iso: string): string {
  const match = /^PT(?:(\d+)H)?(?:(\d+)M)?$/.exec(iso)
  if (!match || (!match[1] && !match[2])) return ''
  return [match[1] && `${Number(match[1])} Std.`, match[2] && `${Number(match[2])} Min.`].filter(Boolean).join(' ')
}
function AirlineMark({ leg }: { leg: FlightLeg }) {
  if (leg.airlineLogo) return <span className="airline-logo"><Image src={leg.airlineLogo} alt="" width={32} height={32} unoptimized /></span>
  return <span className="airline-logo airline-fallback" aria-hidden="true">{(leg.airlineCode || leg.airline).slice(0, 2).toUpperCase()}</span>
}
function Leg({ leg, label }: { leg: FlightLeg; label: string }) {
  const shift = dayShift(leg.departure.at, leg.arrival.at)
  const duration = readableDuration(leg.duration)
  const stopovers = leg.segments.slice(0, -1).map(segment => segment.arrival.iataCode)
  return <section className="flight-leg" aria-label={`${label}: ${leg.departure.iataCode} → ${leg.arrival.iataCode}`}>
    <p className="leg-head"><span className="leg-label">{label}</span><span>{day(leg.departure.at)}</span></p>
    <div className="leg-row">
      <AirlineMark leg={leg} />
      <div className="leg-point"><strong>{time(leg.departure.at)}</strong><span>{leg.departure.iataCode}</span></div>
      <div className="leg-line">
        <span>{duration}</span>
        <i aria-hidden="true" />
        <span className={leg.stops === 0 ? 'leg-direct' : 'leg-stops'}>{leg.stops === 0 ? 'Direkt' : `${leg.stops} Stopp${leg.stops > 1 ? 's' : ''}${stopovers.length ? ` · ${stopovers.join(', ')}` : ''}`}</span>
      </div>
      <div className="leg-point leg-end"><strong>{time(leg.arrival.at)}{shift > 0 && <sup title={`Ankunft ${shift} Tag(e) später`}>+{shift}</sup>}</strong><span>{leg.arrival.iataCode}</span></div>
    </div>
    <p className="leg-airline">{leg.airline}</p>
    {leg.segments.length > 1 && <details className="leg-details">
      <summary>Flugdetails</summary>
      <ol>
        {leg.segments.map((segment, index) => <li key={index}>{segment.departure.iataCode} → {segment.arrival.iataCode}{segment.airlineCode ? ` · ${segment.airlineCode}` : ''} · {day(segment.departure.at)}, {time(segment.departure.at)}–{time(segment.arrival.at)}</li>)}
      </ol>
    </details>}
  </section>
}
export interface FavoriteControl { saved: boolean; disabled?: boolean; onToggle: () => void }
export interface TripChoice { selected: boolean; disabled?: boolean; onSelect: () => void }
export function TripChoiceButton({ choice, label }: { choice: TripChoice; label: string }) {
  return <button type="button" className={`trip-choice${choice.selected ? ' is-selected' : ''}`} aria-pressed={choice.selected} disabled={choice.disabled || choice.selected} onClick={choice.onSelect} aria-label={choice.selected ? `${label} ist in «Meine Reise»` : `${label} für meine Reise wählen`}>{choice.selected ? '✓ In «Meine Reise»' : 'Für meine Reise wählen'}</button>
}
export default function FlightCard({ flight, recommended = false, favorite, tripChoice, adults }: { flight: FlightOffer; recommended?: boolean; favorite?: FavoriteControl; tripChoice?: TripChoice; adults?: number }) {
  const outbound = flight.outboundLeg || { duration: flight.duration, stops: flight.stops, departure: flight.departure, arrival: flight.arrival, airline: flight.airline, airlineCode: flight.airlineCode, segments: [] }
  return <article className="FlightCard offer-card flight-card">
    {(recommended || favorite || flight.testData) && <div className="offer-card-top">
      <span className="offer-badges">{recommended && <span className="recommendation">Empfohlen</span>}{flight.testData && <span className="test-badge">Testdaten · nicht buchbar</span>}</span>
      {favorite && <FavoriteButton {...favorite} label={`Flug ${flight.departure.iataCode} nach ${flight.arrival.iataCode}, ${flight.price.toLocaleString('de-CH')} ${flight.currency}`}/>}
    </div>}
    <Leg leg={outbound} label="Hinflug" />
    {flight.returnLeg && <Leg leg={flight.returnLeg} label="Rückflug" />}
    <div className="flight-footer">
      <div>
        <p className="offer-price">{flight.price.toLocaleString('de-CH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {flight.currency}</p>
        <p className="price-note">Gesamtpreis{flight.returnLeg ? ' Hin- und Rückflug' : ''}{adults ? `, ${adults} ${adults === 1 ? 'Person' : 'Personen'}` : ''} laut {flight.provider ? PROVIDER_LABELS[flight.provider] : 'Anbieter'}{adults && adults > 1 ? ` · ≈ ${(flight.price / adults).toLocaleString('de-CH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${flight.currency} pro Person` : ''}</p>
        {flight.alsoAt?.map(other => <p key={other.provider} className="price-note price-elsewhere">Gleicher Flug bei {PROVIDER_LABELS[other.provider]}: {other.price.toLocaleString('de-CH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {other.currency}</p>)}
      </div>
      <div className="flight-actions">
        {flight.testData ? <p className="text-sm text-gray-500">Testangebot aus der Duffel-Sandbox. Eine Buchung ist hier nicht möglich.</p> : <BookingLink url={flight.bookingLink} label="Zum Flugangebot" />}
        {tripChoice && <TripChoiceButton choice={tripChoice} label={`Flug ${flight.departure.iataCode} nach ${flight.arrival.iataCode}`}/>}
      </div>
    </div>
  </article>
}
