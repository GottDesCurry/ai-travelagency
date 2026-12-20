'use client'

import { useState, useRef, useEffect, useMemo } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { airportCode, hotelCityName, resolveCity, type CityResolution } from '@/lib/city-lookup'
import { bookingHotelLink, type HotelLinkContext } from '@/lib/booking-deeplinks'
import FlightSearchLinks from '@/components/FlightSearchLinks'
import BookingLink from '@/components/BookingLink'
import { localizeError } from '@/lib/error-i18n'
import type { MessageKey } from '@/lib/i18n'
import FlightCard from '@/components/FlightCard'
import { useI18n } from '@/components/I18nProvider'
import FlightResultsControls from '@/components/FlightResultsControls'
import PriceCheck, { type AlternativeSearch, type SearchedTrip } from '@/components/PriceCheck'
import FlexibleDates from '@/components/FlexibleDates'
import BestTime from '@/components/BestTime'
import PriceWatchList from '@/components/PriceWatchList'
import TripPlanner from '@/components/TripPlanner'
import Tours, { type ToursQuery } from '@/components/Tours'
import TripExtras from '@/components/TripExtras'
import { localCityName } from '@/lib/city-names'
import { usePriceWatch } from '@/components/usePriceWatch'
import { watchId } from '@/lib/price-watch'
import HotelResultsControls from '@/components/HotelResultsControls'
import { filterHotels, NO_HOTEL_FILTERS, type HotelFilters } from '@/lib/hotel-filters'
import { filterFlights, sortFlights, NO_FLIGHT_FILTERS, type FlightFilters, type FlightSort } from '@/lib/flight-filters'
import HotelCard from '@/components/HotelCard'
import dynamic from 'next/dynamic'
import SavedSearches from '@/components/SavedSearches'
import ServiceNotice from '@/components/ServiceNotice'
import DayPlan from '@/components/DayPlan'
import TripBar from '@/components/TripBar'
import { useMyTrip } from '@/components/useMyTrip'
import FavoritesPanel from '@/components/FavoritesPanel'
import { useFavorites } from '@/components/useFavorites'
import { favoriteFromFlight, favoriteFromHotel, favoriteKey } from '@/lib/favorites'
import { cheapestCombination } from '@/lib/trip-total'
import { DestinationIdeas, DiscoverShortcuts } from '@/components/TravelLanding'
import PopularRoutes from '@/components/PopularRoutes'
import type { HotelOffer } from '@/lib/hotel-offers'
import { flightQuery, hotelQuery, validateTravelDates, validTravelDate } from '@/lib/trip-search'
import { weekendFromWish, type WeekendDates } from '@/lib/weekend-dates'
import { monthTripFromWish } from '@/lib/month-dates'
import { record, type FlightOffer } from '@/lib/flight-offers'
import { normalizeParsedTrip } from '@/lib/parsed-trip'
import { homeText } from '@/lib/i18n-home'

import { requestJson, loadFlights, loadHotels, settleSearch } from '@/lib/search-client'

const correctCitySpellingWithGPT = async (input: string, signal?: AbortSignal): Promise<string> => {
  try {
    const data = await requestJson('/api/ai-correct-city', {
      signal,
      method: 'POST',
      body: JSON.stringify({ input }),
      headers: { 'Content-Type': 'application/json' }
    })
    const corrected = record(data).corrected
    return typeof corrected === 'string' && corrected.trim() ? corrected.trim() : input
  } catch (err) {
    if (signal?.aborted) throw err
    return input
  }
}

type ResolvedCity = { ok: true; code: string | null; name: string; corrected?: string } | { ok: false; message: string }

// Known cities and IATA codes are resolved locally; only unknown input goes to the OpenAI city correction.
type Translate = (key: MessageKey, vars?: Record<string, string | number>) => string
const unresolvedCity = (t: Translate, label: string, input: string, resolution: CityResolution) => resolution.kind === 'ambiguous'
  ? t('city.ambiguous', { label, input, options: resolution.options.map(option => `${option.city} ${option.code}`).join(', ') })
  : t('city.unknown', { label, input })
const resolveCityInput = async (t: Translate, label: string, input: string, needsAirport: boolean, signal?: AbortSignal): Promise<ResolvedCity> => {
  const local = resolveCity(input)
  const code = airportCode(local)
  if (code) return { ok: true, code, name: local.kind === 'found' ? local.city : input.trim() }
  if (local.kind === 'ambiguous') return { ok: false, message: unresolvedCity(t, label, input.trim(), local) }
  const corrected = await correctCitySpellingWithGPT(input.trim(), signal)
  const retry = resolveCity(corrected)
  const correctedCode = airportCode(retry)
  if (correctedCode) return { ok: true, code: correctedCode, name: retry.kind === 'found' ? retry.city : corrected, corrected: retry.kind === 'found' ? retry.city : corrected }
  // Hotels do not need an airport: the provider location search gets the (corrected) name.
  if (!needsAirport) return { ok: true, code: null, name: corrected, ...(cityKeyChanged(input, corrected) ? { corrected } : {}) }
  return { ok: false, message: unresolvedCity(t, label, input.trim(), local) }
}
const cityKeyChanged = (a: string, b: string) => a.trim().toLowerCase() !== b.trim().toLowerCase()
const HOTEL_PAGE = 6
// Leaflet and its CSS load only when someone opens the map.
const HotelMap = dynamic(() => import('@/components/HotelMap'), { ssr: false })

