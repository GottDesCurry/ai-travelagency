'use client'
import BookingLink from './BookingLink'
import FavoriteButton from './FavoriteButton'
import type { FlightOffer, FlightLeg } from '@/lib/flight-offers'

function formatDate(value: string): string {
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return 'Zeit nicht verfügbar'
  return date.toLocaleString('de-CH', { weekday: 'short', year: 'numeric', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}
function Leg({ leg, label }: { leg: FlightLeg; label: string }) {
  return <section className="space-y-1">
    <h3 className="font-semibold">{label}: {leg.departure.iataCode} → {leg.arrival.iataCode}</h3>
    <p>{leg.airline} · {leg.stops === 0 ? 'Direktflug' : `${leg.stops} Zwischenstopp(s)`}</p>
    <p>Abflug: {formatDate(leg.departure.at)}</p>
    <p>Ankunft: {formatDate(leg.arrival.at)}</p>
    {leg.duration && <p>Dauer: {leg.duration.replace(/^PT/, '').toLowerCase()}</p>}
    {leg.segments.length > 1 && <ol className="text-xs text-gray-600 space-y-1">
      {leg.segments.map((segment, index) => <li key={index}>{segment.departure.iataCode} → {segment.arrival.iataCode} · {segment.airlineCode} · {formatDate(segment.departure.at)} bis {formatDate(segment.arrival.at)}</li>)}
    </ol>}
  </section>
}
export interface FavoriteControl { saved: boolean; disabled?: boolean; onToggle: () => void }
export interface TripChoice { selected: boolean; disabled?: boolean; onSelect: () => void }
export function TripChoiceButton({ choice, label }: { choice: TripChoice; label: string }) {
  return <button type="button" className={`trip-choice${choice.selected ? ' is-selected' : ''}`} aria-pressed={choice.selected} disabled={choice.disabled || choice.selected} onClick={choice.onSelect} aria-label={choice.selected ? `${label} ist in «Meine Reise»` : `${label} für meine Reise wählen`}>{choice.selected ? '✓ In «Meine Reise»' : 'Für meine Reise wählen'}</button>
}
export default function FlightCard({ flight, recommended = false, favorite, tripChoice }: { flight: FlightOffer; recommended?: boolean; favorite?: FavoriteControl; tripChoice?: TripChoice }) {
  const outbound = flight.outboundLeg || { duration: flight.duration, stops: flight.stops, departure: flight.departure, arrival: flight.arrival, airline: flight.airline, airlineCode: flight.airlineCode, segments: [] }
  return <article className="FlightCard offer-card space-y-4">
    {(recommended || favorite || flight.testData) && <div className="offer-card-top">
      <span className="offer-badges">{recommended && <span className="recommendation">Empfohlen</span>}{flight.testData && <span className="test-badge">Testdaten · nicht buchbar</span>}</span>
      {favorite && <FavoriteButton {...favorite} label={`Flug ${flight.departure.iataCode} nach ${flight.arrival.iataCode}, ${flight.price.toLocaleString('de-CH')} ${flight.currency}`}/>}
    </div>}
    <Leg leg={outbound} label="Hinflug" />
    {flight.returnLeg && <Leg leg={flight.returnLeg} label="Rückflug" />}
    <p className="offer-price">{flight.price.toLocaleString('de-CH', { minimumFractionDigits: 2 })} {flight.currency} laut Anbieter{flight.returnLeg ? ' für Hin- und Rückflug' : ''}</p>
    {tripChoice && <TripChoiceButton choice={tripChoice} label={`Flug ${flight.departure.iataCode} nach ${flight.arrival.iataCode}`}/>}
    {flight.testData ? <p className="text-sm text-gray-500">Testangebot aus der Duffel-Sandbox. Eine Buchung ist hier nicht möglich.</p> : <BookingLink url={flight.bookingLink} label="Zum Flugangebot" />}
  </article>
}
