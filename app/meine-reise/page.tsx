'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import BookingLink from '@/components/BookingLink'
import TripCheckout from '@/components/TripCheckout'
import TripExtras from '@/components/TripExtras'
import { useMyTrip } from '@/components/useMyTrip'
import { useI18n } from '@/components/I18nProvider'
import { myTripTotal, type MyTrip } from '@/lib/my-trip'
import { tripFromShareHash, tripShareHash, tripToIcs } from '@/lib/trip-export'
import type { Favorite } from '@/lib/favorites'
import { displayCity } from '@/lib/display-city'

function formatDate(value: string, format: string) {
  return value ? new Date(`${value}T12:00:00`).toLocaleDateString(format, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }) : '–'
}
const money = (value: number, currency: string, format: string) => `${value.toLocaleString(format, { minimumFractionDigits: 2 })} ${currency}`

function OfferPart({ kind, item }: { kind: 'flight' | 'hotel'; item?: Favorite }) {
  const { t, format } = useI18n()
  const title = t(`part.${kind}`)
  return <section className="day-card trip-part" aria-label={title}>
    <p className="day-number">{title.toUpperCase()}</p>
    {item ? <>
      <h3>{item.title}</h3>
      {item.detail && <p className="subtle-note">{item.detail}</p>}
      <p>{item.price === null ? t('trip.noPrice') : t('trip.byProvider', { amount: money(item.price, item.currency, format) })} <span className="subtle-note">({t('trip.asOf', { date: new Date(item.savedAt).toLocaleString(format, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) })})</span></p>
      <BookingLink url={item.link} label={kind === 'flight' ? t('trip.bookFlight') : t('trip.bookHotel')}/>
    </> : <p className="subtle-note">{kind === 'flight' ? t('trip.noFlight') : t('trip.noHotel')} <Link href="/#reise-suche" className="underline">{t('trip.searchNow')}</Link></p>}
  </section>
}

function TripExport({ trip }: { trip: MyTrip }) {
  const { t } = useI18n()
  const [shareUrl, setShareUrl] = useState('')
  const [status, setStatus] = useState('')
  const download = () => {
    const url = URL.createObjectURL(new Blob([tripToIcs(trip)], { type: 'text/calendar;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url; link.download = `reise-${(trip.destination || 'reise').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`
    document.body.appendChild(link); link.click(); link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setStatus(t('trip.icsDone'))
  }
  const share = async () => {
    const url = `${window.location.origin}/meine-reise${tripShareHash(trip)}`
    setShareUrl(url)
    try { await navigator.clipboard.writeText(url); setStatus(t('trip.copied')) }
    catch { setStatus(t('trip.copyManual')) }
  }
  return <div className="trip-export">
    <button type="button" className="secondary-button" onClick={download}>{t('trip.addCalendar')}</button>
    <button type="button" className="secondary-button" onClick={() => void share()}>{t('trip.copyLink')}</button>
    {status && <p role="status" className="subtle-note">{status}</p>}
    {shareUrl && <label className="share-url">{t('trip.linkLabel')}<input readOnly value={shareUrl} onFocus={event => event.target.select()}/></label>}
    <p className="subtle-note">{t('trip.linkNote')}</p>
  </div>
}

export default function MyTripPage() {
  const { trip: ownTrip, ready, message, remove, clear, replace } = useMyTrip()
  const { t, format, locale } = useI18n()
  const [shared, setShared] = useState<MyTrip | null>(null)
  useEffect(() => { setShared(tripFromShareHash(window.location.hash)) }, [])
  const closeShared = () => { setShared(null); history.replaceState(null, '', window.location.pathname) }
  const trip = shared ?? ownTrip
  const total = trip ? myTripTotal(trip) : null
  return <section className="section-wrap" aria-labelledby="my-trip-title">
    <div className="section-heading"><div><p className="eyebrow">{t('trip.eyebrow')}</p><h1 id="my-trip-title">{t('nav.myTrip')}</h1></div><p>{t('trip.localOnly')}</p></div>
    {message && <p role="status" className="subtle-note">{message}</p>}
    {shared && <div className="notice shared-trip" role="region" aria-label={t('trip.sharedRegion')}>
      <p><strong>{t('trip.sharedTitle')}</strong> {t('trip.sharedText')}</p>
      <div className="trip-export">
        <button type="button" className="primary-button" disabled={!ready} onClick={() => { replace(shared); closeShared() }}>{ownTrip ? t('trip.replace') : t('trip.adopt')}</button>
        <button type="button" className="secondary-button" onClick={closeShared}>{ownTrip ? t('trip.backToMine') : t('trip.close')}</button>
      </div>
    </div>}
    {ready && !trip && !shared && <div className="planner-card"><p>{t('trip.empty', { choose: t('card.chooseForTrip') })}</p><Link href="/#reise-suche" className="primary-button">{t('nav.plan')}</Link></div>}
    {trip && <div className="my-trip">
      <div className="planner-card trip-overview">
        <h2>{trip.destination ? displayCity(trip.destination, locale) : t('trip.fallbackName')}</h2>
        <p>{t('trip.dates', { from: formatDate(trip.date, format), to: formatDate(trip.returnDate, format) })} · {trip.people === 1 ? t('price.person') : t('price.people', { n: trip.people })}</p>
        {total && <p className="trip-total">{t('trip.total', { amount: money(total.total, total.currency, format) })} <span className="subtle-note">{t('trip.totalNote')}</span></p>}
        {trip.flight && trip.hotel && !total && <p className="subtle-note">{t('trip.noTotal')}</p>}
      </div>
      {shared ? <div className="trip-parts">
        <OfferPart kind="flight" item={trip.flight}/>
        <OfferPart kind="hotel" item={trip.hotel}/>
      </div> : <>
        <TripCheckout trip={trip} onRemove={remove}/>
        <TripExport trip={trip}/>
        <TripExtras city={trip.destination || undefined}/>
      </>}
      <section aria-labelledby="trip-plan-title" className="itinerary">
        <h2 id="trip-plan-title">{t('part.plan')}</h2>
        {trip.plan ? <>
          <p>{trip.plan.summary}</p>
          <p className="subtle-note">{t('plan.aiShort')}</p>
          <ol className="day-list">{trip.plan.days.map(day => <li key={day.day} className="day-card"><p className="day-number">{t('plan.day', { n: String(day.day).padStart(2, '0') })}</p><h3>{day.title}</h3><dl className="day-slots"><div><dt>{t('plan.morning')}</dt><dd>{day.morning}</dd></div><div><dt>{t('plan.afternoon')}</dt><dd>{day.afternoon}</dd></div><div><dt>{t('plan.evening')}</dt><dd>{day.evening}</dd></div></dl></li>)}</ol>
          {!shared && <button type="button" className="secondary-button" onClick={() => remove('plan')}>{t('plan.remove')}</button>}
        </> : <p className="subtle-note">{t('plan.none')}</p>}
      </section>
      <p className="subtle-note">{t('trip.later')}</p>
      {!shared && <button type="button" className="text-sm underline" onClick={clear}>{t('trip.clear')}</button>}
    </div>}
  </section>
}
