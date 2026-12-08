'use client'
import { useState } from 'react'
import { isAdvice, type Advice } from '@/lib/advisor'
import { isCalendarDay, type CalendarDay } from '@/lib/flight-calendar'
import { requestJson } from '@/lib/search-client'
import { flightQuery } from '@/lib/trip-search'

const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']
type PriceState = { state: 'loading' } | { state: 'done'; day: CalendarDay | null } | { state: 'error'; message: string }

/** «Wohin soll es gehen?» The AI suggests destinations from our list; prices come only from the provider, on request. */
export default function TravelAdvisor({ origin, date, returnDate, people, disabled, onChoose }: { origin: string | null; date: string; returnDate: string; people: number; disabled?: boolean; onChoose: (code: string) => void }) {
  const [wish, setWish] = useState('')
  const [advice, setAdvice] = useState<Advice | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [prices, setPrices] = useState<Record<string, PriceState>>({})

  const ask = async () => {
    setLoading(true); setError(''); setAdvice(null); setPrices({})
    try {
      const data = await requestJson('/api/advisor', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ wish, origin }) }, 35000)
      if (!isAdvice(data)) throw new Error('Der Reiseberater hat keine gültige Antwort geliefert.')
      setAdvice(data)
    } catch (err) { setError(err instanceof Error ? err.message : 'Der Reiseberater ist gerade nicht verfügbar.') }
    finally { setLoading(false) }
  }
  const checkPrice = async (code: string) => {
    if (!origin || !date) return
    setPrices(current => ({ ...current, [code]: { state: 'loading' } }))
    try {
      const data = await requestJson(`/api/flight-prices?${flightQuery(origin, code, date, returnDate, people)}`)
      if (!Array.isArray(data) || !data.every(isCalendarDay)) throw new Error('Keine gültigen Preise erhalten.')
      const day = data.reduce<CalendarDay | null>((best, item) => !best || item.price < best.price ? item : best, null)
      setPrices(current => ({ ...current, [code]: { state: 'done', day } }))
    } catch (err) { setPrices(current => ({ ...current, [code]: { state: 'error', message: err instanceof Error ? err.message : 'Preis nicht verfügbar.' } })) }
  }

  return <section className="section-wrap" aria-labelledby="advisor-title">
    <div className="price-check advisor">
      <p className="eyebrow">KI-REISEBERATER</p>
      <h2 id="advisor-title" className="price-watch-title">Noch kein Ziel? Beschreib deine Wunschreise.</h2>
      <form onSubmit={event => { event.preventDefault(); void ask() }} className="advisor-form">
        <label htmlFor="advisor-wish" className="sr-only">Reisewunsch für den Berater</label>
        <textarea id="advisor-wish" className="travel-input" rows={2} maxLength={500} value={wish} onChange={event => setWish(event.target.value)} placeholder="Zum Beispiel: Im März irgendwo warm am Meer, unter 500 CHF, nicht länger als 4 Stunden Flug." />
        <button type="submit" className="primary-button" disabled={disabled || loading || wish.trim().length < 3}>{loading ? 'Ziele werden gesucht …' : 'Ziele vorschlagen'}</button>
      </form>
      {error && <p role="alert" className="notice">{error}</p>}
      {advice && <div role="status">
        <p>{advice.intro}{advice.month ? ` Reisemonat: ${MONTHS[advice.month - 1]}.` : ''}{advice.budget ? ` Budget: CHF ${advice.budget.toLocaleString('de-CH')} pro Person.` : ''}</p>
        <ul className="advisor-list">
          {advice.suggestions.map(item => {
            const price = prices[item.code]
            return <li key={item.code} className="watch-item">
              <div><strong>{item.city}</strong> ({item.code}, {item.country})<p className="subtle-note">{item.reason}</p>
                {price?.state === 'done' && (price.day
                  ? <p className="advisor-price">Flug ab {price.day.currency} {Math.round(price.day.price).toLocaleString('de-CH')} am {price.day.date}{advice.budget ? (price.day.price <= advice.budget ? ' · im Budget (nur Flug)' : ' · über dem Budget') : ''}</p>
                  : <p className="subtle-note">Für dieses Datum liefert der Anbieter keinen Preis.</p>)}
                {price?.state === 'error' && <p className="subtle-note">{price.message}</p>}
              </div>
              <div className="watch-actions">
                <button type="button" className="secondary-button" disabled={disabled || !origin || !date || price?.state === 'loading'} onClick={() => void checkPrice(item.code)}>{price?.state === 'loading' ? 'Preis wird geladen …' : 'Flugpreis prüfen'}</button>
                <button type="button" className="text-button" disabled={disabled} onClick={() => onChoose(item.code)}>Als Reiseziel übernehmen</button>
              </div>
            </li>
          })}
        </ul>
        {(!origin || !date) && <p className="subtle-note">Für Flugpreise oben Abflugort und Hinreisedatum eintragen.</p>}
        <p className="subtle-note">Die KI schlägt nur Ziele vor und nennt keine Preise. Preise kommen direkt vom Anbieter (Tiefstpreis rund um dein Datum).</p>
      </div>}
    </div>
  </section>
}
