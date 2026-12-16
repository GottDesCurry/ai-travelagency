'use client'
import { useState } from 'react'
import { priceChange, type PriceWatch } from '@/lib/price-watch'
import { isFlightOffer } from '@/lib/flight-offers'
import { requestJson, FLIGHT_SEARCH_TIMEOUT_MS } from '@/lib/search-client'
import { flightQuery } from '@/lib/trip-search'
import { useI18n } from './I18nProvider'

const formatMoney = (value: number, currency: string, format: string) => `${currency} ${value.toLocaleString(format, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`
const formatWhen = (iso: string, format: string) => new Date(iso).toLocaleString(format, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/** Watched routes with the price trend since watching started. «Jetzt prüfen» runs one normal search. */
export default function PriceWatchList({ items, message, today, disabled, onRecord, onRemove, onOpen }: {
  items: PriceWatch[]; message: string; today: string; disabled?: boolean
  onRecord: (id: string, price: number, currency: string) => void
  onRemove: (id: string) => void
  onOpen: (watch: PriceWatch) => void
}) {
  const { t, format } = useI18n()
  const money = (value: number, currency: string) => formatMoney(value, currency, format)
  const when = (iso: string) => formatWhen(iso, format)
  const [checking, setChecking] = useState('')
  const [status, setStatus] = useState('')
  if (!items.length && !message) return null
  const check = async (watch: PriceWatch) => {
    setChecking(watch.id); setStatus('')
    try {
      const offers = await requestJson(`/api/flights-aggregated?${flightQuery(watch.origin, watch.destination, watch.date, watch.returnDate, watch.people)}`, {}, FLIGHT_SEARCH_TIMEOUT_MS)
      const prices = Array.isArray(offers) ? offers.filter(isFlightOffer).filter(offer => offer.currency === watch.currency).map(offer => offer.price) : []
      if (!prices.length) { setStatus(t('watch.noOffers', { route: `${watch.origin} → ${watch.destination}`, currency: watch.currency })); return }
      const lowest = Math.min(...prices)
      onRecord(watch.id, lowest, watch.currency)
      setStatus(t('watch.lowest', { route: `${watch.origin} → ${watch.destination}`, amount: money(lowest, watch.currency) }))
    } catch (error) {
      setStatus(error instanceof Error ? error.message : t('watch.checkFailed'))
    } finally { setChecking('') }
  }
  return <section className="section-wrap" aria-labelledby="price-watch-title">
    <div className="price-check">
      <p className="eyebrow">{t('watch.eyebrow')}</p>
      <h2 id="price-watch-title" className="price-watch-title">{t('watch.title')}</h2>
      {message && <p role="status" className="subtle-note">{message}</p>}
      <ul className="watch-list">
        {items.map(watch => {
          const change = priceChange(watch), past = watch.date < today
          return <li key={watch.id} className="watch-item">
            <div>
              <strong>{watch.origin} → {watch.destination}</strong> · {watch.date}{watch.returnDate ? ` ${t('watch.until', { date: watch.returnDate })}` : ''} · {t('watch.adults', { n: watch.people })}
              <p className="subtle-note">{t('watch.history', { first: money(watch.firstPrice, watch.currency), firstAt: when(watch.firstSeen), last: money(watch.lastPrice, watch.currency), lastAt: when(watch.lastSeen) })}</p>
            </div>
            <span className={`watch-trend ${change < 0 ? 'is-down' : change > 0 ? 'is-up' : ''}`}>{past ? t('watch.past') : change < 0 ? t('watch.cheaper', { amount: money(-change, watch.currency) }) : change > 0 ? t('watch.dearer', { amount: money(change, watch.currency) }) : t('watch.same')}</span>
            <div className="watch-actions">
              {!past && <button type="button" className="secondary-button" disabled={disabled || !!checking} onClick={() => void check(watch)}>{checking === watch.id ? t('watch.checking') : t('watch.check')}</button>}
              {!past && <button type="button" className="text-button" disabled={disabled} onClick={() => onOpen(watch)}>{t('watch.open')}</button>}
              <button type="button" className="text-button" onClick={() => onRemove(watch.id)} aria-label={t('watch.removeLabel', { origin: watch.origin, destination: watch.destination })}>{t('watch.remove')}</button>
            </div>
          </li>
        })}
      </ul>
      {status && <p role="status" className="subtle-note">{status}</p>}
      <p className="subtle-note">{t('watch.note')}</p>
    </div>
  </section>
}
