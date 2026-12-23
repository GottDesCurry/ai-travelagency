'use client'
import { useEffect, useState } from 'react'
import { analyseBestTime, isBestTimeResult, type BestTimeResult } from '@/lib/best-time'
import { daysBetween } from '@/lib/flight-calendar'
import { requestJson } from '@/lib/search-client'
import { localizeError } from '@/lib/error-i18n'
import { useI18n } from './I18nProvider'
import type { AlternativeSearch, SearchedTrip } from './PriceCheck'

/** Stored Aviasales prices are not bookable: only the difference to the cheapest is shown. */
const relative = (value: number, cheapest: number) => value <= cheapest ? '✓' : `+${Math.round((value / cheapest - 1) * 100)} %`
const dayLabel = (date: string, format: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString(format, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
// 2024-01-01 was a Monday, so day i of that week is weekday i (Monday = 0).
const weekdayName = (weekday: number, format: string, style: 'short' | 'long') => new Date(Date.UTC(2024, 0, 1 + weekday, 12)).toLocaleDateString(format, { weekday: style, timeZone: 'UTC' })

/**
 * «Beste Reisezeit»: median cached price per departure weekday and the cheapest days of the next
 * months for the searched route. Loaded on request (four Aviasales calls), never predicted.
 */
export default function BestTime({ trip, disabled, onSearch }: { trip: SearchedTrip; disabled?: boolean; onSearch: (change: AlternativeSearch) => void }) {
  const { t, format, locale } = useI18n()
  const [data, setData] = useState<BestTimeResult | null>(null)
  const [state, setState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle')
  const [error, setError] = useState('')
  const nights = trip.returnDate ? daysBetween(trip.date, trip.returnDate) : null

  // A new route or trip length needs a new evaluation.
  useEffect(() => { setData(null); setState('idle'); setError('') }, [trip.origin, trip.destination, nights])

  const load = async () => {
    setState('loading'); setError('')
    try {
      const params = new URLSearchParams({ origin: trip.origin, destination: trip.destination, ...(nights ? { nights: String(nights) } : {}) })
      const value = await requestJson(`/api/best-time?${params}`)
      if (!isBestTimeResult(value)) throw new Error(t('pc.calendarInvalid'))
      setData(value); setState('ready')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : ''); setState('error')
    }
  }

  const analysis = data?.configured ? { ...analyseBestTime(data), from: data.from, to: data.to } : null
  const widest = analysis ? Math.max(...analysis.weekdays.map(stat => Math.abs(stat.relative)), 1) : 1
  const signed = (value: number) => `${value > 0 ? '+' : value < 0 ? '−' : '±'}${Math.abs(value)}%`
  const route = `${trip.origin}–${trip.destination}`

  return <section className="price-check best-time" aria-labelledby="best-time-title">
    <p className="eyebrow">{t('bt.eyebrow')}</p>
    <h3 id="best-time-title">{t('bt.title')}</h3>
    {state !== 'ready' && <>
      <p className="subtle-note">{t('bt.intro', { route })}</p>
      <button type="button" className="secondary-button" disabled={disabled || state === 'loading'} onClick={() => void load()}>{state === 'loading' ? t('bt.loading') : t('bt.load')}</button>
      {state === 'error' && <p role="status" className="subtle-note">{error ? localizeError(error, locale, t) : t('bt.down')}</p>}
    </>}

    {data && !data.configured && <p role="status" className="subtle-note">{t('bt.unconfigured')}</p>}
    {analysis && analysis.covered === 0 && <p role="status" className="subtle-note">{t('bt.none')}</p>}
    {analysis && analysis.covered > 0 && <>
      <p className="best-time-verdict" role="status">{analysis.verdict === 'clear' && analysis.cheapestWeekday
        ? t('bt.clear', { weekday: weekdayName(analysis.cheapestWeekday.weekday, format, 'long'), percent: analysis.belowPercent })
        : analysis.verdict === 'even' ? t('bt.even', { percent: Math.max(analysis.belowPercent, 0) }) : t('bt.sparse', { n: analysis.covered })}</p>

      <div className="price-levers">
        <div>
          <p className="lever-title" id="best-time-weekdays">{t('bt.weekdayTitle')}</p>
          <ul className="weekday-bars" aria-labelledby="best-time-weekdays">
            {analysis.weekdays.map(stat => {
              const best = analysis.cheapestWeekday?.weekday === stat.weekday
              const name = weekdayName(stat.weekday, format, 'short')
              const detail = stat.count ? t('bt.barDetail', { day: weekdayName(stat.weekday, format, 'long'), relative: signed(stat.relative), n: stat.count }) : t('bt.barEmpty', { day: weekdayName(stat.weekday, format, 'long') })
              return <li key={stat.weekday} className={best ? 'is-cheapest' : undefined} title={detail}>
                <span className="weekday-bar-track" aria-hidden="true"><span className={`weekday-bar${stat.relative < 0 ? ' is-below' : ''}`} style={{ height: stat.count ? `${Math.max(Math.round(Math.abs(stat.relative) / widest * 50), 2)}%` : '0' }}/></span>
                <span className="weekday-name">{name}</span>
                <strong>{stat.count ? signed(stat.relative) : '–'}</strong>
                <small>{stat.count === 1 ? t('bt.countOne') : t('bt.count', { n: stat.count })}</small>
                {best && <small className="weekday-best">{t('bt.cheapestWeekday')}</small>}
                <span className="sr-only">{detail}</span>
              </li>
            })}
          </ul>
        </div>
        <div>
          <p className="lever-title">{t('bt.cheapestTitle')}</p>
          <div className="calendar-row" role="group" aria-label={t('bt.cheapestTitle')}>
            {analysis.cheapestDays.map((day, index) => {
              const current = day.date === trip.date
              return <button key={day.date} type="button" className={`calendar-day${index === 0 ? ' is-cheapest' : ''}`} aria-pressed={current} disabled={disabled || current} onClick={() => onSearch({ date: day.date, returnDate: day.returnDate ?? '' })}>
                <span>{dayLabel(day.date, format)}</span><strong>{relative(day.price, analysis.cheapestDays[0].price)}</strong>{current ? <small>{t('flex.yourDay')}</small> : index === 0 ? <small>{t('pc.cheapestDay')}</small> : null}
              </button>
            })}
          </div>
        </div>
      </div>
      <p className="subtle-note">{t('bt.coverage', { covered: analysis.covered, total: analysis.total, from: dayLabel(analysis.from, format), to: dayLabel(analysis.to, format) })} {nights ? t('bt.roundTrip', { n: nights }) : t('bt.oneWay')}</p>
      <p className="subtle-note">{t('bt.method')} {t('bt.note')}</p>
    </>}
  </section>
}
