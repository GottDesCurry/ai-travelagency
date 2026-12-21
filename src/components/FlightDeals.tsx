'use client'
import { useEffect, useState } from 'react'
import { record } from '@/lib/flight-offers'
import { partnerSite } from '@/lib/affiliate'
import { airlineName } from '@/lib/airline-names'
import { isCachedFlightPrice, type CachedFlightPrice } from '@/lib/travelpayouts'
import { useI18n } from './I18nProvider'

export interface DealsTrip { origin: string; destination: string; date: string; returnDate: string; people: number }
interface Deals { deals: CachedFlightPrice[]; searchLink?: string }

function readDeals(value: unknown): Deals | null {
  const body = record(value)
  if (!Array.isArray(body.deals)) return null
  const deals = body.deals.filter(isCachedFlightPrice)
  const searchLink = partnerSite(body.searchLink) === 'aviasales.com' ? String(body.searchLink) : undefined
  return { deals, ...(searchLink ? { searchLink } : {}) }
}

/** Aviasales (Travelpayouts) as a second price source. Shown only when the partner is set up. */
export default function FlightDeals({ trip }: { trip: DealsTrip }) {
  const { t, format } = useI18n()
  const [data, setData] = useState<Deals | null>(null)
  useEffect(() => {
    setData(null)
    const controller = new AbortController()
    const params = new URLSearchParams({ origin: trip.origin, destination: trip.destination, date: trip.date, adults: String(trip.people), ...(trip.returnDate ? { returnDate: trip.returnDate } : {}) })
    fetch(`/api/flight-deals?${params}`, { signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then((value: unknown) => setData(readDeals(value)))
      .catch(() => { /* Optional extra source: the main search reports its own errors. */ })
    return () => controller.abort()
  }, [trip.origin, trip.destination, trip.date, trip.returnDate, trip.people])
  if (!data || (!data.deals.length && !data.searchLink)) return null
  const money = (value: number, currency: string) => `${currency} ${value.toLocaleString(format, { maximumFractionDigits: 0 })}`
  return <section className="section-wrap" aria-labelledby="deals-title">
    <div className="offer-card partner-card">
      <p className="eyebrow">{t('deals.eyebrow')}</p>
      <h2 id="deals-title">{t('deals.title')}</h2>
      {data.deals.length > 0 ? <ul className="partner-deals">
        {data.deals.map(deal => <li key={deal.link}>
          <div>
            <p className="offer-price">{t('deals.from', { amount: money(deal.price, deal.currency) })}</p>
            <p className="price-note">{[deal.airline ? airlineName(deal.airline) : '', deal.transfers === 0 ? t('deals.direct') : t('deals.stops', { n: deal.transfers })].filter(Boolean).join(' · ')}</p>
          </div>
          <a href={deal.link} target="_blank" rel="sponsored noopener noreferrer" className="secondary-button">{t('deals.view')}</a>
        </li>)}
      </ul> : <p className="subtle-note">{t('deals.none')}</p>}
      {data.deals.length > 0 && <p className="subtle-note">{t('deals.note')}</p>}
      {data.searchLink && <p><a href={data.searchLink} target="_blank" rel="sponsored noopener noreferrer" className="text-link">{t('deals.search')}</a></p>}
      <p className="partner-badge">{t('partner.badge')} · {t('partner.disclosure')}</p>
    </div>
  </section>
}
