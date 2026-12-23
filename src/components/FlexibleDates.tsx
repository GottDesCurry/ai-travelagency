'use client'
import { useEffect, useState } from 'react'
import { isCalendarDay, moveTrip, shiftDate, type CalendarDay } from '@/lib/flight-calendar'
import { FLEX_DAYS, isFlexDatesResult, type FlexDatesResult, type FlexPrice } from '@/lib/flex-dates'
import { requestJson } from '@/lib/search-client'
import { flightQuery } from '@/lib/trip-search'
import { localizeError } from '@/lib/error-i18n'
import { useI18n } from './I18nProvider'
import type { AlternativeSearch, SearchedTrip } from './PriceCheck'

const amount = (value: number, currency: string, format: string) => `${currency} ${Math.round(value).toLocaleString(format)}`
/** Stored Aviasales prices are not bookable: only the difference to the cheapest is shown. */
const relative = (value: number, cheapest: number) => value <= cheapest ? '✓' : `+${Math.round((value / cheapest - 1) * 100)} %`
const dayLabel = (date: string, format: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString(format, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
const monthLabel = (month: string, format: string) => new Date(`${month}-15T12:00:00Z`).toLocaleDateString(format, { month: 'short', year: 'numeric', timeZone: 'UTC' })
const cheapestOf = <T extends { price: number }>(items: T[]): T | null => items.length ? items.reduce((best, item) => item.price < best.price ? item : best) : null
const asDay = (price: FlexPrice): CalendarDay => ({ date: price.date, ...(price.returnDate ? { returnDate: price.returnDate } : {}), price: price.price, currency: price.currency })

/**
 * Flexible dates: cheapest price per day (±3 days) and per month, loaded right after a flight
 * search from the free Aviasales cache. A click searches the flights for that day. Without
 * Travelpayouts the older Booking.com price calendar stays available on request.
 */
export default function FlexibleDates({ trip, disabled, onSearch }: { trip: SearchedTrip; disabled?: boolean; onSearch: (change: AlternativeSearch) => void }) {
  const { t, format, locale } = useI18n()
  const [data, setData] = useState<FlexDatesResult | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState('')
  const [booking, setBooking] = useState<CalendarDay[] | null>(null)
  const [bookingState, setBookingState] = useState<'idle' | 'loading' | 'error'>('idle')

  useEffect(() => {
    setData(null); setState('loading'); setError(''); setBooking(null); setBookingState('idle')
    let active = true
    const params = new URLSearchParams({ origin: trip.origin, destination: trip.destination, date: trip.date, ...(trip.returnDate ? { returnDate: trip.returnDate } : {}) })
    requestJson(`/api/flex-dates?${params}`)
      .then(value => {
        if (!active) return
        if (!isFlexDatesResult(value)) throw new Error('')
        setData(value); setState('ready')
      })
      .catch((reason: unknown) => { if (active) { setError(reason instanceof Error ? reason.message : ''); setState('error') } })
    return () => { active = false }
  }, [trip.origin, trip.destination, trip.date, trip.returnDate])

  const loadBooking = async () => {
    setBookingState('loading')
    try {
      const value = await requestJson(`/api/flight-prices?${flightQuery(trip.origin, trip.destination, trip.date, trip.returnDate, trip.people)}`)
      if (!Array.isArray(value) || !value.every(isCalendarDay)) throw new Error(t('pc.calendarInvalid'))
      setBooking(value); setBookingState('idle')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t('pc.calendarDown')); setBookingState('error')
    }
  }

  const go = (day: CalendarDay) => onSearch(moveTrip(trip.date, trip.returnDate, day))
  const nights = trip.returnDate ? Math.round((Date.parse(trip.returnDate) - Date.parse(trip.date)) / 86400000) : 0

  // Seven days around the searched date, also those without a stored price.
  const window = Array.from({ length: FLEX_DAYS * 2 + 1 }, (_, i) => shiftDate(trip.date, i - FLEX_DAYS))
  const byDate = new Map((data?.days ?? []).map(day => [day.date, day]))
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Zurich' })
  const shownDays = window.filter(date => date >= today)
  const cheapestDay = cheapestOf(data?.days ?? [])
  const cheapestMonth = cheapestOf(data?.months ?? [])

  return <section className="price-check flex-dates" aria-labelledby="flex-dates-title">
    <p className="eyebrow">{t('flex.eyebrow')}</p>
    <h3 id="flex-dates-title">{t('flex.title')}</h3>
    {state === 'loading' && <p role="status" className="subtle-note">{t('flex.loading')}</p>}
    {state === 'error' && <p role="status" className="subtle-note">{error ? localizeError(error, locale, t) : t('pc.calendarDown')}</p>}

    {data && !data.configured && <div>
      {!booking && <button type="button" className="secondary-button" disabled={disabled || bookingState === 'loading'} onClick={() => void loadBooking()}>{bookingState === 'loading' ? t('pc.loadingPrices') : t('pc.showDays')}</button>}
      {bookingState === 'error' && <p role="status" className="subtle-note">{localizeError(error, locale, t)}</p>}
      {booking && booking.length === 0 && <p role="status" className="subtle-note">{t('pc.noDays')}</p>}
      {booking && booking.length > 0 && <div className="calendar-row" role="group" aria-label={t('pc.dayGroup')}>
        {booking.map(day => {
          const current = day.date === trip.date, best = day === cheapestOf(booking)
          return <button key={day.date} type="button" className={`calendar-day${best ? ' is-cheapest' : ''}`} aria-pressed={current} disabled={disabled || current} onClick={() => go(day)}>
            <span>{dayLabel(day.date, format)}</span><strong>{amount(day.price, day.currency, format)}</strong>{best && <small>{t('pc.cheapestDay')}</small>}
          </button>
        })}
      </div>}
      {booking && booking.length > 0 && <p className="subtle-note">{t(trip.returnDate ? 'pc.daysNoteReturn' : 'pc.daysNote')}</p>}
    </div>}

    {data?.configured && <div className="price-levers">
      <div>
        <p className="lever-title">{t('flex.daysTitle')}</p>
        {data.days.length === 0 ? <p role="status" className="subtle-note">{t('flex.noDays')}</p> : <div className="calendar-row" role="group" aria-label={t('pc.dayGroup')}>
          {shownDays.map(date => {
            const price = byDate.get(date), current = date === trip.date, best = price !== undefined && price === cheapestDay
            return <button key={date} type="button" className={`calendar-day${best ? ' is-cheapest' : ''}`} aria-pressed={current} disabled={disabled || current || !price} onClick={() => price && go(asDay(price))}>
              <span>{dayLabel(date, format)}</span>
              <strong>{price && cheapestDay ? relative(price.price, cheapestDay.price) : '–'}</strong>
              {best ? <small>{t('pc.cheapestDay')}</small> : current ? <small>{t('flex.yourDay')}</small> : null}
            </button>
          })}
        </div>}
      </div>
      <div>
        <p className="lever-title">{t('flex.monthsTitle')}</p>
        {data.months.length === 0 ? <p role="status" className="subtle-note">{t('flex.noMonths')}</p> : <>
          <div className="calendar-row" role="group" aria-label={t('flex.monthGroup')}>
            {data.months.map(month => {
              const best = month === cheapestMonth, current = month.month === trip.date.slice(0, 7)
              return <button key={month.month} type="button" className={`calendar-day${best ? ' is-cheapest' : ''}`} aria-pressed={current} disabled={disabled} title={t('flex.monthDay', { day: dayLabel(month.date, format) })} onClick={() => go(asDay(month))}>
                <span>{monthLabel(month.month, format)}</span><strong>{cheapestMonth ? relative(month.price, cheapestMonth.price) : '–'}</strong>{best && <small>{t('flex.cheapestMonth')}</small>}
              </button>
            })}
          </div>
          <p className="subtle-note">{trip.returnDate ? (data.roundTripMonths ? t('flex.monthsRound', { n: nights }) : t('flex.monthsOutbound', { n: nights })) : t('flex.monthsOneWay')}</p>
        </>}
      </div>
    </div>}
    {data?.configured && (data.days.length > 0 || data.months.length > 0) && <p className="subtle-note">{t('flex.note')}</p>}
  </section>
}
