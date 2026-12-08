'use client'
import { useEffect, useState } from 'react'
import type { FlightOffer } from '@/lib/flight-offers'
import { PROVIDER_LABELS } from '@/lib/flight-offers'
import { priceInsights, readableMinutes } from '@/lib/price-insights'
import { nearbyAirports } from '@/lib/nearby-airports'
import { isCalendarDay, moveTrip, type CalendarDay } from '@/lib/flight-calendar'
import { requestJson } from '@/lib/search-client'
import { flightQuery } from '@/lib/trip-search'

export interface SearchedTrip { origin: string; destination: string; date: string; returnDate: string; people: number }
export interface AlternativeSearch { origin?: string; destination?: string; date?: string; returnDate?: string }

const chf = (value: number, currency: string) => `${currency} ${value.toLocaleString('de-CH', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`
const dayLabel = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString('de-CH', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })

/** «Preis-Check»: how good the cheapest offer is, what a little more money buys, and where it may be cheaper. */
export default function PriceCheck({ flights, trip, disabled, onSearch }: { flights: FlightOffer[]; trip: SearchedTrip; disabled?: boolean; onSearch: (change: AlternativeSearch) => void }) {
  const insights = priceInsights(flights)
  const [calendar, setCalendar] = useState<CalendarDay[] | null>(null)
  const [calendarState, setCalendarState] = useState<'idle' | 'loading' | 'error'>('idle')
  const [calendarError, setCalendarError] = useState('')
  const tripKey = `${trip.origin}-${trip.destination}-${trip.date}-${trip.returnDate}-${trip.people}`
  useEffect(() => { setCalendar(null); setCalendarState('idle'); setCalendarError('') }, [tripKey])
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
      {(fromAirports.length > 0 || toAirports.length > 0) && <div>
        <p className="lever-title">Andere Flughäfen in der Nähe</p>
        <div className="chip-row">
          {fromAirports.map(airport => <button key={`from-${airport.code}`} type="button" className="filter-chip" disabled={disabled} onClick={() => onSearch({ origin: airport.code })}>Ab {airport.name} ({airport.code})</button>)}
          {toAirports.map(airport => <button key={`to-${airport.code}`} type="button" className="filter-chip" disabled={disabled} onClick={() => onSearch({ destination: airport.code })}>Nach {airport.name} ({airport.code})</button>)}
        </div>
      </div>}
    </div>
    <p className="subtle-note">Alle Zahlen stammen aus den Angeboten dieser Suche, ohne Schätzung oder Umrechnung. Den Endpreis bestätigt der Anbieter.</p>
  </section>
}
