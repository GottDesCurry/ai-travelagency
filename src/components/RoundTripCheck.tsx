'use client'
import { useId, useState } from 'react'
import LivePrice from './LivePrice'
import { useI18n } from './I18nProvider'

const DAY = 24 * 60 * 60 * 1000
const addDays = (date: string, days: number) => new Date(Date.parse(`${date}T12:00:00Z`) + days * DAY).toISOString().slice(0, 10)
const nightsBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / DAY)

// Round-trip check on route pages: the traveller picks both days, then one live check (Google
// Flights, one SerpApi search) shows the bookable round-trip price. Nothing is asked before the
// button is pressed, and changing a day resets the result.
export default function RoundTripCheck({ origin, destination, date, nights = 4 }: { origin: string; destination: string; date?: string; nights?: number }) {
  const { t } = useI18n()
  const id = useId()
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Zurich' })
  // Without a suggested day (or a stale one) start three weeks ahead.
  const start = date && date > today ? date : addDays(today, 21)
  const [out, setOut] = useState(start)
  const [back, setBack] = useState(addDays(start, nights))
  const count = out && back ? nightsBetween(out, back) : 0
  const changeOut = (value: string) => {
    // Keep the trip length when the outbound day moves.
    if (value && count > 0) setBack(addDays(value, count))
    setOut(value)
  }
  return <div className="round-trip-check offer-card">
    <h3 className="route-subtitle">{t('rt.title')}</h3>
    <div className="round-trip-fields">
      <label htmlFor={`${id}-out`}>{t('rt.out')}<input id={`${id}-out`} type="date" value={out} min={today} onChange={event => changeOut(event.target.value)}/></label>
      <label htmlFor={`${id}-back`}>{t('rt.back')}<input id={`${id}-back`} type="date" value={back} min={out || today} onChange={event => setBack(event.target.value)}/></label>
      {count > 0 && <span className="price-note">{t('rt.nights', { n: count })}</span>}
    </div>
    {count > 0 && out >= today
      ? <LivePrice key={`${out}_${back}`} origin={origin} destination={destination} date={out} returnDate={back}/>
      : <p className="price-note" role="alert">{t('rt.invalid')}</p>}
  </div>
}
