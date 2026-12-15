'use client'
import { useEffect, useRef, useState } from 'react'
import { useI18n } from '@/components/I18nProvider'
import { airports } from '@/lib/city-lookup'
import { countryCode } from '@/lib/country-codes'
import { localCityName } from '@/lib/city-names'
import { aviasalesFoundDay, foundDayLabel, partnerRedirect } from '@/lib/affiliate'
import { requestJson } from '@/lib/search-client'
import { EXPLORE_DEFAULT_NIGHTS, EXPLORE_NIGHTS, isExploreResult, searchLink, type ExploreResult } from '@/lib/explore'
import { exploreText, type ExploreKey } from '@/lib/i18n-explore'

const BUDGETS = [100, 150, 200, 300, 500, 800, 1200] as const
const SWISS = ['ZRH', 'GVA', 'BSL', 'BRN', 'LUG']

interface Choice { origin: string; budget: string; month: string; nights: number; people: number }

/** «Reiseziele für dein Budget»: cheapest cached round trips from one origin, sorted by price. */
export default function ExplorePage() {
  const { locale, format } = useI18n()
  const x = (key: ExploreKey, vars?: Record<string, string | number>) => exploreText(locale, key, vars)
  const [today, setToday] = useState('')
  const [choice, setChoice] = useState<Choice>({ origin: 'ZRH', budget: '', month: 'flex', nights: EXPLORE_DEFAULT_NIGHTS, people: 1 })
  const [result, setResult] = useState<ExploreResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const active = useRef<AbortController | null>(null)
  useEffect(() => () => active.current?.abort(), [])
  useEffect(() => { setToday(new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Zurich' })) }, [])

  const city = (code: string, fallback: string) => localCityName(code, fallback, locale)
  // Origins: Swiss airports first, then all other airports of our list by city name.
  const origins = [
    ...SWISS.flatMap(code => airports.filter(item => item.code === code)),
    ...airports.filter(item => !SWISS.includes(item.code)).sort((a, b) => city(a.code, a.city).localeCompare(city(b.code, b.city), format)),
  ]
  const regions = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames([format], { type: 'region' }) : null
  const country = (name: string) => { const code = countryCode(name); return (code && regions?.of(code)) || name }
  const money = (amount: number, currency: string) => `${currency} ${Math.round(amount).toLocaleString(format)}`
  const foundOn = (link: string) => { const found = aviasalesFoundDay(link); return found ? foundDayLabel(found, format) : null }
  const day = (value: string) => new Date(`${value}T12:00:00Z`).toLocaleDateString(format, { day: 'numeric', month: 'short', timeZone: 'UTC' })
  const monthLabel = (month: string) => new Date(`${month}-01T12:00:00Z`).toLocaleDateString(format, { month: 'long', year: 'numeric', timeZone: 'UTC' })
  const nightsText = (n: number) => n === 1 ? x('night') : x('nightsN', { n })
  const months = today ? Array.from({ length: 12 }, (_, index) => {
    const [year, month] = today.split('-').map(Number)
    const value = new Date(Date.UTC(year, month - 1 + index, 1))
    return value.toISOString().slice(0, 7)
  }) : []
  const set = (change: Partial<Choice>) => setChoice(current => ({ ...current, ...change }))

  const search = async () => {
    active.current?.abort()
    const controller = new AbortController()
    active.current = controller
    setLoading(true); setError('')
    const params = new URLSearchParams({ origin: choice.origin, month: choice.month, nights: String(choice.nights), ...(choice.budget ? { budget: choice.budget } : {}) })
    try {
      const data = await requestJson(`/api/explore?${params}`, { signal: controller.signal })
      if (!isExploreResult(data)) throw new Error('invalid')
      setResult(data)
    } catch {
      if (controller.signal.aborted) return
      setResult(null); setError(x('error'))
    } finally { if (active.current === controller) setLoading(false) }
  }

  const originName = (code: string) => city(code, airports.find(item => item.code === code)?.city ?? code)
  return <section className="section-wrap" aria-labelledby="explore-title">
    <div className="section-heading"><div><p className="eyebrow">{x('eyebrow')}</p><h1 id="explore-title">{x('title')}</h1></div><p>{x('intro')}</p></div>
    <div className="planner-card">
      <form onSubmit={event => { event.preventDefault(); void search() }} aria-label={x('formLabel')}>
        <div className="field-grid explore-fields">
          <label htmlFor="explore-origin"><span className="field-label">{x('from')}</span>
            <select id="explore-origin" className="travel-input" value={choice.origin} onChange={event => set({ origin: event.target.value })}>
              {origins.map(item => <option key={item.code} value={item.code}>{city(item.code, item.city)} ({item.code})</option>)}
            </select></label>
          <label htmlFor="explore-budget"><span className="field-label">{x('budget')}</span>
            <select id="explore-budget" className="travel-input" value={choice.budget} onChange={event => set({ budget: event.target.value })}>
              <option value="">{x('budgetNone')}</option>
              {BUDGETS.map(amount => <option key={amount} value={String(amount)}>{x('budgetUpTo', { amount })}</option>)}
            </select></label>
          <label htmlFor="explore-month"><span className="field-label">{x('month')}</span>
            <select id="explore-month" className="travel-input" value={choice.month} onChange={event => set({ month: event.target.value })}>
              <option value="flex">{x('flexible')}</option>
              {months.map(month => <option key={month} value={month}>{monthLabel(month)}</option>)}
            </select></label>
          <label htmlFor="explore-nights"><span className="field-label">{x('nights')}</span>
            <select id="explore-nights" className="travel-input" value={choice.nights} onChange={event => set({ nights: Number(event.target.value) })}>
              {EXPLORE_NIGHTS.map(n => <option key={n} value={n}>{x('nightsOption', { n })}</option>)}
            </select></label>
          <label htmlFor="explore-people"><span className="field-label">{x('people')}</span>
            <input id="explore-people" type="number" min={1} max={9} step={1} className="travel-input" value={choice.people} onChange={event => set({ people: Math.min(9, Math.max(1, Math.round(Number(event.target.value)) || 1)) })}/></label>
        </div>
        <button type="submit" className="primary-button" disabled={loading} aria-busy={loading}>{loading ? x('loading') : x('submit')} <span aria-hidden="true">↗</span></button>
      </form>
      <p role="status" aria-atomic="true" className="loading-state">{loading ? x('loading') : result ? (result.destinations.length === 1 ? x('countOne', { origin: originName(result.origin) }) : x('count', { n: result.destinations.length, origin: originName(result.origin) })) : ''}</p>
      {error && <p role="alert" className="notice">{error}</p>}
    </div>
    {result && !loading && <div className="explore-results">
      {!result.configured && <p className="notice notice-warning">{x('notConfigured')}</p>}
      {result.configured && result.destinations.length === 0 && <p className="notice notice-warning">{result.aboveBudget > 0 ? x('emptyBudget', { n: result.aboveBudget }) : x('empty')}</p>}
      {result.destinations.length > 0 && <>
        <p className="subtle-note">{result.months.map(monthLabel).join(', ')} · {x('nightsOption', { n: result.nights })}</p>
        <ul className="explore-grid">
          {result.destinations.map(item => <li key={item.code} className="explore-card">
            <div>
              <h2>{city(item.code, item.city)}</h2>
              <p className="subtle-note">{country(item.country)} · {item.code}</p>
            </div>
            <p className="explore-price">{x('priceFrom', { amount: money(item.flight.price, item.flight.currency) })}</p>
            {foundOn(item.flight.link) && <p className="subtle-note">{x('found', { date: foundOn(item.flight.link) ?? '' })}</p>}
            <p className="subtle-note">{x('priceNote')}</p>
            <p className="subtle-note">{x('stay', { from: day(item.date), to: day(item.returnDate), nights: nightsText(item.nights) })}</p>
            {item.nights !== result.nights && <p className="subtle-note">{x('otherLength', { n: result.nights })}</p>}
            <div className="watch-actions">
              <a className="secondary-button" href={searchLink(result.origin, item, choice.people)} aria-label={x('searchLabel', { city: city(item.code, item.city) })}>{x('search')}</a>
              <a href={partnerRedirect(item.flight.link)} target="_blank" rel="sponsored noopener noreferrer" className="text-button">{x('view')}</a>
              <span className="partner-badge">{x('partner')}</span>
            </div>
          </li>)}
        </ul>
        {result.aboveBudget > 0 && <p className="subtle-note">{x('above', { n: result.aboveBudget })}</p>}
        <p className="subtle-note">{x('cachedNote')}</p>
      </>}
    </div>}
  </section>
}
