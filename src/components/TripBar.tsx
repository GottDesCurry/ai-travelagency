'use client'
import Link from 'next/link'
import { myTripTotal, type MyTrip } from '@/lib/my-trip'

/** Compact summary of «Meine Reise» on the search page. */
export default function TripBar({ trip, message }: { trip: MyTrip | null; message: string }) {
  if (!trip && !message) return null
  const total = trip ? myTripTotal(trip) : null
  const activityCount = trip?.activities?.length ?? 0
  const parts = trip ? [trip.flight && 'Flug', trip.hotel && 'Hotel', activityCount && (activityCount === 1 ? '1 Aktivität' : `${activityCount} Aktivitäten`), trip.plan && 'Tagesplan'].filter(Boolean).join(' · ') : ''
  return <div className="trip-bar" role="status">
    <div>
      <strong>Meine Reise{trip?.destination ? ` nach ${trip.destination}` : ''}</strong>
      <span>{parts || 'Noch nichts ausgewählt'}{total ? ` · zusammen ${total.total.toLocaleString('de-CH', { minimumFractionDigits: 2 })} ${total.currency} laut Anbieter` : ''}</span>
      {message && <span className="trip-bar-message">{message}</span>}
    </div>
    {trip && <Link href="/meine-reise" className="primary-button">Meine Reise ansehen</Link>}
  </div>
}
