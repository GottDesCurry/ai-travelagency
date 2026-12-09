'use client'
import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { BOOKED_KEY, checkoutSteps, checkoutSummary, decodeBooked, encodeBooked, type BookedState } from '@/lib/trip-checkout'
import type { MyTrip } from '@/lib/my-trip'
import { useI18n } from './I18nProvider'
import { usePartnerLinks } from './usePartnerLinks'

const money = (value: number, currency: string, format: string) => `${value.toLocaleString(format, { minimumFractionDigits: 2 })} ${currency}`

export default function TripCheckout({ trip, onRemove }: { trip: MyTrip; onRemove: (part: 'flight' | 'hotel') => void }) {
  const { t, format } = useI18n()
  const partner = usePartnerLinks()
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
  const missing = (['flight', 'hotel'] as const).filter(part => !steps.some(step => step.part === part))
  return <section className="planner-card checkout" aria-labelledby="checkout-title">
    <div className="checkout-head">
      <div><p className="eyebrow">{t('checkout.eyebrow')}</p><h2 id="checkout-title">{t('checkout.title')}</h2></div>
      <p className="checkout-progress" role="status">{!steps.length ? t('checkout.nothing') : done ? t('checkout.done') : t('checkout.progress', { booked: summary.booked, count: summary.count })}</p>
    </div>
    {summary.count > 0 && <progress max={summary.count} value={summary.booked} aria-label={t('checkout.progressLabel')}>{summary.booked}/{summary.count}</progress>}
    <ol className="checkout-steps">
      {steps.map((step, index) => {
        const isBooked = Boolean(booked[step.key])
        return <li key={step.key} className={isBooked ? 'checkout-step is-booked' : 'checkout-step'}>
          <span className="checkout-number" aria-hidden="true">{isBooked ? '✓' : index + 1}</span>
          <div className="checkout-body">
            <p className="day-number">{t(`part.${step.part}`).toUpperCase()}</p>
            <h3>{step.title}</h3>
            {step.detail && <p className="subtle-note">{step.detail}</p>}
            <p>{step.price === null ? t('checkout.priceAtProvider') : t('trip.byProvider', { amount: money(step.price, step.currency, format) })}</p>
          </div>
          <div className="checkout-actions">
            {step.link
              ? <a href={partner(step.link)} target="_blank" rel={partner(step.link) === step.link ? 'noopener noreferrer' : 'sponsored noopener noreferrer'} className={isBooked ? 'secondary-button' : 'primary-button'}>{t('checkout.book', { part: t(`part.${step.part}`), host: step.host })}<span className="sr-only"> {t('checkout.newWindow')}</span></a>
              : <p className="subtle-note">{t('checkout.noLink')}</p>}
            <label className="checkout-check"><input type="checkbox" checked={isBooked} onChange={() => toggle(step.key)}/> {t('checkout.booked')}</label>
            <button type="button" className="text-sm underline" onClick={() => onRemove(step.part)} aria-label={t('checkout.removeLabel', { part: t(`part.${step.part}`) })}>{t('checkout.remove')}</button>
          </div>
        </li>
      })}
      {missing.map(part => <li key={part} className="checkout-step is-missing">
        <span className="checkout-number" aria-hidden="true">+</span>
        <div className="checkout-body"><p className="day-number">{t(`part.${part}`).toUpperCase()}</p><p className="subtle-note">{part === 'flight' ? t('trip.noFlight') : t('trip.noHotel')} <Link href="/#reise-suche" className="underline">{t('trip.searchNow')}</Link></p></div>
      </li>)}
    </ol>
    <dl className="checkout-total">
      {!steps.length ? null : summary.total ? <>
        <div><dt>{t('checkout.total')}</dt><dd>{money(summary.total.amount, summary.total.currency, format)}</dd></div>
        <div><dt>{t('checkout.open')}</dt><dd>{money(summary.open?.amount ?? 0, summary.total.currency, format)}</dd></div>
      </> : <div><dt>{t('checkout.totalShort')}</dt><dd className="subtle-note">{t('trip.noTotal')}</dd></div>}
    </dl>
    <p className="subtle-note">{t('checkout.payment')}</p>
  </section>
}
