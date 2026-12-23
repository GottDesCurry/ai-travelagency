'use client'
import { localCityName } from '@/lib/city-names'
import { useEffect, useState } from 'react'
import Image from 'next/image'
import { record } from '@/lib/flight-offers'
import { isTour, type Tour } from '@/lib/viator'
import { useI18n } from './I18nProvider'

export interface ToursQuery { city: string; iata?: string; start: string; end: string }

/** Viator activities for the destination. Hidden when the partner is not set up. */
export default function Tours({ query }: { query: ToursQuery }) {
  const { t, format, locale } = useI18n()
  const [state, setState] = useState<{ status: 'loading' | 'done' | 'error'; tours: Tour[] }>({ status: 'loading', tours: [] })
  useEffect(() => {
    setState({ status: 'loading', tours: [] })
    const controller = new AbortController()
    const params = new URLSearchParams({ city: query.city, start: query.start, end: query.end, lang: locale, ...(query.iata ? { iata: query.iata } : {}) })
    fetch(`/api/tours?${params}`, { signal: controller.signal })
      .then(async response => ({ ok: response.ok, body: record(await response.json()) }))
      .then(({ ok, body }) => {
        if (!ok) { setState({ status: 'error', tours: [] }); return }
        setState({ status: 'done', tours: Array.isArray(body.tours) ? body.tours.filter(isTour) : [] })
      })
      .catch(() => { if (!controller.signal.aborted) setState({ status: 'error', tours: [] }) })
    return () => controller.abort()
  }, [query.city, query.iata, query.start, query.end, locale])
  if (state.status !== 'done' || !state.tours.length) return null
  const hours = (minutes: number) => minutes < 60 ? t('tours.minutes', { n: minutes }) : t('tours.hours', { n: (Math.round(minutes / 30) / 2).toLocaleString(format) })
  const duration = (tour: Tour) => tour.durationMinutes ? (tour.durationToMinutes ? `${hours(tour.durationMinutes)} – ${hours(tour.durationToMinutes)}` : hours(tour.durationMinutes)) : ''
  return <section className="section-wrap" aria-labelledby="tours-title">
    <div className="section-heading"><p className="eyebrow">{t('tours.eyebrow')}</p><h2 id="tours-title">{t('tours.title', { city: query.iata ? localCityName(query.iata, query.city, locale) : query.city })}</h2><p>{t('tours.note')}</p></div>
    <div className="offer-grid">{state.tours.map(tour => <article key={tour.code} className="offer-card hotel-card tour-card">
      <div className="hotel-photo">{tour.image ? <Image src={tour.image} alt="" fill unoptimized className="object-cover"/> : <span className="hotel-photo-empty" aria-hidden="true">🎟️</span>}</div>
      <h3>{tour.title}</h3>
      <p className="review-line">{[tour.rating !== undefined && tour.reviews !== undefined ? t('tours.reviews', { rating: tour.rating.toLocaleString(format, { maximumFractionDigits: 1 }), n: tour.reviews.toLocaleString(format) }) : '', duration(tour), tour.freeCancellation ? t('tours.freeCancel') : ''].filter(Boolean).join(' · ')}</p>
      <div className="flight-footer">
        <p className="offer-price">{t('tours.from', { amount: `${tour.price.toLocaleString(format, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${tour.currency}` })}</p>
        <div className="flight-actions">
          <a href={tour.link} target="_blank" rel="sponsored noopener noreferrer" className="primary-button">{t('tours.view')}</a>
          <p className="partner-badge">{t('partner.badge')}</p>
        </div>
      </div>
    </article>)}</div>
    <p className="subtle-note">{t('partner.disclosure')}</p>
  </section>
}
