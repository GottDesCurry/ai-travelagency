'use client'
import { useEffect, useState } from 'react'
import { PROVIDER_LABELS, isFlightOffer, type FlightOffer } from '@/lib/flight-offers'
import { bestSplit, compareSplit, type SplitComparison } from '@/lib/split-tickets'
import BookingLink from './BookingLink'
import { priceInsights } from '@/lib/price-insights'
import { nearbyAirports } from '@/lib/nearby-airports'
import { isCalendarDay, moveTrip, type CalendarDay } from '@/lib/flight-calendar'
import { requestJson } from '@/lib/search-client'
import { flightQuery } from '@/lib/trip-search'
import { useI18n } from './I18nProvider'
import { localizeError } from '@/lib/error-i18n'

export interface SearchedTrip { origin: string; destination: string; date: string; returnDate: string; people: number }
export interface AlternativeSearch { origin?: string; destination?: string; date?: string; returnDate?: string; people?: number }

const amount = (value: number, currency: string, format: string) => `${currency} ${value.toLocaleString(format, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`
const dayLabel = (date: string, format: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString(format, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })

/** «Preis-Check»: how good the cheapest offer is, what a little more money buys, and where it may be cheaper. */
export interface WatchControl { saved: boolean; disabled?: boolean; onWatch: () => void }
async function oneWay(origin: string, destination: string, date: string, people: number, invalid: string): Promise<FlightOffer[]> {
  const data = await requestJson(`/api/flights-aggregated?${flightQuery(origin, destination, date, '', people)}`)
  if (!Array.isArray(data) || !data.every(isFlightOffer)) throw new Error(invalid)
  return data
}

