'use client'
import { airlineOptions, DAY_TIMES, sortLeaders, travelMinutes, type DayTime, type FlightFilters, type FlightSort } from '@/lib/flight-filters'
import type { FlightOffer } from '@/lib/flight-offers'
import { useI18n } from './I18nProvider'

const TABS = [
  { value: 'best', label: 'flights.best' },
  { value: 'price', label: 'flights.cheapest' },
  { value: 'fastest', label: 'flights.fastest' },
] as const satisfies readonly { value: FlightSort; label: string }[]
function hoursAndMinutes(total: number | null, h: string, min: string): string {
  if (total === null) return ''
  const hours = Math.floor(total / 60), minutes = total % 60
  return hours ? `${hours} ${h}${minutes ? ` ${minutes} ${min}` : ''}` : `${minutes} ${min}`
}
function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter(item => item !== value) : [...list, value]
}

export default function FlightResultsControls({ flights, sort, onSort, filters, onFilters, filtered }: {
  flights: FlightOffer[]
  sort: FlightSort
  onSort: (sort: FlightSort) => void
  filters: FlightFilters
  onFilters: (filters: FlightFilters) => void
  filtered: FlightOffer[]
}) {
  const { t, format } = useI18n()
  const money = (flight: FlightOffer) => `${flight.currency} ${Math.round(flight.price).toLocaleString(format)}`
  const leaders = sortLeaders(filtered)
  const airlines = airlineOptions(flights)
  const active = filters.directOnly || filters.airlines.length > 0 || filters.departureTimes.length > 0
  return <div className="flight-controls">
    <div className="sort-tabs" role="group" aria-label={t('flights.sortGroup')}>
      {TABS.map(tab => {
        const leader = leaders[tab.value]
        return <button key={tab.value} type="button" className="sort-tab" aria-pressed={sort === tab.value} onClick={() => onSort(tab.value)}>
          <span className="sort-tab-label">{t(tab.label)}</span>
          {leader && <span className="sort-tab-meta">{money(leader)} · {hoursAndMinutes(travelMinutes(leader), t('unit.hours'), t('unit.minutes'))}</span>}
        </button>
      })}
    </div>
    <div className="filter-row">
      <label className="filter-check"><input type="checkbox" checked={filters.directOnly} onChange={event => onFilters({ ...filters, directOnly: event.target.checked })}/> {t('flights.directOnly')}</label>
      <fieldset className="filter-group">
        <legend>{t('flights.departureTime')}</legend>
        <div className="chip-row">{DAY_TIMES.map(time => <button key={time.value} type="button" className="filter-chip" aria-pressed={filters.departureTimes.includes(time.value)} onClick={() => onFilters({ ...filters, departureTimes: toggle<DayTime>(filters.departureTimes, time.value) })}>
          {t(`flights.${time.value}`)} <small>{time.hours.replace(' Uhr', t('unit.clock'))}</small>
        </button>)}</div>
      </fieldset>
      {airlines.length > 1 && <fieldset className="filter-group">
        <legend>{t('flights.airlines')}</legend>
        <div className="chip-row">{airlines.map(airline => <button key={airline.name} type="button" className="filter-chip" aria-pressed={filters.airlines.includes(airline.name)} onClick={() => onFilters({ ...filters, airlines: toggle(filters.airlines, airline.name) })}>
          {airline.name} <small>{t('flights.from')} {flights[0]?.currency ?? ''} {Math.round(airline.minPrice).toLocaleString(format)}</small>
        </button>)}</div>
      </fieldset>}
    </div>
    <div className="filter-status">
      <p role="status" className="subtle-note">{t('filters.visible', { shown: filtered.length, total: flights.length })}</p>
      {active && <button type="button" className="text-button" onClick={() => onFilters({ directOnly: false, airlines: [], departureTimes: [] })}>{t('filters.reset')}</button>}
    </div>
  </div>
}
