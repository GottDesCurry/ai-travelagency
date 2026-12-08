'use client'
import { useEffect, useState } from 'react'
import { PROVIDER_LABELS, isFlightOffer, type FlightOffer } from '@/lib/flight-offers'
import { bestSplit, compareSplit, type SplitComparison } from '@/lib/split-tickets'
import BookingLink from './BookingLink'
import { priceInsights, readableMinutes } from '@/lib/price-insights'
import { nearbyAirports } from '@/lib/nearby-airports'
import { isCalendarDay, moveTrip, type CalendarDay } from '@/lib/flight-calendar'
import { requestJson } from '@/lib/search-client'
import { flightQuery } from '@/lib/trip-search'

export interface SearchedTrip { origin: string; destination: string; date: string; returnDate: string; people: number }
export interface AlternativeSearch { origin?: string; destination?: string; date?: string; returnDate?: string; people?: number }

const chf = (value: number, currency: string) => `${currency} ${value.toLocaleString('de-CH', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`
const dayLabel = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString('de-CH', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })

/** «Preis-Check»: how good the cheapest offer is, what a little more money buys, and where it may be cheaper. */
export interface WatchControl { saved: boolean; disabled?: boolean; onWatch: () => void }
async function oneWay(origin: string, destination: string, date: string, people: number): Promise<FlightOffer[]> {
  const data = await requestJson(`/api/flights-aggregated?${flightQuery(origin, destination, date, '', people)}`)
  if (!Array.isArray(data) || !data.every(isFlightOffer)) throw new Error('Ungültige Flugangebote.')
  return data
}

