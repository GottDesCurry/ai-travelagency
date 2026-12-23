'use client'
import { useEffect, useRef, useState } from 'react'
import FlightCard from './FlightCard'
import HotelCard from './HotelCard'
import LivePrice from './LivePrice'
import { useI18n } from './I18nProvider'
import { localCountryName } from '@/lib/country-codes'
import FlightSearchLinks from './FlightSearchLinks'
import { requestJson, loadHotels, FLIGHT_SEARCH_TIMEOUT_MS } from '@/lib/search-client'
import { flightQuery, hotelQuery } from '@/lib/trip-search'
import { hotelCityName } from '@/lib/city-lookup'
import { localCityName } from '@/lib/city-names'
import { isFlightOffer, record, type FlightOffer } from '@/lib/flight-offers'
import type { HotelOffer } from '@/lib/hotel-offers'
import { isTour, type Tour } from '@/lib/viator'
import { isItinerary, planDays, MAX_PLAN_DAYS, type Itinerary } from '@/lib/itinerary'
import { isTripIdeas, nightsBetween, type TripIdea, type TripIdeas } from '@/lib/trip-planner'
import { flightChoices, hotelChoices, tourChoices, isComposition, perPerson, fitsBudget, pickPackage, pickTours, pickFlight } from '@/lib/trip-compose'
import { bookingHotelLink } from '@/lib/booking-deeplinks'
import BookingLink from './BookingLink'
import { favoriteFromFlight, favoriteFromHotel } from '@/lib/favorites'
import type { MyTrip } from '@/lib/my-trip'

type Step = 'flights' | 'hotels' | 'tours' | 'plan' | 'pick'
type StepState = 'waiting' | 'running' | 'done'
// hotel is null when the hotel search gave nothing (e.g. search limit); flight, activities and plan still count.
interface TripPackage { flight: FlightOffer; hotel: HotelOffer | null; tours: Tour[]; why: string; byAi: boolean }
interface Build {
  idea: TripIdea
  steps: Record<Step, StepState>
  pkg: TripPackage | null
  plan: Itinerary | null
  planError: boolean
  empty: boolean
}
export interface PlannerSearch { origin: string; destination: string; date: string; returnDate: string; people: number }

async function fetchFlights(query: string, signal: AbortSignal): Promise<FlightOffer[]> {
  const data = await requestJson(`/api/flights-aggregated?${query}`, { signal }, FLIGHT_SEARCH_TIMEOUT_MS)
  return Array.isArray(data) ? data.filter(isFlightOffer) : []
}
async function fetchTours(params: URLSearchParams, signal: AbortSignal): Promise<Tour[]> {
  const data = record(await requestJson(`/api/tours?${params}`, { signal }))
  return Array.isArray(data.tours) ? data.tours.filter(isTour) : []
}
const settled = <T,>(promise: Promise<T>, fallback: T, signal: AbortSignal) => promise.catch(error => { if (signal.aborted) throw error; return fallback })

