'use client'
import { useState } from 'react'
import { isAdvice, type Advice } from '@/lib/advisor'
import { isCalendarDay, type CalendarDay } from '@/lib/flight-calendar'
import { requestJson } from '@/lib/search-client'
import { flightQuery } from '@/lib/trip-search'
import { useI18n } from './I18nProvider'
import { localCountryName } from '@/lib/country-codes'
import { localCityName } from '@/lib/city-names'
import { localizeError } from '@/lib/error-i18n'

type PriceState = { state: 'loading' } | { state: 'done'; day: CalendarDay | null } | { state: 'error'; message: string }

/** «Wohin soll es gehen?» The AI suggests destinations from our list; prices come only from the provider, on request. */
export default function TravelAdvisor({ origin, date, returnDate, people, disabled, onChoose }: { origin: string | null; date: string; returnDate: string; people: number; disabled?: boolean; onChoose: (code: string) => void }) {
  const { t, format, locale } = useI18n()
  const monthName = (month: number) => new Date(Date.UTC(2000, month - 1, 1)).toLocaleDateString(format, { month: 'long', timeZone: 'UTC' })
  const [wish, setWish] = useState('')
  const [advice, setAdvice] = useState<Advice | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [prices, setPrices] = useState<Record<string, PriceState>>({})

  const ask = async () => {
    setLoading(true); setError(''); setAdvice(null); setPrices({})
    try {
      const data = await requestJson('/api/advisor', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ wish, origin, language: locale }) }, 35000)
      if (!isAdvice(data)) throw new Error(t('adv.invalid'))
      setAdvice(data)
    } catch (err) { setError(err instanceof Error ? err.message : t('adv.down')) }
    finally { setLoading(false) }
  }
  const checkPrice = async (code: string) => {
    if (!origin || !date) return
    setPrices(current => ({ ...current, [code]: { state: 'loading' } }))
    try {
      const data = await requestJson(`/api/flight-prices?${flightQuery(origin, code, date, returnDate, people)}`)
      if (!Array.isArray(data) || !data.every(isCalendarDay)) throw new Error(t('adv.pricesInvalid'))
      const day = data.reduce<CalendarDay | null>((best, item) => !best || item.price < best.price ? item : best, null)
      setPrices(current => ({ ...current, [code]: { state: 'done', day } }))
    } catch (err) { setPrices(current => ({ ...current, [code]: { state: 'error', message: err instanceof Error ? err.message : t('adv.priceDown') } })) }
  }

  return <section className="section-wrap" aria-labelledby="advisor-title">
    <div className="price-check advisor">
      <p className="eyebrow">{t('adv.eyebrow')}</p>
      <h2 id="advisor-title" className="price-watch-title">{t('adv.title')}</h2>
      <form onSubmit={event => { event.preventDefault(); void ask() }} className="advisor-form">
        <label htmlFor="advisor-wish" className="sr-only">{t('adv.label')}</label>
        <textarea id="advisor-wish" className="travel-input" rows={2} maxLength={500} value={wish} onChange={event => setWish(event.target.value)} placeholder={t('adv.placeholder')} />
        <button type="submit" className="primary-button" disabled={disabled || loading || wish.trim().length < 3}>{loading ? t('adv.searching') : t('adv.suggest')}</button>
      </form>
      {error && <p role="alert" className="notice">{localizeError(error, locale, t)}</p>}
      {advice && <div role="status">
        <p>{advice.intro}{advice.month ? ` ${t('adv.month', { month: monthName(advice.month) })}` : ''}{advice.budget ? ` ${t('adv.budget', { amount: advice.budget.toLocaleString(format) })}` : ''}</p>
        <ul className="advisor-list">
          {advice.suggestions.map(item => {
            const price = prices[item.code]
            return <li key={item.code} className="watch-item">
              <div><strong>{localCityName(item.code, item.city, locale)}</strong> ({item.code}, {localCountryName(item.country, format)})<p className="subtle-note">{item.reason}</p>
                {price?.state === 'done' && (price.day
                  ? <p className="advisor-price">{t('adv.flightFrom', { amount: `${price.day.currency} ${Math.round(price.day.price).toLocaleString(format)}`, date: price.day.date })}{advice.budget ? ` · ${price.day.price <= advice.budget ? t('adv.inBudget') : t('adv.overBudget')}` : ''}</p>
                  : <p className="subtle-note">{t('adv.noPrice')}</p>)}
                {price?.state === 'error' && <p className="subtle-note">{localizeError(price.message, locale, t)}</p>}
              </div>
              <div className="watch-actions">
                <button type="button" className="secondary-button" disabled={disabled || !origin || !date || price?.state === 'loading'} onClick={() => void checkPrice(item.code)}>{price?.state === 'loading' ? t('adv.loadingPrice') : t('adv.checkPrice')}</button>
                <button type="button" className="text-button" disabled={disabled} onClick={() => onChoose(item.code)}>{t('adv.choose')}</button>
              </div>
            </li>
          })}
        </ul>
        {(!origin || !date) && <p className="subtle-note">{t('adv.needOrigin')}</p>}
        <p className="subtle-note">{t('adv.note')}</p>
      </div>}
    </div>
  </section>
}