function nightsBetween(start: string, end: string): number {
  const nights = Math.round((Date.parse(`${end}T12:00:00Z`) - Date.parse(`${start}T12:00:00Z`)) / 86400000)
  return Number.isInteger(nights) && nights > 0 ? nights : 0
}

export default function Home() {
  const [origin, setOrigin] = useState('ZRH')
  const [destination, setDestination] = useState('BER')
  const [date, setDate] = useState('')
  const [returnDate, setReturnDate] = useState('')
  const [people, setPeople] = useState<number>(1)
  const [searchFlights, setSearchFlights] = useState(true)
  const [searchHotels, setSearchHotels] = useState(true)
  const [prompt, setPrompt] = useState('')
  const [flightResults, setFlightResults] = useState<FlightOffer[]>([])
  const [recommendedFlightIds, setRecommendedFlightIds] = useState<string[]>([])
  const [promptWarning, setPromptWarning] = useState('')
  const [flightFilters, setFlightFilters] = useState<FlightFilters>(NO_FLIGHT_FILTERS)
  const [flightSort, setFlightSort] = useState<FlightSort>('best')
  const [hotelResults, setHotelResults] = useState<HotelOffer[]>([])
  const [hotelSort, setHotelSort] = useState<'price' | 'rating'>('price')
  const [hotelLimit, setHotelLimit] = useState(HOTEL_PAGE)
  const [hotelView, setHotelView] = useState<'list' | 'map'>('list')
  const [searched, setSearched] = useState<{ nights: number; adults: number } | null>(null)
  const [hotelFilters, setHotelFilters] = useState<HotelFilters>(NO_HOTEL_FILTERS)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [invalidFields, setInvalidFields] = useState<string[]>([])
  const errorSummary = useRef<HTMLParagraphElement>(null)

  const [searchedTrip, setSearchedTrip] = useState<SearchedTrip | null>(null)
  const [toursQuery, setToursQuery] = useState<ToursQuery | null>(null)
  const [pendingSearch, setPendingSearch] = useState(false)
  // «nächstes Wochenende» on a weekday: the visitor picks which weekend; the pick is kept for this wish.
  const [weekendChoice, setWeekendChoice] = useState<{ thisWeekend: WeekendDates; nextWeekend: WeekendDates } | null>(null)
  const chosenWeekend = useRef<{ prompt: string; dates: WeekendDates } | null>(null)
  const [flightError, setFlightError] = useState('')
  const [hotelError, setHotelError] = useState('')
  // When the hotel search fails, a plain Booking.com search for the same stay is offered instead.
  const [hotelFallback, setHotelFallback] = useState<HotelLinkContext | null>(null)
  const [flightDone, setFlightDone] = useState(false)
  const [hotelDone, setHotelDone] = useState(false)
  const [today, setToday] = useState('')
  const favorites = useFavorites()
  const priceWatch = usePriceWatch()
  const { t, locale, format } = useI18n()
  const comboMoney = (value: number) => value.toLocaleString(format, { minimumFractionDigits: 2 })
  const myTrip = useMyTrip()
  // Set after mount so server and client render the same markup.
  useEffect(() => { setToday(new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Zurich' })) }, [])
  // Route pages (/fluege/…) link here with ?von=ZRH&nach=BER: only airport codes are taken over.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const from = params.get('von') ?? '', to = params.get('nach') ?? ''
    if (/^[A-Z]{3}$/.test(from)) setOrigin(from)
    if (/^[A-Z]{3}$/.test(to)) { setDestination(to); destinationChosen.current = true }
    // «Reiseziele für dein Budget» also passes dates and travellers and starts the search (suche=1).
    const hin = params.get('hin'), zurueck = params.get('zurueck'), personen = Number(params.get('personen'))
    const now = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Zurich' })
    const dated = validTravelDate(hin) && hin >= now
    if (dated) setDate(hin)
    if (dated && validTravelDate(zurueck) && zurueck > hin) setReturnDate(zurueck)
    if (Number.isInteger(personen) && personen >= 1 && personen <= 9) setPeople(personen)
    if (params.get('suche') === '1' && dated && /^[A-Z]{3}$/.test(from) && /^[A-Z]{3}$/.test(to) && from !== to) {
      setSearchFlights(true); setSearchHotels(true); setPendingSearch(true)
    }
  }, [])
  // A wish without a destination goes to the AI trip planner, unless the visitor chose the
  // destination in the form (typed, from a link, an idea or a saved search): the form default is no choice.
  const destinationChosen = useRef(false)
  const [plannerRequest, setPlannerRequest] = useState<{ wish: string; id: number } | null>(null)
  const searchInProgress = useRef(false)
  const activeSearch = useRef<AbortController | null>(null)
  useEffect(() => () => activeSearch.current?.abort(), [])
  useEffect(() => {
    if (error && !loading) errorSummary.current?.focus()
  }, [error, loading])

  const handleSearch = async () => {
    if (searchInProgress.current) return
    searchInProgress.current = true
    const controller = new AbortController()
    activeSearch.current = controller
    setError('')
    setInvalidFields([])
    setFlightError('')
    setHotelError(''); setHotelFallback(null)
    setFlightDone(false)
    setHotelDone(false)
    setLoading(true)
    setFlightResults([])
    setFlightFilters(NO_FLIGHT_FILTERS)
    setRecommendedFlightIds([])
    setPromptWarning('')
    setWeekendChoice(null)
    setHotelResults([]); setHotelLimit(HOTEL_PAGE); setHotelFilters(NO_HOTEL_FILTERS)

    let newOrigin = origin.trim()
    let newDestination = destination.trim()
    let newDate = date
    let newReturnDate = returnDate
    let newPeople = people
    const notes: string[] = []
    let toPlanner = false

    try {
      if (prompt.trim() !== '') {
        try {
        const parsed = normalizeParsedTrip(await requestJson('/api/parse-trip', {
          signal: controller.signal,
          method: 'POST',
          body: JSON.stringify({ prompt }),
          headers: { 'Content-Type': 'application/json' }
        }))

        if (parsed.origin) { newOrigin = parsed.origin; setOrigin(parsed.origin) }
        else if (searchFlights) notes.push(t('prompt.noOrigin', { value: newOrigin }))
        // A destination read from an earlier wish does not count as chosen: «4 Tage Sonne im März»
        // after «Barcelona im Mai» goes to the planner instead of searching Barcelona again.
        if (parsed.destination) { newDestination = parsed.destination; setDestination(parsed.destination) }
        else if (!destinationChosen.current) toPlanner = true
        else notes.push(t('prompt.noDestination', { value: newDestination }))
        // «Dieses / nächstes Wochenende» is decided by fixed rules, not by the AI: the AI sometimes
        // leaves it empty (ambiguous) and sometimes guesses. On a weekday the visitor picks one.
        const picked = chosenWeekend.current?.prompt === prompt ? chosenWeekend.current.dates : null
        const weekend = picked ? { kind: 'dates' as const, dates: picked } : weekendFromWish(prompt, new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Zurich' }))
        if (weekend?.kind === 'choice') {
          if (!parsed.people) notes.push(t('prompt.noPeople', { n: newPeople }))
          if (typeof parsed.people === 'number' && parsed.people > 0) setPeople(parsed.people)
          setPromptWarning(notes.join(' '))
          setWeekendChoice({ thisWeekend: weekend.thisWeekend, nextWeekend: weekend.nextWeekend })
          return
        }
        const weekendDates = weekend?.kind === 'dates' ? weekend.dates : null
        // «Barcelona im Mai» names a month but no day: search the first Friday of that month,
        // unless the form already holds a day in that month. The visitor sees which days.
        const monthTrip = !parsed.date && !weekendDates ? monthTripFromWish(prompt, new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Zurich' })) : null
        const monthDates = monthTrip && newDate.slice(0, 7) !== monthTrip.date.slice(0, 7) ? monthTrip : null
        if (monthDates) notes.push(t('prompt.monthDates', { range: weekendLabel(monthDates), n: monthDates.nights }))
        else if (!parsed.date && !weekendDates) notes.push(newDate ? t('prompt.noDateUsed', { value: newDate }) : t('prompt.noDate'))
        if (!parsed.people) notes.push(t('prompt.noPeople', { n: newPeople }))

        const wishDate = weekendDates?.date ?? parsed.date ?? monthDates?.date ?? null
        const wishReturn = weekendDates ? weekendDates.returnDate : monthDates ? monthDates.returnDate : parsed.returnDate
        if (wishDate) {
          newDate = wishDate
          setDate(newDate)
        }
        if (wishReturn) {
          newReturnDate = wishReturn
          setReturnDate(newReturnDate)
        }

        if (typeof parsed?.people === 'number' && parsed.people > 0) {
          newPeople = parsed.people
          setPeople(newPeople)
        }
        } catch (err) {
          if (controller.signal.aborted) throw err
          const reason = err instanceof Error && /KI|Reise|Zeichen/.test(err.message) ? ` (${localizeError(err.message, locale, t)})` : ''
          notes.push(t('prompt.failed') + reason)
        }
      }
      if (toPlanner) {
        // «4 Tage Sonne im März» names no destination: the planner suggests some with real prices.
        setPromptWarning(t('tp.fromSearch'))
        setPlannerRequest({ wish: prompt.trim().slice(0, 500), id: Date.now() })
        document.getElementById('trip-planner-title')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' })
        return
      }

      setPromptWarning(notes.join(' '))
      const dateError = validateTravelDates(newDate, newReturnDate, searchHotels)
      if (dateError || !Number.isInteger(newPeople) || newPeople < 1 || newPeople > 9 || (!searchFlights && !searchHotels)) {
        setInvalidFields(dateError ? ['departure-date', 'return-date'] : !Number.isInteger(newPeople) || newPeople < 1 || newPeople > 9 ? ['adults'] : ['search-flights', 'search-hotels'])
        setError(dateError || t('error.people'))
        return
      }

      if (!newDestination) {
        setInvalidFields(['destination'])
        setError(t('error.destination'))
        return
      }
      if (searchFlights && !newOrigin) {
        setInvalidFields(['origin'])
        setError(t('error.origin'))
        return
      }
      const originResult = searchFlights ? await resolveCityInput(t, t('search.origin'), newOrigin, true, controller.signal) : null
      const destinationResult = await resolveCityInput(t, t('search.destination'), newDestination, searchFlights, controller.signal)
      for (const [result, field, setField, label] of [[originResult, 'origin', setOrigin, t('search.origin')], [destinationResult, 'destination', setDestination, t('search.destination')]] as const) {
        if (!result) continue
        if (!result.ok) {
          setPromptWarning(notes.join(' '))
          setInvalidFields([field])
          setError(result.message)
          return
        }
        if (result.corrected) { setField(result.corrected); notes.push(t('prompt.recognized', { label, value: result.corrected, code: result.code ? ` (${result.code})` : '' })) }
      }
      const originCode = originResult?.ok ? originResult.code : null
      const destinationCode = destinationResult.ok ? destinationResult.code : null
      setPromptWarning(notes.join(' '))

      if (searchFlights && (!originCode || !destinationCode || originCode === destinationCode)) {
        setInvalidFields(['origin', 'destination'])
        setError(t('error.sameCity'))
        return
      }

      const tasks: Promise<void>[] = []
      setSearched({ nights: nightsBetween(newDate, newReturnDate), adults: newPeople })
      setToursQuery({ city: destinationResult.ok ? hotelCityName(destinationResult.name) : newDestination.trim(), ...(destinationCode ? { iata: destinationCode } : {}), start: newDate, end: newReturnDate })
      if (searchFlights) {
        setSearchedTrip({ origin: originCode!, destination: destinationCode!, date: newDate, returnDate: newReturnDate, people: newPeople })
        tasks.push(settleSearch(
          () => loadFlights(flightQuery(originCode!, destinationCode!, newDate, newReturnDate, newPeople), controller.signal, setRecommendedFlightIds),
          offers => { setFlightResults(offers); setFlightDone(true) },
          message => { setFlightError(message); setFlightDone(true) }
        ))
      }
      if (searchHotels) {
        const cityName = destinationResult.ok ? hotelCityName(destinationResult.name) : newDestination
        tasks.push(settleSearch(
          () => loadHotels(hotelQuery(cityName, newDate, newReturnDate, newPeople), controller.signal),
          offers => { setHotelResults(offers); if (!offers.length) setHotelFallback({ city: cityName, checkin: newDate, checkout: newReturnDate, adults: newPeople }); setHotelDone(true) },
          message => { setHotelError(message); setHotelFallback({ city: cityName, checkin: newDate, checkout: newReturnDate, adults: newPeople }); setHotelDone(true) }
        ))
      }
      await Promise.all(tasks)
    } catch (err) {
      console.error('Fehler bei der Suche:', err)
      setError(err instanceof Error ? err.message : t('error.generic'))
    } finally {
      activeSearch.current = null
      searchInProgress.current = false
      setLoading(false)
    }
  }

  // Price-check levers (other day, nearby airport) change the form and search again once the
  // new values are rendered, so the search reads exactly what the form shows.
  const latestSearch = useRef(handleSearch)
  useEffect(() => { latestSearch.current = handleSearch })
  useEffect(() => {
    if (!pendingSearch || loading) return
    setPendingSearch(false)
    void latestSearch.current()
  }, [pendingSearch, loading])
  const pickWeekend = (dates: WeekendDates) => {
    chosenWeekend.current = { prompt, dates }
    setDate(dates.date); setReturnDate(dates.returnDate)
    setWeekendChoice(null)
    setPendingSearch(true)
  }
  const weekendLabel = (dates: WeekendDates) => [dates.date, dates.returnDate].map(day => new Date(`${day}T12:00:00Z`).toLocaleDateString(format, { weekday: 'short', day: 'numeric', month: 'numeric', timeZone: 'UTC' })).join(' – ')
  const searchAlternative = (change: AlternativeSearch) => {
    if (loading) return
    if (change.origin) setOrigin(change.origin)
    if (change.destination) { setDestination(change.destination); destinationChosen.current = true }
    if (change.date) setDate(change.date)
    if (change.returnDate !== undefined) setReturnDate(change.returnDate)
    if (change.people) setPeople(change.people)
    setPrompt('')
    setPendingSearch(true)
    document.getElementById('search-title')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' })
  }

  const visibleFlights = useMemo(() => sortFlights(filterFlights(flightResults, flightFilters), flightSort), [flightResults, flightFilters, flightSort])
  const planDestination = useMemo(() => { const found = resolveCity(destination); return found.kind === 'found' ? found.city : destination.trim() }, [destination])
  const tripContext = { destination: planDestination, date, returnDate, people }
  const tripMatches = !!myTrip.trip && myTrip.trip.destination === planDestination && myTrip.trip.date === date && myTrip.trip.returnDate === returnDate && myTrip.trip.people === people
  const sortedHotels = useMemo(() => filterHotels(hotelResults, hotelFilters).sort((a, b) => hotelSort === 'rating'
    ? (b.reviewScore ?? 0) - (a.reviewScore ?? 0) || (a.price ?? Infinity) - (b.price ?? Infinity)
    : (a.price ?? Infinity) - (b.price ?? Infinity)), [hotelResults, hotelSort, hotelFilters])
  const combination = useMemo(() => cheapestCombination(flightResults, hotelResults), [flightResults, hotelResults])
  const hotelsWithLocation = hotelResults.some(hotel => hotel.location !== undefined)
  const hotelCard = (hotel: HotelOffer) => <HotelCard key={hotel.id} hotel={hotel} stay={searched ?? undefined} favorite={{ saved: favorites.has(favoriteKey('hotel', hotel.id || hotel.name)), disabled: !favorites.ready, onToggle: () => favorites.toggle(favoriteFromHotel(hotel)) }} tripChoice={{ selected: tripMatches && myTrip.trip?.hotel?.key === favoriteKey('hotel', hotel.id || hotel.name), disabled: !myTrip.ready, onSelect: () => myTrip.add(tripContext, { hotel: favoriteFromHotel(hotel) }, 'hotel') }}/>
  const fieldAccessibility = (id: string) => ({
    'aria-invalid': invalidFields.includes(id) || undefined,
    'aria-describedby': invalidFields.includes(id) ? 'search-error' : undefined,
  })

  // A new search of a watched route updates its price without any extra request. The ref
  // keeps the latest watch list, so the effect runs only when new results arrive.
  const recordWatchedPrice = useRef(priceWatch.record)
  useEffect(() => { recordWatchedPrice.current = priceWatch.record })
  useEffect(() => {
    if (!searchedTrip || !flightResults.length) return
    const currency = flightResults[0].currency
    recordWatchedPrice.current(watchId(searchedTrip), Math.min(...flightResults.filter(offer => offer.currency === currency).map(offer => offer.price)), currency)
  }, [flightResults, searchedTrip])
  const cheapestFlight = useMemo(() => flightResults.reduce<FlightOffer | null>((best, offer) => !best || offer.price < best.price ? offer : best, null), [flightResults])
  const advisorOrigin = useMemo(() => airportCode(resolveCity(origin)), [origin])

  const chooseDestination = (code: string) => {
    setDestination(code); destinationChosen.current = true
    setPrompt('')
    const field = document.getElementById('destination')
    field?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'center' })
    field?.focus({ preventScroll: true })
  }

  return <>
    <section id="reise-suche" className="section-wrap search-first" aria-labelledby="search-title">
      <div className="home-top">
        <div className="home-head">
          <h1 id="search-title" tabIndex={-1}>{t('search.title')}</h1>
          <p className="home-lead">{t('search.subtitle')}</p>
        </div>
        <div className="home-visual" aria-hidden="true">
          <Image src="/visuals/cloudscape-blue.webp" alt="" fill sizes="(max-width: 1000px) 0px, 34vw" className="home-visual-sky"/>
          <div className="home-visual-sun"/>
          <Image src="/visuals/aircraft-blue.webp" alt="" width={1774} height={887} sizes="(max-width: 1000px) 0px, 30vw" className="home-visual-plane"/>
        </div>
      </div>
      <ServiceNotice/>
      <div className="planner-card planner-grid home-card">
        <div>
          <form onSubmit={event => { event.preventDefault(); void handleSearch() }} className="planner-form">
            <fieldset disabled={loading} className="planner-form">
              <legend className="sr-only">{t('search.legend')}</legend>
              <label htmlFor="trip-prompt"><span className="field-label">{t('search.prompt')}</span>
                <textarea id="trip-prompt" maxLength={4000} value={prompt} onChange={event => setPrompt(event.target.value)} placeholder={t('search.promptPlaceholder')} className="travel-input prompt-field" rows={3}/>
              </label>
              <div className="prompt-examples" role="group" aria-labelledby="prompt-examples-label">
                <span id="prompt-examples-label">{homeText(locale, 'examples')}</span>
                {(['ex1', 'ex2', 'ex3'] as const).map(key => <button key={key} type="button" className="example-chip" onClick={() => { setPrompt(homeText(locale, key)); document.getElementById('trip-prompt')?.focus() }}>{homeText(locale, key)}</button>)}
              </div>
              <p className="form-note">{t('search.promptNote')}</p>
              <p className="manual-divider"><span>{homeText(locale, 'manual')}</span></p>
              <div className="field-grid">
                <label htmlFor="origin"><span className="field-label">{t('search.origin')}</span><input id="origin" {...fieldAccessibility('origin')} value={origin} maxLength={120} onChange={event => setOrigin(event.target.value)} placeholder="ZRH / Zürich" className="travel-input"/></label>
                <label htmlFor="destination"><span className="field-label">{t('search.destination')}</span><input id="destination" {...fieldAccessibility('destination')} value={destination} maxLength={120} onChange={event => { setDestination(event.target.value); destinationChosen.current = true }} placeholder="BER / Berlin" className="travel-input"/></label>
                <label htmlFor="departure-date"><span className="field-label">{t('search.departure')}</span><input id="departure-date" {...fieldAccessibility('departure-date')} type="date" min={today || undefined} value={date} onChange={event => setDate(event.target.value)} className="travel-input"/></label>
                <label htmlFor="return-date"><span className="field-label">{t('search.return')}</span><input id="return-date" {...fieldAccessibility('return-date')} type="date" min={date || today || undefined} value={returnDate} onChange={event => setReturnDate(event.target.value)} className="travel-input"/></label>
                <label htmlFor="adults"><span className="field-label">{t('search.adults')}</span><input id="adults" {...fieldAccessibility('adults')} type="number" min={1} max={9} step={1} value={people || ''} onChange={event => setPeople(Number(event.target.value))} className="travel-input"/></label>
              </div>
              <div className="search-options">
                <label><input id="search-flights" {...fieldAccessibility('search-flights')} type="checkbox" checked={searchFlights} onChange={event => setSearchFlights(event.target.checked)}/> {t('search.flights')}</label>
                <label><input id="search-hotels" {...fieldAccessibility('search-hotels')} type="checkbox" checked={searchHotels} onChange={event => setSearchHotels(event.target.checked)}/> {t('search.hotels')}</label>
              </div>
              <p className="form-note">{t('search.hotelNote')}</p>
              <button type="submit" disabled={loading} aria-busy={loading} className="primary-button">{loading ? t('search.searching') : t('search.submit')} <span aria-hidden="true">↗</span></button>
              <ul className="trust-list trust-under" aria-label={homeText(locale, 'trustLabel')}>
                {(['trust1', 'trust2', 'trust3'] as const).map(key => <li key={key}><span className="trust-mark" aria-hidden="true"/>{homeText(locale, key)}</li>)}
              </ul>
            </fieldset>
            {loading && <button type="button" onClick={() => activeSearch.current?.abort()} className="secondary-button">{t('search.cancel')}</button>}
            {promptWarning && <p role="status" className="notice notice-warning">{promptWarning}</p>}
            {weekendChoice && <div role="group" aria-labelledby="weekend-question" className="weekend-choice">
              <p id="weekend-question">{t('weekend.question')}</p>
              <button type="button" className="secondary-button" onClick={() => pickWeekend(weekendChoice.thisWeekend)}>{t('weekend.this', { range: weekendLabel(weekendChoice.thisWeekend) })}</button>
              <button type="button" className="secondary-button" onClick={() => pickWeekend(weekendChoice.nextWeekend)}>{t('weekend.next', { range: weekendLabel(weekendChoice.nextWeekend) })}</button>
            </div>}
            {error && <p id="search-error" ref={errorSummary} tabIndex={-1} role="alert" className="notice">{localizeError(error, locale, t)}</p>}
            <p role="status" aria-atomic="true" className="loading-state">{loading ? t(searchFlights && searchHotels ? 'search.searchingBoth' : searchFlights ? 'search.searchingFlights' : 'search.searchingHotels') : flightDone || hotelDone ? [t('search.done'), ...(flightDone ? [t('search.doneFlights', { n: flightResults.length })] : []), ...(hotelDone ? [t('search.doneHotels', { n: hotelResults.length })] : [])].join(' ') : ''}</p>
            {flightError && <p role="alert" className="notice">{t('search.flightsLabel')}: {localizeError(flightError, locale, t)}</p>}
            {hotelError && <p role="alert" className="notice">{t('search.hotelsLabel')}: {localizeError(hotelError, locale, t)}</p>}
            {hotelError && hotelFallback && <div className="hotel-fallback"><p className="subtle-note">{t('tp.noHotel', { city: toursQuery?.iata ? localCityName(toursQuery.iata, hotelFallback.city, locale) : hotelFallback.city })}</p><BookingLink url={bookingHotelLink(hotelFallback.city, hotelFallback)} label={t('tp.hotelSearch')}/></div>}
            {flightDone && !flightError && flightResults.length === 0 && <p role="status" className="empty-results">{t('search.noFlights')}</p>}
            {searchedTrip && flightDone && !loading && (flightError || flightResults.length === 0) && <FlightSearchLinks query={{ origin: searchedTrip.origin, destination: searchedTrip.destination, date: searchedTrip.date, ...(searchedTrip.returnDate ? { returnDate: searchedTrip.returnDate } : {}), adults: searchedTrip.people }} empty={!flightError}/>}
            {hotelDone && !hotelError && hotelResults.length === 0 && <p role="status" className="empty-results">{t('search.noHotels')}</p>}
            {hotelDone && !loading && !hotelError && hotelResults.length === 0 && hotelFallback && <div className="hotel-fallback"><p className="subtle-note">{t('search.hotelFallbackEmpty')}</p><BookingLink url={bookingHotelLink(hotelFallback.city, hotelFallback)} label={t('tp.hotelSearch')}/></div>}
          </form>
          <SavedSearches current={{ origin, destination, date, returnDate, people, searchFlights, searchHotels }} disabled={loading} onRestore={value => {
            setOrigin(value.origin); setDestination(value.destination); destinationChosen.current = true; setDate(value.date); setReturnDate(value.returnDate)
            setPeople(value.people); setSearchFlights(value.searchFlights); setSearchHotels(value.searchHotels); setPrompt('')
            setFlightResults([]); setRecommendedFlightIds([]); setPromptWarning(''); setHotelResults([]); setHotelFilters(NO_HOTEL_FILTERS); setError(''); setInvalidFields([]); setFlightError(''); setHotelError(''); setFlightDone(false); setHotelDone(false)
            setFlightFilters(NO_FLIGHT_FILTERS); setFlightSort('best')
          }}/>
        </div>
        <aside className="planner-sidebar" aria-label={t('side.label')}>
          <p className="eyebrow">{t('side.eyebrow')}</p><h3>{t('side.title1')}<br/>{t('side.title2')}</h3>
          <div className="sidebar-step"><span>1</span>{t('side.step1')}</div><div className="sidebar-step"><span>2</span>{t('side.step2')}</div><div className="sidebar-step"><span>3</span>{t('side.step3')}</div>
          <p className="sidebar-rule">{t('side.rule')}</p>
        </aside>
      </div>
      <p className="subtle-note" style={{ marginTop: 16 }}>{t('beta.note')}</p>
      <Link href="/kontakt#beta-feedback" className="feedback-link">{t('beta.feedback')}</Link>
    </section>
    {combination && <section className="section-wrap" aria-labelledby="combination-title">
      <div className="combination-card">
        <p className="eyebrow">{t('combo.eyebrow')}</p>
        <h2 id="combination-title">{t('combo.title', { amount: comboMoney(combination.total), currency: combination.currency })}</h2>
        <p>{t('combo.text', { from: combination.flight.departure.iataCode, to: combination.flight.arrival.iataCode, airline: combination.flight.airline, flight: comboMoney(combination.flight.price), hotel: combination.hotel.name, hotelPrice: comboMoney(combination.hotel.price ?? 0), currency: combination.currency })}</p>
        {(combination.flight.testData || combination.hotel.testData) && <p className="test-badge">{t('card.testData')}</p>}
        <p className="subtle-note">{t('combo.note')}</p>
      </div>
    </section>}
    {flightResults.length > 0 && <section className="section-wrap" aria-labelledby="flights-title">
      <div className="section-heading"><h2 id="flights-title">{flightResults.length === 1 ? t('flights.titleOne') : t('flights.title', { count: flightResults.length })}</h2><p>{t('flights.subtitle')}</p></div>
      {searchedTrip && <PriceCheck flights={flightResults} trip={searchedTrip} disabled={loading} onSearch={searchAlternative} watch={cheapestFlight ? { saved: priceWatch.items.some(item => item.id === watchId(searchedTrip)), disabled: !priceWatch.ready, onWatch: () => priceWatch.watch({ origin: searchedTrip.origin, destination: searchedTrip.destination, date: searchedTrip.date, returnDate: searchedTrip.returnDate, people: searchedTrip.people, currency: cheapestFlight.currency }, cheapestFlight.price) } : undefined}/>}
      <FlightResultsControls flights={flightResults} sort={flightSort} onSort={setFlightSort} filters={flightFilters} onFilters={setFlightFilters} filtered={visibleFlights}/>
      <p className="subtle-note">{t('flights.recommendNote')}</p>
      {visibleFlights.length === 0 ? <div className="empty-results"><p>{t('flights.noneFiltered')}</p><button type="button" onClick={() => setFlightFilters(NO_FLIGHT_FILTERS)} className="secondary-button">{t('flights.showAll')}</button></div> : <div className="offer-grid">{visibleFlights.map(flight => <div key={flight.id} className="offer-wrap">
        <FlightCard flight={flight} adults={searched?.adults} recommended={recommendedFlightIds.includes(flight.id)} favorite={{ saved: favorites.has(favoriteKey('flight', flight.id)), disabled: !favorites.ready, onToggle: () => favorites.toggle(favoriteFromFlight(flight)) }} tripChoice={{ selected: tripMatches && myTrip.trip?.flight?.key === favoriteKey('flight', flight.id), disabled: !myTrip.ready, onSelect: () => myTrip.add(tripContext, { flight: favoriteFromFlight(flight) }, 'flight') }}/>
      </div>)}</div>}
    </section>}
    {/* For one traveller Aviasales prices are part of the flight list; for more, per person here. */}
    {searchedTrip && flightDone && <div className="section-wrap"><FlexibleDates trip={searchedTrip} disabled={loading} onSearch={searchAlternative}/></div>}
    {searchedTrip && flightDone && <div className="section-wrap"><BestTime trip={searchedTrip} disabled={loading} onSearch={searchAlternative}/></div>}
    {hotelResults.length > 0 && <section className="section-wrap" aria-labelledby="hotels-title">
      <div className="section-heading"><h2 id="hotels-title">{hotelResults.length === 1 ? t('hotels.titleOne') : t('hotels.title', { count: hotelResults.length })}</h2><p>{t('hotels.subtitle')}</p></div>
      <HotelResultsControls hotels={hotelResults} filters={hotelFilters} onFilters={value => { setHotelFilters(value); setHotelLimit(HOTEL_PAGE) }} sort={hotelSort} onSort={setHotelSort} shown={Math.min(hotelLimit, sortedHotels.length)} filtered={sortedHotels.length}/>
      {sortedHotels.length === 0 && <div className="empty-results"><p>{t('hotels.noneFiltered')}</p><button type="button" onClick={() => setHotelFilters(NO_HOTEL_FILTERS)} className="secondary-button">{t('hotels.showAll')}</button></div>}
      {hotelsWithLocation && <div className="view-toggle" role="group" aria-label={t('hotels.viewGroup')}>
        <button type="button" className="filter-chip" aria-pressed={hotelView === 'list'} onClick={() => setHotelView('list')}>{t('hotels.viewList')}</button>
        <button type="button" className="filter-chip" aria-pressed={hotelView === 'map'} onClick={() => setHotelView('map')}>{t('hotels.viewMap')}</button>
      </div>}
      {hotelView === 'map' && hotelsWithLocation ? sortedHotels.length > 0 && <HotelMap hotels={sortedHotels} total={sortedHotels.length} renderCard={hotelCard}/> : <>
        <div className="offer-grid">{sortedHotels.slice(0, hotelLimit).map(hotelCard)}</div>
        {sortedHotels.length > hotelLimit && <div className="more-results"><button type="button" className="secondary-button" onClick={() => setHotelLimit(limit => limit + HOTEL_PAGE)}>{t('hotels.more')}</button></div>}
      </>}
    </section>}
    {toursQuery && <Tours query={toursQuery}/>}
    {toursQuery && <TripExtras city={toursQuery.city} iata={toursQuery.iata}/>}
    {/* The day plan only helps once the trip has a destination and dates. */}
    {planDestination && date && <DayPlan destination={planDestination} date={date} returnDate={returnDate} people={people} saved={false} onSave={plan => myTrip.add(tripContext, { plan }, 'plan')}/>}
    <PriceWatchList items={priceWatch.items} message={priceWatch.message} today={today} disabled={loading} onRecord={priceWatch.record} onRemove={priceWatch.remove} onOpen={watch => { setSearchFlights(true); searchAlternative({ origin: watch.origin, destination: watch.destination, date: watch.date, returnDate: watch.returnDate, people: watch.people }) }}/>
    <FavoritesPanel items={favorites.items} message={favorites.message} onRemove={favorites.remove} onClear={favorites.clear}/>
    <TripBar trip={myTrip.trip} message={myTrip.message}/>
    <DiscoverShortcuts/>
    <TripPlanner origin={advisorOrigin} people={people} disabled={loading} request={plannerRequest} onSave={myTrip.replace} onOpenSearch={search => { setSearchFlights(true); setSearchHotels(true); searchAlternative(search) }}/>
    <DestinationIdeas onChoose={chooseDestination} disabled={loading}/>
    <PopularRoutes/>
  </>
}
