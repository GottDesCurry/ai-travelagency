'use client'
import Link from 'next/link'
import { myTripTotal, type MyTrip } from '@/lib/my-trip'
import { useI18n } from './I18nProvider'
import { displayCity } from '@/lib/display-city'

/** Compact summary of «Meine Reise» on the search page. */
export default function TripBar({ trip, message }: { trip: MyTrip | null; message: string }) {
  const { t, format, locale } = useI18n()
  if (!trip && !message) return null
  const total = trip ? myTripTotal(trip) : null
  const parts = trip ? [trip.flight && t('part.flight'), trip.hotel && t('part.hotel'), trip.plan && t('part.plan')].filter(Boolean).join(' · ') : ''
  return <div className="trip-bar" role="status">
    <div>
      <strong>{trip?.destination ? t('bar.titleTo', { destination: displayCity(trip.destination, locale) }) : t('bar.title')}</strong>
      <span>{parts || t('bar.nothing')}{total ? ` · ${t('bar.together', { amount: `${total.total.toLocaleString(format, { minimumFractionDigits: 2 })} ${total.currency}` })}` : ''}</span>
      {message && <span className="trip-bar-message">{message}</span>}
    </div>
    {trip && <Link href="/meine-reise" className="primary-button">{t('bar.open')}</Link>}
  </div>
}
