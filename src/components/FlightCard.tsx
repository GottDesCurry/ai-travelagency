'use client'
import Image from 'next/image'
import BookingLink from './BookingLink'
import FavoriteButton from './FavoriteButton'
import { useI18n } from './I18nProvider'
import { aviasalesFoundDay, foundDayLabel } from '@/lib/affiliate'
import { PROVIDER_LABELS, type BagAllowance, type FlightOffer, type FlightLeg } from '@/lib/flight-offers'

function valid(value: string): Date | null {
  const date = new Date(value)
  return Number.isFinite(date.getTime()) ? date : null
}
function time(value: string, format = 'de-CH'): string {
  return valid(value)?.toLocaleTimeString(format, { hour: '2-digit', minute: '2-digit' }) ?? '–'
}
function day(value: string, format = 'de-CH', missing = 'Datum nicht verfügbar'): string {
  return valid(value)?.toLocaleDateString(format, { weekday: 'short', day: 'numeric', month: 'short' }) ?? missing
}
function dayShift(from: string, to: string): number {
  const a = valid(from), b = valid(to)
  if (!a || !b) return 0
  return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000)
}
export function readableDuration(iso: string, hours = 'Std.', minutes = 'Min.'): string {
  const match = /^PT(?:(\d+)H)?(?:(\d+)M)?$/.exec(iso)
  if (!match || (!match[1] && !match[2])) return ''
  return [match[1] && `${Number(match[1])} ${hours}`, match[2] && `${Number(match[2])} ${minutes}`].filter(Boolean).join(' ')
}
function AirlineMark({ leg }: { leg: FlightLeg }) {
  if (leg.airlineLogo) return <span className="airline-logo"><Image src={leg.airlineLogo} alt="" width={32} height={32} unoptimized /></span>
  return <span className="airline-logo airline-fallback" aria-hidden="true">{(leg.airlineCode || leg.airline).slice(0, 2).toUpperCase()}</span>
}
function Leg({ leg, label }: { leg: FlightLeg; label: string }) {
  const { t, format } = useI18n()
  const missing = t('card.noDate')
  const shift = dayShift(leg.departure.at, leg.arrival.at)
  const duration = readableDuration(leg.duration, t('unit.hours'), t('unit.minutes'))
  const stopovers = leg.segments.length > 1 ? leg.segments.slice(0, -1).map(segment => segment.arrival.iataCode) : leg.stopovers ?? []
  return <section className="flight-leg" aria-label={`${label}: ${leg.departure.iataCode} → ${leg.arrival.iataCode}`}>
    <p className="leg-head"><span className="leg-label">{label}</span><span>{day(leg.departure.at, format, missing)}</span></p>
    <div className="leg-row">
      <AirlineMark leg={leg} />
      <div className="leg-point"><strong>{time(leg.departure.at, format)}</strong><span>{leg.departure.iataCode}</span></div>
      <div className="leg-line">
        <span>{duration}</span>
        <i aria-hidden="true" />
        <span className={leg.stops === 0 ? 'leg-direct' : 'leg-stops'}>{leg.stops === 0 ? t('card.direct') : `${t(leg.stops > 1 ? 'card.stops' : 'card.stop', { n: leg.stops })}${stopovers.length ? ` · ${stopovers.join(', ')}` : ''}`}</span>
      </div>
      <div className="leg-point leg-end"><strong>{time(leg.arrival.at, format)}{shift > 0 && <sup title={t('card.arrivesLater', { n: shift })}>+{shift}</sup>}</strong><span>{leg.arrival.iataCode}</span></div>
    </div>
    <p className="leg-airline">{leg.airline}</p>
    {leg.segments.length > 1 && <details className="leg-details">
      <summary>{t('card.details')}</summary>
      <ol>
        {leg.segments.map((segment, index) => <li key={index}>{segment.departure.iataCode} → {segment.arrival.iataCode}{segment.airlineCode ? ` · ${segment.airlineCode}` : ''} · {day(segment.departure.at, format, missing)}, {time(segment.departure.at, format)}–{time(segment.arrival.at, format)}</li>)}
      </ol>
    </details>}
  </section>
}
function bagDetail(bag: BagAllowance): string {
  if (!bag.pieces && !bag.weightKg) return ''
  return ` (${bag.pieces ?? 1}${bag.weightKg ? ` × ${bag.weightKg} kg` : ''})`
}
/** Baggage in the fare, always visible on the card. Unknown is said as such, never guessed. */
function Baggage({ flight }: { flight: FlightOffer }) {
  const { t } = useI18n()
  const { cabin, checked, personalItem } = flight.baggage ?? {}
  const source = flight.provider ? PROVIDER_LABELS[flight.provider] : t('price.provider')
  if (!cabin && !checked) return <p className="baggage-row" title={t('card.baggageUnknownNote')}><span className="bag-chip bag-unknown">🧳 {t('card.baggageUnknown')}</span></p>
  return <p className="baggage-row" aria-label={t('card.baggageLabel', { provider: source })} title={t('card.baggageLabel', { provider: source })}>
    <span className={`bag-chip ${cabin ? (cabin.included ? 'bag-yes' : 'bag-no') : 'bag-unknown'}`}>🎒 {cabin ? (cabin.included ? `${t('card.cabinIncluded')}${bagDetail(cabin)}` : t('card.cabinNotIncluded')) : t('card.cabinUnknown')}</span>
    {personalItem && cabin && !cabin.included && <span className="bag-chip bag-yes">👜 {t('card.personalItem')}</span>}
    <span className={`bag-chip ${checked ? (checked.included ? 'bag-yes' : 'bag-no') : 'bag-unknown'}`}>🧳 {checked ? (checked.included ? `${t('card.checkedIncluded')}${bagDetail(checked)}` : t('card.checkedNotIncluded')) : t('card.checkedUnknown')}</span>
  </p>
}
export interface FavoriteControl { saved: boolean; disabled?: boolean; onToggle: () => void }
export interface TripChoice { selected: boolean; disabled?: boolean; onSelect: () => void }
export function TripChoiceButton({ choice, label }: { choice: TripChoice; label: string }) {
  const { t } = useI18n()
  return <button type="button" className={`trip-choice${choice.selected ? ' is-selected' : ''}`} aria-pressed={choice.selected} disabled={choice.disabled || choice.selected} onClick={choice.onSelect} aria-label={choice.selected ? t('card.inTripLabel', { label }) : t('card.chooseLabel', { label })}>{choice.selected ? t('card.inTrip') : t('card.chooseForTrip')}</button>
}
export default function FlightCard({ flight, recommended = false, favorite, tripChoice, adults }: { flight: FlightOffer; recommended?: boolean; favorite?: FavoriteControl; tripChoice?: TripChoice; adults?: number }) {
  const { t, format } = useI18n()
  const money = (value: number) => `${value.toLocaleString(format, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${flight.currency}`
  const flightLabel = t('card.flightLabel', { from: flight.departure.iataCode, to: flight.arrival.iataCode })
  const foundDay = flight.cached && flight.bookingLink ? aviasalesFoundDay(flight.bookingLink) : null
  const outbound = flight.outboundLeg || { duration: flight.duration, stops: flight.stops, departure: flight.departure, arrival: flight.arrival, airline: flight.airline, airlineCode: flight.airlineCode, segments: [] }
  return <article className="FlightCard offer-card flight-card">
    {(recommended || favorite || flight.testData || flight.cached) && <div className="offer-card-top">
      <span className="offer-badges">{recommended && <span className="recommendation">{t('card.recommended')}</span>}{flight.testData && <span className="test-badge">{t('card.testData')}</span>}{flight.cached && <span className="test-badge">{t('card.cached')}</span>}</span>
      {favorite && <FavoriteButton {...favorite} label={`${flightLabel}, ${money(flight.price)}`}/>}
    </div>}
    <Leg leg={outbound} label={t('card.outbound')} />
    {flight.returnLeg && <Leg leg={flight.returnLeg} label={t('card.return')} />}
    <Baggage flight={flight} />
    <div className="flight-footer">
      <div>
        <p className="offer-price">{money(flight.price)}</p>
        <p className="price-note">{t('price.total')}{flight.returnLeg ? t('price.roundTrip') : ''}{adults ? `, ${adults === 1 ? t('price.person') : t('price.people', { n: adults })}` : ''} {t('price.by', { provider: flight.provider ? PROVIDER_LABELS[flight.provider] : t('price.provider') })}{adults && adults > 1 ? ` · ${t('price.perPerson', { amount: money(flight.price / adults) })}` : ''}</p>
        {flight.cached && <p className="price-note">{t('card.cachedNote')}{foundDay ? ` ${t('card.cachedFound', { date: foundDayLabel(foundDay, format) })}` : ''}</p>}
        {flight.alsoAt?.map(other => {
          const text = t(other.cached ? 'price.sameFlightCached' : 'price.sameFlight', { provider: PROVIDER_LABELS[other.provider], amount: `${other.price.toLocaleString(format, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${other.currency}` })
          return <p key={other.provider} className="price-note price-elsewhere">{other.link ? <a href={other.link} target="_blank" rel="sponsored noopener noreferrer" className="text-link">{text}</a> : text}</p>
        })}
      </div>
      <div className="flight-actions">
        {flight.testData ? <p className="text-sm text-gray-500">{t('card.testFlight')}</p> : <BookingLink url={flight.bookingLink} label={t('card.toFlight')} />}
        {tripChoice && <TripChoiceButton choice={tripChoice} label={flightLabel}/>}
      </div>
    </div>
  </article>
}