export default function PriceCheck({ flights, trip, disabled, onSearch, watch }: { flights: FlightOffer[]; trip: SearchedTrip; disabled?: boolean; onSearch: (change: AlternativeSearch) => void; watch?: WatchControl }) {
  const { t, format, locale } = useI18n()
  const chf = (value: number, currency: string) => amount(value, currency, format)
  const minutesText = (total: number) => { const h = Math.floor(total / 60), m = total % 60; return h ? `${h} ${t('unit.hours')}${m ? ` ${m} ${t('unit.minutes')}` : ''}` : `${m} ${t('unit.minutes')}` }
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
      if (!Array.isArray(data) || !data.every(isCalendarDay)) throw new Error(t('pc.calendarInvalid'))
      setCalendar(data); setCalendarState('idle')
    } catch (error) {
      setCalendarError(error instanceof Error ? error.message : t('pc.calendarDown')); setCalendarState('error')
    }
  }

  const loadSplit = async () => {
    setSplitState('loading'); setSplitError('')
    try {
      const [outbound, inbound] = await Promise.all([oneWay(trip.origin, trip.destination, trip.date, trip.people, t('pc.invalidOffers')), oneWay(trip.destination, trip.origin, trip.returnDate, trip.people, t('pc.invalidOffers'))])
      const found = bestSplit(outbound, inbound)
      if (!found) { setSplitState('none'); return }
      setSplit(compareSplit(found, flights)); setSplitState('idle')
    } catch (error) {
      setSplitError(error instanceof Error ? error.message : t('pc.splitDown')); setSplitState('error')
    }
  }

  return <section className="price-check" aria-labelledby="price-check-title">
    <p className="eyebrow">{t('pc.eyebrow')}</p>
    <h3 id="price-check-title">{t('pc.cheapest', { amount: chf(cheapest.price, currency), airline: cheapest.airline })}</h3>
    <ul className="price-facts">
      <li>{t('pc.compared', { n: insights.count })}{insights.sources.length ? ` (${t(insights.sources.length > 1 ? 'pc.sources' : 'pc.source', { names: insights.sources.map(source => PROVIDER_LABELS[source]).join(', ') })})` : ''}.</li>
      {insights.count > 2 && insights.belowMedianPercent > 0 && <li>{t('pc.belowMedian', { percent: insights.belowMedianPercent, amount: chf(insights.median, currency) })}</li>}
      {insights.tradeOffs.map(item => <li key={item.kind}>
        {t(item.kind === 'direct' ? 'pc.direct' : 'pc.fastest', { airline: item.offer.airline })}: {item.extra > 0 ? t('pc.more', { amount: chf(item.extra, currency) }) : t('pc.samePrice')}
        {item.savedMinutes > 0 ? `, ${t('pc.faster', { time: minutesText(item.savedMinutes) })}` : ''}{item.savedStops > 0 ? `, ${item.savedStops > 1 ? t('pc.fewerStops', { n: item.savedStops }) : t('pc.fewerStop')}` : ''}.
      </li>)}
    </ul>

    <div className="price-levers">
      <div>
        <p className="lever-title">{t('pc.otherDays')}</p>
        {!calendar && <button type="button" className="secondary-button" disabled={disabled || calendarState === 'loading'} onClick={() => void loadCalendar()}>{calendarState === 'loading' ? t('pc.loadingPrices') : t('pc.showDays')}</button>}
        {calendarState === 'error' && <p role="status" className="subtle-note">{localizeError(calendarError, locale, t)}</p>}
        {calendar && calendar.length === 0 && <p role="status" className="subtle-note">{t('pc.noDays')}</p>}
        {calendar && calendar.length > 0 && <div className="calendar-row" role="group" aria-label={t('pc.dayGroup')}>
          {calendar.map(day => {
            const current = day.date === trip.date
            return <button key={day.date} type="button" className={`calendar-day${day === cheapestDay ? ' is-cheapest' : ''}`} aria-pressed={current} disabled={disabled || current} onClick={() => onSearch(moveTrip(trip.date, trip.returnDate, day))}>
              <span>{dayLabel(day.date, format)}</span><strong>{chf(Math.round(day.price), day.currency)}</strong>{day === cheapestDay && <small>{t('pc.cheapestDay')}</small>}
            </button>
          })}
        </div>}
        {calendar && calendar.length > 0 && <p className="subtle-note">{t(trip.returnDate ? 'pc.daysNoteReturn' : 'pc.daysNote')}</p>}
      </div>
      {trip.returnDate && <div>
        <p className="lever-title">{t('pc.splitTitle')}</p>
        {!split && <button type="button" className="secondary-button" disabled={disabled || splitState === 'loading'} onClick={() => void loadSplit()}>{splitState === 'loading' ? t('pc.splitLoading') : t('pc.splitCompare')}</button>}
        {splitState === 'none' && <p role="status" className="subtle-note">{t('pc.splitNone')}</p>}
        {splitState === 'error' && <p role="status" className="subtle-note">{localizeError(splitError, locale, t)}</p>}
        {split && <div role="status" className="split-result">
          <p><strong>{split.saving !== null && split.saving > 0 ? t('pc.splitCheaper', { amount: chf(split.saving, split.split.currency) }) : split.saving !== null ? t('pc.splitDearer', { amount: chf(-split.saving, split.split.currency) }) : t('pc.splitFound')}</strong></p>
          <p>{t('pc.splitDetail', { outAirline: split.split.outbound.airline, outPrice: chf(split.split.outbound.price, split.split.currency), inAirline: split.split.inbound.airline, inPrice: chf(split.split.inbound.price, split.split.currency), total: chf(split.split.total, split.split.currency) })}</p>
          {split.saving !== null && split.saving > 0 && <div className="watch-actions">
            {!split.split.outbound.testData && <BookingLink url={split.split.outbound.bookingLink} label={t('pc.viewOutbound')}/>}
            {!split.split.inbound.testData && <BookingLink url={split.split.inbound.bookingLink} label={t('pc.viewInbound')}/>}
          </div>}
          <p className="subtle-note">{t('pc.splitWarning')}</p>
        </div>}
      </div>}
      {(fromAirports.length > 0 || toAirports.length > 0) && <div>
        <p className="lever-title">{t('pc.nearby')}</p>
        <div className="chip-row">
          {fromAirports.map(airport => <button key={`from-${airport.code}`} type="button" className="filter-chip" disabled={disabled} onClick={() => onSearch({ origin: airport.code })}>{t('pc.from', { name: airport.name, code: airport.code })}</button>)}
          {toAirports.map(airport => <button key={`to-${airport.code}`} type="button" className="filter-chip" disabled={disabled} onClick={() => onSearch({ destination: airport.code })}>{t('pc.to', { name: airport.name, code: airport.code })}</button>)}
        </div>
      </div>}
    </div>
    {watch && <p><button type="button" className="secondary-button" disabled={watch.disabled || watch.saved} onClick={watch.onWatch}>{watch.saved ? t('pc.watching') : t('pc.watch', { amount: chf(cheapest.price, currency) })}</button></p>}
    <p className="subtle-note">{t('pc.note')}</p>
  </section>
}
