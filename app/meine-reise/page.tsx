'use client'
import Link from 'next/link'
import BookingLink from '@/components/BookingLink'
import { useMyTrip } from '@/components/useMyTrip'
import { myTripTotal, tripActivitiesTotal } from '@/lib/my-trip'
import type { Favorite } from '@/lib/favorites'

function formatDate(value: string) {
  return value ? new Date(`${value}T12:00:00`).toLocaleDateString('de-CH', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }) : '–'
}
const money = (value: number, currency: string) => `${value.toLocaleString('de-CH', { minimumFractionDigits: 2 })} ${currency}`

function OfferPart({ title, item, onRemove }: { title: string; item?: Favorite; onRemove: () => void }) {
  return <section className="day-card trip-part" aria-label={title}>
    <p className="day-number">{title.toUpperCase()}</p>
    {item ? <>
      <h3>{item.title}</h3>
      {item.detail && <p className="subtle-note">{item.detail}</p>}
      <p>{item.price === null ? 'Preis war nicht verfügbar' : `${money(item.price, item.currency)} laut Anbieter`} <span className="subtle-note">(Stand {new Date(item.savedAt).toLocaleString('de-CH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })})</span></p>
      <BookingLink url={item.link} label={title === 'Flug' ? 'Flug beim Anbieter buchen' : 'Hotel beim Anbieter buchen'}/>
      <button type="button" className="secondary-button" onClick={onRemove}>Entfernen</button>
    </> : <p className="subtle-note">Noch kein {title} gewählt. <Link href="/#reise-suche" className="underline">Jetzt suchen</Link></p>}
  </section>
}

export default function MyTripPage() {
  const { trip, ready, message, remove, clear, removeActivity } = useMyTrip()
  const total = trip ? myTripTotal(trip) : null
  const activitiesTotal = trip ? tripActivitiesTotal(trip) : null
  return <section className="section-wrap" aria-labelledby="my-trip-title">
    <div className="section-heading"><div><p className="eyebrow">ALLES AN EINEM ORT</p><h1 id="my-trip-title">Meine Reise</h1></div><p>Nur in diesem Browser gespeichert. Gebucht wird bei jedem Anbieter einzeln.</p></div>
    {message && <p role="status" className="subtle-note">{message}</p>}
    {ready && !trip && <div className="planner-card"><p>Du hast noch keine Reise zusammengestellt. Wähle bei Flug- und Hotelangeboten «Für meine Reise wählen» und übernimm deinen KI-Tagesplan.</p><Link href="/#reise-suche" className="primary-button">Reise planen</Link></div>}
    {trip && <div className="my-trip">
      <div className="planner-card trip-overview">
        <h2>{trip.destination || 'Reise'}</h2>
        <p>{formatDate(trip.date)} bis {formatDate(trip.returnDate)} · {trip.people} {trip.people === 1 ? 'Person' : 'Personen'}</p>
        {total && <p className="trip-total">Flug + Hotel: {money(total.total, total.currency)} <span className="subtle-note">laut Anbieter, ohne Umrechnung. Ob ein Preis pro Person oder für alle gilt, beim Anbieter prüfen.</span></p>}
        {trip.flight && trip.hotel && !total && <p className="subtle-note">Kein Gesamtpreis: Ein Preis fehlt oder die Währungen unterscheiden sich.</p>}
      </div>
      <div className="trip-parts">
        <OfferPart title="Flug" item={trip.flight} onRemove={() => remove('flight')}/>
        <OfferPart title="Hotel" item={trip.hotel} onRemove={() => remove('hotel')}/>
      </div>
      <section aria-labelledby="trip-plan-title" className="itinerary">
        <h2 id="trip-plan-title">Tagesplan</h2>
        {trip.plan ? <>
          <p>{trip.plan.summary}</p>
          <p className="subtle-note">KI-Vorschlag, nichts davon ist gebucht.</p>
          <ol className="day-list">{trip.plan.days.map(day => <li key={day.day} className="day-card"><p className="day-number">TAG {String(day.day).padStart(2, '0')}</p><h3>{day.title}</h3><dl className="day-slots"><div><dt>Vormittag</dt><dd>{day.morning}</dd></div><div><dt>Nachmittag</dt><dd>{day.afternoon}</dd></div><div><dt>Abend</dt><dd>{day.evening}</dd></div></dl></li>)}</ol>
          <button type="button" className="secondary-button" onClick={() => remove('plan')}>Tagesplan entfernen</button>
        </> : <p className="subtle-note">Noch kein Tagesplan. Erstelle ihn auf der Startseite und übernimm ihn hierher.</p>}
      </section>
      <section aria-labelledby="trip-activities-title" className="trip-activities">
        <h2 id="trip-activities-title">Aktivitäten</h2>
        {trip.activities?.length ? <>
          <ul className="trip-activity-list">{trip.activities.map(item => <li key={item.key} className="day-card">
            <h3>{item.title}</h3>
            <p>{item.price === null || !item.currency ? 'Preis beim Anbieter' : `ab ${money(item.price, item.currency)} pro Person laut Anbieter`}</p>
            <div className="trip-activity-actions"><BookingLink url={item.link} label="Aktivität beim Anbieter buchen"/><button type="button" className="secondary-button" onClick={() => removeActivity(item.key)} aria-label={`${item.title} entfernen`}>Entfernen</button></div>
          </li>)}</ul>
          {activitiesTotal && <p className="subtle-note">Aktivitäten zusammen: ab {money(activitiesTotal.total, activitiesTotal.currency)} pro Person laut Anbieter.</p>}
        </> : <p className="subtle-note">Noch keine Aktivitäten. Auf der Startseite unter «Aktivitäten» kannst du Touren und Tickets hinzufügen.</p>}
      </section>
      <p className="subtle-note">Flughafentransfer folgt in einer späteren Version.</p>
      <button type="button" className="text-sm underline" onClick={clear}>Ganze Reise löschen</button>
    </div>}
  </section>
}