export default function PriceCheck({ flights, trip, disabled, onSearch, watch }: { flights: FlightOffer[]; trip: SearchedTrip; disabled?: boolean; onSearch: (change: AlternativeSearch) => void; watch?: WatchControl }) {
  const insights = priceInsights(flights)
  const [calendar, setCalendar] = useState<CalendarDay[] | null>(null)
  const [calendarState, setCalendarState] = useState<'idle' | 'loading' | 'error'>('idle')
  const [calendarError, setCalendarError] = useState('')
  const [split, setSplit] = useState<SplitComparison | null>(null)
  const [splitState, setSplitState] = useState<'idle' | 'loading' | 'none' | 'error'>('idle')
  const [splitError, setSplitError] = useState('')
  const tripKey = `${trip.origin}-${trip.destination}-${trip.date}-${trip.returnDate}-${trip.people}`
  useEffect(() => { setCalendar(null); setCalendarState('idle'); setCalendarError(''); setSplit(null); setSplitState('idle'); setSplitError('') }, [tripKey])
  if (!insights) return null
  const { cheapest, currency } = insights
  const fromAirports = nearbyAirports(trip.origin), toAirports = nearbyAirports(trip.destination)
  const cheapestDay = calendar?.length ? calendar.reduce((best, day) => day.price < best.price ? day : best) : null

  const loadCalendar = async () => {
    setCalendarState('loading'); setCalendarError('')
    try {
      const data = await requestJson(`/api/flight-prices?${flightQuery(trip.origin, trip.destination, trip.date, trip.returnDate, trip.people)}`)
      if (!Array.isArray(data) || !data.every(isCalendarDay)) throw new Error('Der Preiskalender hat keine gültigen Daten geliefert.')
      setCalendar(data); setCalendarState('idle')
    } catch (error) {
      setCalendarError(error instanceof Error ? error.message : 'Der Preiskalender ist gerade nicht verfügbar.'); setCalendarState('error')
    }
  }

  const loadSplit = async () => {
    setSplitState('loading'); setSplitError('')
    try {
      const [outbound, inbound] = await Promise.all([oneWay(trip.origin, trip.destination, trip.date, trip.people), oneWay(trip.destination, trip.origin, trip.returnDate, trip.people)])
      const found = bestSplit(outbound, inbound)
      if (!found) { setSplitState('none'); return }
      setSplit(compareSplit(found, flights)); setSplitState('idle')
    } catch (error) {
      setSplitError(error instanceof Error ? error.message : 'Einzelflüge sind gerade nicht verfügbar.'); setSplitState('error')
    }
  }

  return <section className="price-check" aria-labelledby="price-check-title">
    <p className="eyebrow">PREIS-CHECK</p>
    <h3 id="price-check-title">Günstigster Flug: {chf(cheapest.price, currency)} mit {cheapest.airline}</h3>
    <ul className="price-facts">
      <li>{insights.count} Angebote verglichen{insights.sources.length ? ` (Quelle${insights.sources.length > 1 ? 'n' : ''}: ${insights.sources.map(source => PROVIDER_LABELS[source]).join(', ')})` : ''}.</li>
      {insights.count > 2 && insights.belowMedianPercent > 0 && <li>{insights.belowMedianPercent}% unter dem mittleren Preis dieser Suche ({chf(insights.median, currency)}).</li>}
      {insights.tradeOffs.map(item => <li key={item.kind}>
        {item.kind === 'direct' ? 'Direktflug' : 'Schnellster Flug'} mit {item.offer.airline}: {item.extra > 0 ? `${chf(item.extra, currency)} mehr` : 'gleicher Preis'}
        {item.savedMinutes > 0 ? `, ${readableMinutes(item.savedMinutes)} schneller` : ''}{item.savedStops > 0 ? `, ${item.savedStops} Umstieg${item.savedStops > 1 ? 'e' : ''} weniger` : ''}.
      </li>)}
    </ul>

    <div className="price-levers">
      <div>
        <p className="lever-title">Andere Tage</p>
        {!calendar && <button type="button" className="secondary-button" disabled={disabled || calendarState === 'loading'} onClick={() => void loadCalendar()}>{calendarState === 'loading' ? 'Preise werden geladen …' : 'Preise rund um dein Datum zeigen'}</button>}
        {calendarState === 'error' && <p role="status" className="subtle-note">{calendarError}</p>}
        {calendar && calendar.length === 0 && <p role="status" className="subtle-note">Für die Tage rund um dein Datum liefert der Anbieter keine Preise.</p>}
        {calendar && calendar.length > 0 && <div className="calendar-row" role="group" aria-label="Tiefstpreise pro Abflugtag">
          {calendar.map(day => {
            const current = day.date === trip.date
            return <button key={day.date} type="button" className={`calendar-day${day === cheapestDay ? ' is-cheapest' : ''}`} aria-pressed={current} disabled={disabled || current} onClick={() => onSearch(moveTrip(trip.date, trip.returnDate, day))}>
              <span>{dayLabel(day.date)}</span><strong>{chf(Math.round(day.price), day.currency)}</strong>{day === cheapestDay && <small>günstigster Tag</small>}
            </button>
          })}
        </div>}
        {calendar && calendar.length > 0 && <p className="subtle-note">Tiefstpreise laut Anbieter{trip.returnDate ? '; die Reisedauer bleibt gleich' : ''}. Ein Klick sucht die Flüge für diesen Tag.</p>}
      </div>
      {trip.returnDate && <div>
        <p className="lever-title">Zwei Einzelflüge statt Hin- und Rückflug</p>
        {!split && <button type="button" className="secondary-button" disabled={disabled || splitState === 'loading'} onClick={() => void loadSplit()}>{splitState === 'loading' ? 'Einzelflüge werden gesucht …' : 'Einzelflüge vergleichen'}</button>}
        {splitState === 'none' && <p role="status" className="subtle-note">Keine passenden Einzelflüge für beide Richtungen gefunden.</p>}
        {splitState === 'error' && <p role="status" className="subtle-note">{splitError}</p>}
        {split && <div role="status" className="split-result">
          <p><strong>{split.saving !== null && split.saving > 0 ? `${chf(split.saving, split.split.currency)} günstiger mit zwei Einzelflügen` : split.saving !== null ? `Hin- und Rückflug bleibt günstiger (Einzelflüge ${chf(-split.saving, split.split.currency)} teurer)` : 'Einzelflüge gefunden'}</strong></p>
          <p>Hinflug {split.split.outbound.airline}: {chf(split.split.outbound.price, split.split.currency)} · Rückflug {split.split.inbound.airline}: {chf(split.split.inbound.price, split.split.currency)} · zusammen {chf(split.split.total, split.split.currency)}</p>
          {split.saving !== null && split.saving > 0 && <div className="watch-actions">
            {!split.split.outbound.testData && <BookingLink url={split.split.outbound.bookingLink} label="Hinflug ansehen"/>}
            {!split.split.inbound.testData && <BookingLink url={split.split.inbound.bookingLink} label="Rückflug ansehen"/>}
          </div>}
          <p className="subtle-note">Zwei getrennte Tickets: Verspätet sich der Hinflug, ist der Rückflug nicht geschützt. Gepäck und Umbuchung gelten pro Ticket.</p>
        </div>}
      </div>}
      {(fromAirports.length > 0 || toAirports.length > 0) && <div>
        <p className="lever-title">Andere Flughäfen in der Nähe</p>
        <div className="chip-row">
          {fromAirports.map(airport => <button key={`from-${airport.code}`} type="button" className="filter-chip" disabled={disabled} onClick={() => onSearch({ origin: airport.code })}>Ab {airport.name} ({airport.code})</button>)}
          {toAirports.map(airport => <button key={`to-${airport.code}`} type="button" className="filter-chip" disabled={disabled} onClick={() => onSearch({ destination: airport.code })}>Nach {airport.name} ({airport.code})</button>)}
        </div>
      </div>}
    </div>
    {watch && <p><button type="button" className="secondary-button" disabled={watch.disabled || watch.saved} onClick={watch.onWatch}>{watch.saved ? '✓ Preis wird beobachtet' : `Preis beobachten (jetzt ${chf(cheapest.price, currency)})`}</button></p>}
    <p className="subtle-note">Alle Zahlen stammen aus den Angeboten dieser Suche, ohne Schätzung oder Umrechnung. Den Endpreis bestätigt der Anbieter.</p>
  </section>
}
