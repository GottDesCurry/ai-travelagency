'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useI18n } from '@/components/I18nProvider'
import { airports } from '@/lib/city-lookup'
import { countryCode } from '@/lib/country-codes'
import { localCityName } from '@/lib/city-names'
import { aviasalesFoundDay, foundDayLabel, partnerRedirect } from '@/lib/affiliate'
import { requestJson } from '@/lib/search-client'
import { searchLink } from '@/lib/explore'
import { exploreText } from '@/lib/i18n-explore'
import { addDays } from '@/lib/trip-planner'
import { isWeekendResult, upcomingWeekends, WEEKEND_COUNT, type WeekendResult } from '@/lib/weekends'
import { weekendText, type WeekendKey } from '@/lib/i18n-weekend'

const BUDGETS = [100, 150, 200, 300, 500] as const
const SWISS = ['ZRH', 'GVA', 'BSL', 'BRN', 'LUG']

interface Choice { origin: string; budget: string; weekend: string; people: number }

/** «Wochenend-Trips»: cheapest cached Fri/Sat → Sun/Mon round trips over the next weekends. */
export default function WeekendPage() {
  const { locale, format } = useI18n()
  const w = (key: WeekendKey, vars?: Record<string, string | number>) => weekendText(locale, key, vars)
  const [today, setToday] = useState('')
  const [choice, setChoice] = useState<Choice>({ origin: 'ZRH', budget: '200', weekend: 'all', people: 1 })
  const [result, setResult] = useState<WeekendResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const active = useRef<AbortController | null>(null)
  useEffect(() => () => active.current?.abort(), [])
  useEffect(() => { setToday(new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Zurich' })) }, [])

  const city = (code: string, fallback: string) => localCityName(code, fallback, locale)
  const origins = [
    ...SWISS.flatMap(code => airports.filter(item => item.code === code)),
    ...airports.filter(item => !SWISS.includes(item.code)).sort((a, b) => city(a.code, a.city).localeCompare(city(b.code, b.city), format)),
  ]
  const regions = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames([format], { type: 'region' }) : null
  const country = (name: string) => { const code = countryCode(name); return (code && regions?.of(code)) || name }
  const money = (amount: number, currency: string) => `${currency} ${Math.round(amount).toLocaleString(format)}`
  const foundOn = (link: string) => { const found = aviasalesFoundDay(link); return found ? foundDayLabel(found, format) : null }
  const day = (value: string) => new Date(`${value}T12:00:00Z`).toLocaleDateString(format, { day: 'numeric', month: 'short', timeZone: 'UTC' })
  const weekdayDay = (value: string, time?: string) => `${new Date(`${value}T12:00:00Z`).toLocaleDateString(format, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })}${time ? ` ${time}` : ''}`
  const weekendLabel = (friday: string) => `${day(friday)} – ${day(addDays(friday, 3))}`
  const nightsText = (n: number) => n === 1 ? w('night') : w('nightsN', { n })
  const weekends = today ? upcomingWeekends(today) : []
  const set = (change: Partial<Choice>) => setChoice(current => ({ ...current, ...change }))

  const search = async () => {
    active.current?.abort()
    const controller = new AbortController()
    active.current = controller
    setLoading(true); setError('')
    const params = new URLSearchParams({ origin: choice.origin, weekend: choice.weekend, ...(choice.budget ? { budget: choice.budget } : {}) })
    try {
      const data = await requestJson(`/api/weekends?${params}`, { signal: controller.signal })
      if (!isWeekendResult(data)) throw new Error('invalid')
      setResult(data)
    } catch {
      if (controller.signal.aborted) return
      setResult(null); setError(w('error'))
    } finally { if (active.current === controller) setLoading(false) }
  }

  const originName = (code: string) => city(code, airports.find(item => item.code === code)?.city ?? code)
  return <section className="section-wrap" aria-labelledby="weekend-title">
    <div className="section-heading"><div><p className="eyebrow">{w('eyebrow')}</p><h1 id="weekend-title">{w('title')}</h1></div><p>{w('intro')}</p></div>
    <div className="planner-card">
      <form onSubmit={event => { event.preventDefault(); void search() }} aria-label={w('formLabel')}>
        <div className="field-grid explore-fields weekend-fields">
          <label htmlFor="weekend-origin"><span className="field-label">{w('from')}</span>
            <select id="weekend-origin" className="travel-input" value={choice.origin} onChange={event => set({ origin: event.target.value })}>
              {origins.map(item => <option key={item.code} value={item.code}>{city(item.code, item.city)} ({item.code})</option>)}
            </select></label>
          <label htmlFor="weekend-budget"><span className="field-label">{w('budget')}</span>
            <select id="weekend-budget" className="travel-input" value={choice.budget} onChange={event => set({ budget: event.target.value })}>
              <option value="">{w('budgetNone')}</option>
              {BUDGETS.map(amount => <option key={amount} value={String(amount)}>{w('budgetUpTo', { amount })}</option>)}
            </select></label>
          <label htmlFor="weekend-when"><span className="field-label">{w('weekend')}</span>
            <select id="weekend-when" className="travel-input" value={choice.weekend} onChange={event => set({ weekend: event.target.value })}>
              <option value="all">{w('allWeekends', { n: WEEKEND_COUNT })}</option>
              {weekends.map(friday => <option key={friday} value={friday}>{weekendLabel(friday)}</option>)}
            </select></label>
          <label htmlFor="weekend-people"><span className="field-label">{w('people')}</span>
            <input id="weekend-people" type="number" min={1} max={9} step={1} className="travel-input" value={choice.people} onChange={event => set({ people: Math.min(9, Math.max(1, Math.round(Number(event.target.value)) || 1)) })}/></label>
        </div>
        <p className="subtle-note">{w('rule')}</p>
        <button type="submit" className="primary-button" disabled={loading} aria-busy={loading}>{loading ? w('loading') : w('submit')} <span aria-hidden="true">↗</span></button>
      </form>
      <p role="status" aria-atomic="true" className="loading-state">{loading ? w('loading') : result ? (result.trips.length === 1 ? w('countOne', { origin: originName(result.origin) }) : w('count', { n: result.trips.length, origin: originName(result.origin) })) : ''}</p>
      {error && <p role="alert" className="notice">{error}</p>}
    </div>
    {result && !loading && <div className="explore-results">
      {!result.configured && <p className="notice notice-warning">{w('notConfigured')}</p>}
      {result.configured && result.trips.length === 0 && <p className="notice notice-warning">{result.aboveBudget > 0 ? w('emptyBudget', { n: result.aboveBudget }) : w('empty')}</p>}
      {result.trips.length > 0 && <>
        <ul className="explore-grid">
          {result.trips.map(item => <li key={item.code} className="explore-card weekend-card">
            <div>
              <h2>{city(item.code, item.city)}</h2>
              <p className="subtle-note">{country(item.country)} · {item.code}</p>
            </div>
            <p className="explore-price">{w('priceFrom', { amount: money(item.flight.price, item.flight.currency) })}</p>
            {foundOn(item.flight.link) && <p className="subtle-note">{w('found', { date: foundOn(item.flight.link) ?? '' })}</p>}
            <p className="subtle-note">{w('priceNote')}</p>
            <p className="weekend-dates">{w('stay', { from: weekdayDay(item.date, item.departureTime), to: weekdayDay(item.returnDate, item.returnTime), nights: nightsText(item.nights) })}</p>
            <div className="watch-actions">
              <a className="secondary-button" href={searchLink(result.origin, item, choice.people)} aria-label={w('searchLabel', { city: city(item.code, item.city) })}>{w('search')}</a>
              <a href={partnerRedirect(item.flight.link)} target="_blank" rel="sponsored noopener noreferrer" className="text-button">{w('view')}</a>
              <span className="partner-badge">{w('partner')}</span>
            </div>
          </li>)}
        </ul>
        {result.aboveBudget > 0 && <p className="subtle-note">{w('above', { n: result.aboveBudget })}</p>}
        <p className="subtle-note">{w('cachedNote')}</p>
      </>}
      <p className="explore-teaser"><Link href="/reiseziele" className="text-link">{exploreText(locale, 'teaser')} <span aria-hidden="true">→</span></Link></p>
    </div>}
  </section>
}
