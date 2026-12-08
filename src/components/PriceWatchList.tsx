'use client'
import { useState } from 'react'
import { priceChange, type PriceWatch } from '@/lib/price-watch'
import { isFlightOffer } from '@/lib/flight-offers'
import { requestJson } from '@/lib/search-client'
import { flightQuery } from '@/lib/trip-search'

const money = (value: number, currency: string) => `${currency} ${value.toLocaleString('de-CH', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`
const when = (iso: string) => new Date(iso).toLocaleString('de-CH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/** Watched routes with the price trend since watching started. «Jetzt prüfen» runs one normal search. */
export default function PriceWatchList({ items, message, today, disabled, onRecord, onRemove, onOpen }: {
  items: PriceWatch[]; message: string; today: string; disabled?: boolean
  onRecord: (id: string, price: number, currency: string) => void
  onRemove: (id: string) => void
  onOpen: (watch: PriceWatch) => void
}) {
  const [checking, setChecking] = useState('')
  const [status, setStatus] = useState('')
  if (!items.length && !message) return null
  const check = async (watch: PriceWatch) => {
    setChecking(watch.id); setStatus('')
    try {
      const offers = await requestJson(`/api/flights-aggregated?${flightQuery(watch.origin, watch.destination, watch.date, watch.returnDate, watch.people)}`)
      const prices = Array.isArray(offers) ? offers.filter(isFlightOffer).filter(offer => offer.currency === watch.currency).map(offer => offer.price) : []
      if (!prices.length) { setStatus(`${watch.origin} → ${watch.destination}: zurzeit keine Angebote in ${watch.currency}.`); return }
      const lowest = Math.min(...prices)
      onRecord(watch.id, lowest, watch.currency)
      setStatus(`${watch.origin} → ${watch.destination}: günstigster Flug jetzt ${money(lowest, watch.currency)}.`)
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Die Prüfung ist gerade nicht möglich.')
    } finally { setChecking('') }
  }
  return <section className="section-wrap" aria-labelledby="price-watch-title">
    <div className="price-check">
      <p className="eyebrow">PREIS BEOBACHTEN</p>
      <h2 id="price-watch-title" className="price-watch-title">Deine beobachteten Flüge</h2>
      {message && <p role="status" className="subtle-note">{message}</p>}
      <ul className="watch-list">
        {items.map(watch => {
          const change = priceChange(watch), past = watch.date < today
          return <li key={watch.id} className="watch-item">
            <div>
              <strong>{watch.origin} → {watch.destination}</strong> · {watch.date}{watch.returnDate ? ` bis ${watch.returnDate}` : ''} · {watch.people} Erw.
              <p className="subtle-note">Start {money(watch.firstPrice, watch.currency)} ({when(watch.firstSeen)}) · zuletzt {money(watch.lastPrice, watch.currency)} ({when(watch.lastSeen)})</p>
            </div>
            <span className={`watch-trend ${change < 0 ? 'is-down' : change > 0 ? 'is-up' : ''}`}>{past ? 'Reisedatum vorbei' : change < 0 ? `${money(-change, watch.currency)} günstiger` : change > 0 ? `${money(change, watch.currency)} teurer` : 'unverändert'}</span>
            <div className="watch-actions">
              {!past && <button type="button" className="secondary-button" disabled={disabled || !!checking} onClick={() => void check(watch)}>{checking === watch.id ? 'Wird geprüft …' : 'Jetzt prüfen'}</button>}
              {!past && <button type="button" className="text-button" disabled={disabled} onClick={() => onOpen(watch)}>Suche öffnen</button>}
              <button type="button" className="text-button" onClick={() => onRemove(watch.id)} aria-label={`Beobachtung ${watch.origin} nach ${watch.destination} entfernen`}>Entfernen</button>
            </div>
          </li>
        })}
      </ul>
      {status && <p role="status" className="subtle-note">{status}</p>}
      <p className="subtle-note">Preise werden nur geprüft, wenn du suchst oder «Jetzt prüfen» drückst. Gespeichert nur in diesem Browser. Eine Benachrichtigung per E-Mail gibt es noch nicht.</p>
    </div>
  </section>
}
