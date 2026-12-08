'use client'
import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { BOOKED_KEY, checkoutSteps, checkoutSummary, decodeBooked, encodeBooked, type BookedState } from '@/lib/trip-checkout'
import type { MyTrip } from '@/lib/my-trip'

const money = (value: number, currency: string) => `${value.toLocaleString('de-CH', { minimumFractionDigits: 2 })} ${currency}`

export default function TripCheckout({ trip, onRemove }: { trip: MyTrip; onRemove: (part: 'flight' | 'hotel') => void }) {
  const steps = useMemo(() => checkoutSteps(trip), [trip])
  const [booked, setBooked] = useState<BookedState>({})
  useEffect(() => { try { setBooked(decodeBooked(localStorage.getItem(BOOKED_KEY))) } catch { setBooked({}) } }, [])
  const summary = checkoutSummary(steps, booked)
  const toggle = (key: string) => {
    const next = { ...booked }
    if (next[key]) delete next[key]; else next[key] = new Date().toISOString()
    setBooked(next)
    try { localStorage.setItem(BOOKED_KEY, encodeBooked(next, steps)) } catch { /* ticks then only last for this visit */ }
  }
  const done = summary.count > 0 && summary.booked === summary.count
  const missing = (['Flug', 'Hotel'] as const).filter(label => !steps.some(step => step.label === label))
  return <section className="planner-card checkout" aria-labelledby="checkout-title">
    <div className="checkout-head">
      <div><p className="eyebrow">ALLES BUCHEN</p><h2 id="checkout-title">Buchen in einer Übersicht</h2></div>
      <p className="checkout-progress" role="status">{!steps.length ? 'Noch nichts gewählt' : done ? 'Alles gebucht. Gute Reise!' : `${summary.booked} von ${summary.count} gebucht`}</p>
    </div>
    {summary.count > 0 && <progress max={summary.count} value={summary.booked} aria-label="Buchungsfortschritt">{summary.booked}/{summary.count}</progress>}
    <ol className="checkout-steps">
      {steps.map((step, index) => {
        const isBooked = Boolean(booked[step.key])
        return <li key={step.key} className={isBooked ? 'checkout-step is-booked' : 'checkout-step'}>
          <span className="checkout-number" aria-hidden="true">{isBooked ? '✓' : index + 1}</span>
          <div className="checkout-body">
            <p className="day-number">{step.label.toUpperCase()}</p>
            <h3>{step.title}</h3>
            {step.detail && <p className="subtle-note">{step.detail}</p>}
            <p>{step.price === null ? 'Preis beim Anbieter' : `${money(step.price, step.currency)} laut Anbieter`}</p>
          </div>
          <div className="checkout-actions">
            {step.link
              ? <a href={step.link} target="_blank" rel="noopener noreferrer" className={isBooked ? 'secondary-button' : 'primary-button'}>{`${step.label} bei ${step.host} buchen`}<span className="sr-only"> (öffnet neues Fenster)</span></a>
              : <p className="subtle-note">Kein Buchungslink vorhanden. Bitte neu suchen.</p>}
            <label className="checkout-check"><input type="checkbox" checked={isBooked} onChange={() => toggle(step.key)}/> Erledigt, ich habe gebucht</label>
            <button type="button" className="text-sm underline" onClick={() => onRemove(step.label === 'Flug' ? 'flight' : 'hotel')} aria-label={`${step.label} entfernen`}>Entfernen</button>
          </div>
        </li>
      })}
      {missing.map(label => <li key={label} className="checkout-step is-missing">
        <span className="checkout-number" aria-hidden="true">+</span>
        <div className="checkout-body"><p className="day-number">{label.toUpperCase()}</p><p className="subtle-note">Noch kein {label} gewählt. <Link href="/#reise-suche" className="underline">Jetzt suchen</Link></p></div>
      </li>)}
    </ol>
    <dl className="checkout-total">
      {!steps.length ? null : summary.total ? <>
        <div><dt>Gesamt laut Anbieter</dt><dd>{money(summary.total.amount, summary.total.currency)}</dd></div>
        <div><dt>Noch zu buchen</dt><dd>{money(summary.open?.amount ?? 0, summary.total.currency)}</dd></div>
      </> : <div><dt>Gesamt</dt><dd className="subtle-note">Kein Gesamtpreis: Ein Preis fehlt oder die Währungen unterscheiden sich.</dd></div>}
    </dl>
    <p className="subtle-note">Bezahlt wird direkt beim jeweiligen Anbieter. Book Repeat nimmt kein Geld und keine Kartendaten entgegen. Preise sind der Stand beim Speichern, ohne Umrechnung; der Anbieter zeigt den gültigen Preis und ob er pro Person oder für alle gilt.</p>
  </section>
}
