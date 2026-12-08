'use client'
import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import BookingLink from './BookingLink'
import { requestJson } from '@/lib/search-client'
import { isActivityOffer, type ActivityOffer } from '@/lib/activities'
import { record } from '@/lib/flight-offers'

export interface ActivityTripControl { has: (id: string) => boolean; disabled: boolean; onToggle: (activity: ActivityOffer) => void }

export function ActivityCard({ activity, trip }: { activity: ActivityOffer; trip?: ActivityTripControl }) {
  const selected = !!trip?.has(activity.id)
  const [photoFailed, setPhotoFailed] = useState(false)
  return <article className="ActivityCard offer-card activity-card">
    <div className="hotel-photo activity-photo">
      {activity.photo && !photoFailed ? <Image src={activity.photo} alt={activity.name} fill unoptimized className="object-cover" onError={() => setPhotoFailed(true)} /> : <span className="hotel-photo-empty" aria-hidden="true">🎟️</span>}
    </div>
    <h3>{activity.name}</h3>
    {activity.rating !== undefined && <p className="review-line"><span className="activity-rating" aria-label={`Bewertung ${activity.rating} von 5`}>★ {activity.rating.toFixed(1)}</span>{activity.reviewCount !== undefined ? ` · ${activity.reviewCount.toLocaleString('de-CH')} Bewertungen` : ''}</p>}
    {activity.description && <p className="activity-description">{activity.description}</p>}
    <div className="flight-footer">
      <div>
        <p className="offer-price">{activity.price === null || !activity.currency ? 'Preis beim Anbieter' : `ab ${activity.price.toLocaleString('de-CH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${activity.currency}`}</p>
        {activity.price !== null && activity.currency && <p className="price-note">pro Person laut Anbieter</p>}
      </div>
      <div className="flight-actions">
        <BookingLink url={activity.bookingLink} label="Zur Aktivität" />
        {trip && <button type="button" className={`trip-choice${selected ? ' is-selected' : ''}`} aria-pressed={selected} disabled={trip.disabled} onClick={() => trip.onToggle(activity)} aria-label={selected ? `${activity.name} aus «Meine Reise» entfernen` : `${activity.name} zu «Meine Reise» hinzufügen`}>{selected ? '✓ In «Meine Reise»' : 'Zu meiner Reise'}</button>}
      </div>
    </div>
  </article>
}

export default function Activities({ destination, trip }: { destination: string; trip?: ActivityTripControl }) {
  const [items, setItems] = useState<ActivityOffer[] | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [shown, setShown] = useState(6)
  const active = useRef<AbortController | null>(null)
  const city = destination.trim()
  useEffect(() => { active.current?.abort(); setItems(null); setError(''); setLoading(false); setShown(6) }, [city])

  const load = async () => {
    active.current?.abort()
    const controller = new AbortController(); active.current = controller
    setLoading(true); setError(''); setItems(null)
    try {
      const data = await requestJson(`/api/activities?${new URLSearchParams({ city })}`, { signal: controller.signal }, 35000)
      const results = record(data).results
      if (!Array.isArray(results)) throw new Error('Die Aktivitäten konnten nicht geladen werden.')
      setItems(results.filter(isActivityOffer))
    } catch (err) {
      if (!controller.signal.aborted) setError(err instanceof Error ? err.message : 'Die Aktivitäten konnten nicht geladen werden.')
    } finally {
      if (active.current === controller) { active.current = null; setLoading(false) }
    }
  }

  return <section className="section-wrap" aria-labelledby="activities-title">
    <div className="section-heading"><div><p className="eyebrow">ERLEBEN</p><h2 id="activities-title">Aktivitäten{city ? ` in ${city}` : ''}</h2></div><p>Touren, Tickets und Erlebnisse, buchbar beim Anbieter.</p></div>
    {!city && <p className="subtle-note">Gib oben ein Reiseziel ein, dann zeigen wir dir Aktivitäten vor Ort.</p>}
    {city && items === null && <div className="day-plan-actions">
      <button type="button" className="primary-button" disabled={loading} aria-busy={loading} onClick={() => void load()}>{loading ? 'Aktivitäten werden geladen …' : `Aktivitäten in ${city} anzeigen`}</button>
    </div>}
    {error && <p role="alert" className="notice">{error}</p>}
    {items && items.length === 0 && <p role="status" className="empty-results">Für {city} hat der Anbieter keine Aktivitäten gefunden.</p>}
    {items && items.length > 0 && <>
      <p role="status" className="subtle-note">{Math.min(shown, items.length)} von {items.length} Aktivitäten sichtbar</p>
      <div className="offer-grid activity-grid">{items.slice(0, shown).map(item => <ActivityCard key={item.id} activity={item} trip={trip} />)}</div>
      {items.length > shown && <div className="more-results"><button type="button" className="secondary-button" onClick={() => setShown(n => n + 6)}>Weitere Aktivitäten anzeigen</button></div>}
    </>}
  </section>
}