/** «Ganze Reise aus einem Satz»: AI ideas with cached prices, then a package from real offers. */
export default function TripPlanner({ origin, people, disabled, request, onSave, onOpenSearch }: { origin: string | null; people: number; disabled?: boolean; request?: { wish: string; id: number } | null; onSave: (trip: MyTrip) => void; onOpenSearch: (search: PlannerSearch) => void }) {
  const { t, format, locale } = useI18n()
  const [wish, setWish] = useState('')
  const [ideas, setIdeas] = useState<TripIdeas | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [build, setBuild] = useState<Build | null>(null)
  const [saved, setSaved] = useState(false)
  const active = useRef<AbortController | null>(null)
  useEffect(() => () => active.current?.abort(), [])

  const money = (amount: number, currency: string) => `${currency} ${Math.round(amount).toLocaleString(format)}`
  const day = (value: string) => new Date(`${value}T12:00:00Z`).toLocaleDateString(format, { day: 'numeric', month: 'short', timeZone: 'UTC' })
  const monthName = (month: number) => new Date(Date.UTC(2000, month - 1, 1)).toLocaleDateString(format, { month: 'long', timeZone: 'UTC' })
  const nightsText = (n: number) => n === 1 ? t('tp.night') : t('tp.nights', { n })
  const peopleText = (n: number) => n === 1 ? t('price.person') : t('price.people', { n })

  const ask = async (text = wish) => {
    active.current?.abort()
    const controller = new AbortController(); active.current = controller
    setLoading(true); setError(''); setIdeas(null); setBuild(null); setSaved(false)
    try {
      const data = await requestJson('/api/trip-ideas', { method: 'POST', signal: controller.signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ wish: text, origin, people, language: locale }) }, 45000)
      if (!isTripIdeas(data)) throw new Error(t('tp.invalid'))
      setIdeas(data)
    } catch (err) { if (!controller.signal.aborted) setError(err instanceof Error ? err.message : t('tp.down')) }
    finally { if (active.current === controller) { active.current = null; setLoading(false) } }
  }

  // A wish from the main search without a destination is planned here.
  const latestAsk = useRef(ask)
  useEffect(() => { latestAsk.current = ask })
  useEffect(() => {
    if (!request) return
    setWish(request.wish)
    void latestAsk.current(request.wish)
  }, [request])

  const compose = async (idea: TripIdea, trip: TripIdeas) => {
    if (!trip.origin) return
    active.current?.abort()
    const controller = new AbortController(); active.current = controller
    const { signal } = controller
    const steps: Record<Step, StepState> = { flights: 'running', hotels: 'running', tours: 'running', plan: 'running', pick: 'waiting' }
    const update = (change: Partial<Omit<Build, 'steps'>>, stepChange: Partial<Record<Step, StepState>> = {}) => setBuild(current => current && current.idea === idea ? { ...current, ...change, steps: { ...current.steps, ...stepChange } } : current)
    const done = (step: Step) => update({}, { [step]: 'done' })
    setBuild({ idea, steps, pkg: null, plan: null, planError: false, empty: false }); setSaved(false); setLoading(true)
    const nights = nightsBetween(idea.date, idea.returnDate)
    try {
      const flights = settled(fetchFlights(flightQuery(trip.origin, idea.code, idea.date, idea.returnDate, trip.people), signal), [], signal).finally(() => done('flights'))
      const hotels = settled(loadHotels(hotelQuery(hotelCityName(idea.city), idea.date, idea.returnDate, trip.people), signal), [] as HotelOffer[], signal).finally(() => done('hotels'))
      const tours = settled(fetchTours(new URLSearchParams({ city: hotelCityName(idea.city), iata: idea.code, start: idea.date, end: idea.returnDate, lang: locale }), signal), [], signal).finally(() => done('tours'))
      // The day plan runs alongside; it never blocks the package.
      const days = planDays(idea.date, idea.returnDate)
      void (days <= MAX_PLAN_DAYS
        ? requestJson('/api/itinerary', { method: 'POST', signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ destination: idea.city, date: idea.date, returnDate: idea.returnDate, people: trip.people, interests: trip.interests, language: locale }) }, 45000)
          .then(data => { if (!isItinerary(data, days)) throw new Error('plan'); update({ plan: data }, { plan: 'done' }) })
        : Promise.reject(new Error('plan'))).catch(() => { if (!signal.aborted) update({ planError: true }, { plan: 'done' }) })
      const [flightList, hotelList, tourList] = await Promise.all([flights, hotels, tours])
      update({}, { pick: 'running' })
      const flightPick = flightChoices(flightList), hotelPick = hotelChoices(hotelList), tourPick = tourChoices(tourList)
      if (!flightPick.length) { update({ empty: true}, { pick: 'done' }); return }
      if (!hotelPick.length) {
        const flightId = pickFlight(flightPick, trip.people, trip.budget), flight = flightList.find(offer => offer.id === flightId)
        if (!flight) { update({ empty: true}, { pick: 'done' }); return }
        const codes = pickTours(tourPick)
        update({ pkg: { flight, hotel: null, tours: tourList.filter(tour => codes.includes(tour.code)), why: t('tp.whyNoHotel'), byAi: false }}, { pick: 'done' })
        return
      }
      let choice: { flightId: string; hotelId: string; tourCodes: string[]; why: string; byAi: boolean } | null = null
      try {
        const data = await requestJson('/api/trip-compose', { method: 'POST', signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ wish, budget: trip.budget, people: trip.people, nights, flights: flightPick, hotels: hotelPick, tours: tourPick, language: locale }) }, 30000)
        if (isComposition(data)) choice = { ...data, byAi: true }
      } catch (err) { if (signal.aborted) throw err }
      const flightById = new Map(flightList.map(offer => [offer.id, offer])), hotelById = new Map(hotelList.map(offer => [offer.id, offer]))
      if (!choice || !flightById.has(choice.flightId) || !hotelById.has(choice.hotelId)) {
        const rule = pickPackage(flightPick, hotelPick, trip.people, trip.budget)
        choice = rule ? { ...rule, tourCodes: pickTours(tourPick), why: t('tp.whyRule'), byAi: false } : null
      }
      const flight = choice ? flightById.get(choice.flightId) : undefined, hotel = choice ? hotelById.get(choice.hotelId) : undefined
      if (!choice || !flight || !hotel) { update({ empty: true}, { pick: 'done' }); return }
      const codes = choice.tourCodes
      update({ pkg: { flight, hotel, tours: tourList.filter(tour => codes.includes(tour.code)), why: choice.why, byAi: choice.byAi }}, { pick: 'done' })
    } catch { /* aborted: a newer request replaced this one */ }
    finally { if (active.current === controller) { active.current = null; setLoading(false) } }
  }

  const save = () => {
    if (!build?.pkg || !ideas) return
    const { idea, pkg, plan } = build
    onSave({ destination: idea.city, date: idea.date, returnDate: idea.returnDate, people: ideas.people, flight: favoriteFromFlight(pkg.flight), ...(pkg.hotel ? { hotel: favoriteFromHotel(pkg.hotel) } : {}), ...(plan ? { plan } : {}), updatedAt: new Date().toISOString() })
    setSaved(true)
  }

  const tip = ideas?.budget ? ideas.ideas.find(idea => idea.flight && fitsBudget(idea.flight.price, idea.flight.currency, ideas.budget))?.code : undefined
  const stepLabel: Record<Step, string> = { flights: t('tp.step.flights'), hotels: t('tp.step.hotels'), tours: t('tp.step.tours'), plan: t('tp.step.plan'), pick: t('tp.step.pick') }
  const pkg = build?.pkg
  const amount = pkg?.hotel && pkg.hotel.price !== null ? perPerson(pkg.flight, { price: pkg.hotel.price, currency: pkg.hotel.currency }, ideas?.people ?? people) : null
  const budgetFit = pkg && ideas ? fitsBudget(amount, pkg.flight.currency, ideas.budget) : null

  return <section id="ki-reiseplaner" className="section-wrap" aria-labelledby="trip-planner-title">
    <div className="planner-card trip-planner">
      <p className="eyebrow">{t('tp.eyebrow')}</p>
      <h2 id="trip-planner-title" className="price-watch-title">{t('tp.title')}</h2>
      <p className="subtle-note">{t('tp.intro')}</p>
      <form onSubmit={event => { event.preventDefault(); void ask() }} className="advisor-form">
        <label htmlFor="trip-planner-wish" className="sr-only">{t('tp.label')}</label>
        <textarea id="trip-planner-wish" className="travel-input" rows={2} maxLength={500} value={wish} onChange={event => setWish(event.target.value)} placeholder={t('tp.placeholder')}/>
        <button type="submit" className="primary-button" disabled={disabled || loading || wish.trim().length < 3}>{loading && !build ? t('tp.thinking') : t('tp.submit')}</button>
      </form>
      {error && <p role="alert" className="notice">{error}</p>}

      {ideas && !build && <div role="status">
        {ideas.aiDown ? <p className="notice notice-warning">{t('tp.noAi', { origin: ideas.origin ?? '' })}</p> : <p>{ideas.intro}</p>}
        <p className="subtle-note">{[nightsText(ideas.nights), peopleText(ideas.people), ideas.month ? monthName(ideas.month) : '', ideas.origin ? t('tp.from', { code: ideas.origin }) : '', ideas.budget ? t('tp.budget', { amount: ideas.budget.toLocaleString(format) }) : ''].filter(Boolean).join(' · ')}</p>
        {ideas.assumed.length > 0 && <p className="subtle-note">{t('tp.assumed', { list: ideas.assumed.map(item => t(`tp.a.${item}`)).join(', ') })}</p>}
        <ul className="advisor-list">
          {ideas.ideas.map(idea => <li key={idea.code} className="watch-item">
            <div>
              <strong>{localCityName(idea.code, idea.city, locale)}</strong> ({idea.code}, {localCountryName(idea.country, format)}){tip === idea.code && <span className="recommend-badge">{t('tp.tip')}</span>}
              <p className="subtle-note">{idea.reason || t('tp.cheapIdea')}</p>
              <p className="subtle-note">{day(idea.date)} – {day(idea.returnDate)} · {idea.datesFrom === 'prices' ? t('tp.datesPrices') : idea.datesFrom === 'wish' ? t('tp.datesWish') : t('tp.datesProposal')}</p>
              {/* Cached prices only chose this idea; the number shown is a live, bookable price. */}
              {ideas.origin && <LivePrice compact origin={ideas.origin} destination={idea.code} date={idea.date} returnDate={idea.returnDate}/>}
            </div>
            <div className="watch-actions">
              <button type="button" className="secondary-button" disabled={disabled || loading || !ideas.origin} onClick={() => void compose(idea, ideas)}>{t('tp.build')}</button>
            </div>
          </li>)}
        </ul>
        {ideas.ideas.some(idea => idea.flight) && <p className="subtle-note">{t('tp.cachedNote')}</p>}
      </div>}

      {build && ideas && <div className="trip-package" aria-live="polite">
        <h3>{t('tp.packageTitle', { city: localCityName(build.idea.code, build.idea.city, locale) })}</h3>
        <p className="subtle-note">{day(build.idea.date)} – {day(build.idea.returnDate)} · {nightsText(nightsBetween(build.idea.date, build.idea.returnDate))} · {peopleText(ideas.people)}</p>
        <ul className="planner-steps">{(Object.keys(stepLabel) as Step[]).map(step => <li key={step} data-state={build.steps[step]}>{build.steps[step] === 'done' ? '✓' : build.steps[step] === 'running' ? '…' : '○'} {stepLabel[step]}</li>)}</ul>
        {build.empty && <p role="status" className="notice notice-warning">{t('tp.incomplete')}</p>}
        {build.empty && ideas.origin && <FlightSearchLinks query={{ origin: ideas.origin, destination: build.idea.code, date: build.idea.date, returnDate: build.idea.returnDate, adults: ideas.people }}/>}
        {pkg && <>
          <div className="combination-card">
            <p className="eyebrow">{t('tp.why')}</p>
            <p>{pkg.why}</p>
            {!pkg.hotel ? null : pkg.hotel.price !== null && pkg.flight.currency === pkg.hotel.currency
              ? <p><strong>{t('tp.total', { amount: money(pkg.flight.price + pkg.hotel.price, pkg.flight.currency) })}</strong>{amount !== null && ideas.people > 1 ? ` · ${t('tp.perPerson', { amount: money(amount, pkg.flight.currency) })}` : ''}{budgetFit === true ? ` · ${t('tp.inBudget')}` : ''}</p>
              : <p className="subtle-note">{t('tp.noTotal')}</p>}
            {budgetFit === false && <p className="subtle-note">{t('tp.overBudget')}</p>}
            {ideas.budget && budgetFit === null && pkg.hotel && pkg.hotel.price !== null && pkg.flight.currency === pkg.hotel.currency && <p className="subtle-note">{t('tp.budgetUnknown')}</p>}
          </div>
          <div className="offer-grid">
            <div className="offer-wrap"><FlightCard flight={pkg.flight} adults={ideas.people}/></div>
            {pkg.hotel
              ? <HotelCard hotel={pkg.hotel} stay={{ nights: nightsBetween(build.idea.date, build.idea.returnDate), adults: ideas.people }}/>
              : <div className="offer-wrap hotel-fallback"><p>{t('tp.noHotel', { city: localCityName(build.idea.code, build.idea.city, locale) })}</p><BookingLink url={bookingHotelLink(hotelCityName(build.idea.city), { city: hotelCityName(build.idea.city), checkin: build.idea.date, checkout: build.idea.returnDate, adults: ideas.people })} label={t('tp.hotelSearch')}/></div>}
          </div>
          {pkg.tours.length > 0 && <div>
            <h4>{t('tp.activities')}</h4>
            <ul className="advisor-list">{pkg.tours.map(tour => <li key={tour.code} className="watch-item">
              <div><strong>{tour.title}</strong><p className="subtle-note">{t('tp.tourFrom', { amount: money(tour.price, tour.currency) })}</p></div>
              <div className="watch-actions"><a href={tour.link} target="_blank" rel="sponsored noopener noreferrer" className="text-button">{t('tours.view')}</a><span className="partner-badge">{t('partner.badge')}</span></div>
            </li>)}</ul>
          </div>}
        </>}
        {build.plan && <details className="trip-plan">
          <summary>{t('tp.planTitle')}: {build.plan.summary}</summary>
          <ol>{build.plan.days.map(item => <li key={item.day}><strong>{item.title}</strong><p className="subtle-note">{item.morning} {item.afternoon} {item.evening}</p></li>)}</ol>
        </details>}
        {build.planError && <p className="subtle-note">{t('tp.planFailed')}</p>}
        <div className="watch-actions">
          {pkg && <button type="button" className="primary-button" disabled={saved} onClick={save}>{saved ? t('tp.saved') : t('tp.save')}</button>}
          <button type="button" className="secondary-button" disabled={loading} onClick={() => ideas.origin && onOpenSearch({ origin: ideas.origin, destination: build.idea.code, date: build.idea.date, returnDate: build.idea.returnDate, people: ideas.people })}>{t('tp.openSearch')}</button>
          <button type="button" className="text-button" onClick={() => { active.current?.abort(); setBuild(null); setLoading(false) }}>{t('tp.back')}</button>
        </div>
        {pkg?.tours.length ? <p className="subtle-note">{t('partner.disclosure')}</p> : null}
      </div>}
      <p className="subtle-note">{t('tp.note')}</p>
    </div>
  </section>
}
