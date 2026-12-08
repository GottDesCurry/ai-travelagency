'use client'
import { airlineOptions, DAY_TIMES, sortLeaders, travelMinutes, type DayTime, type FlightFilters, type FlightSort } from '@/lib/flight-filters'
import type { FlightOffer } from '@/lib/flight-offers'

const TABS: { value: FlightSort; label: string }[] = [
  { value: 'best', label: 'Beste' },
  { value: 'price', label: 'Günstigste' },
  { value: 'fastest', label: 'Schnellste' },
]
function hoursAndMinutes(total: number | null): string {
  if (total === null) return ''
  const hours = Math.floor(total / 60), minutes = total % 60
  return hours ? `${hours} Std.${minutes ? ` ${minutes} Min.` : ''}` : `${minutes} Min.`
}
function money(flight: FlightOffer): string {
  return `${flight.currency} ${Math.round(flight.price).toLocaleString('de-CH')}`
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
  const leaders = sortLeaders(filtered)
  const airlines = airlineOptions(flights)
  const active = filters.directOnly || filters.airlines.length > 0 || filters.departureTimes.length > 0
  return <div className="flight-controls">
    <div className="sort-tabs" role="group" aria-label="Flüge sortieren">
      {TABS.map(tab => {
        const leader = leaders[tab.value]
        return <button key={tab.value} type="button" className="sort-tab" aria-pressed={sort === tab.value} onClick={() => onSort(tab.value)}>
          <span className="sort-tab-label">{tab.label}</span>
          {leader && <span className="sort-tab-meta">{money(leader)} · {hoursAndMinutes(travelMinutes(leader))}</span>}
        </button>
      })}
    </div>
    <div className="filter-row">
      <label className="filter-check"><input type="checkbox" checked={filters.directOnly} onChange={event => onFilters({ ...filters, directOnly: event.target.checked })}/> Nur Direktflüge (Hin- und Rückflug)</label>
      <fieldset className="filter-group">
        <legend>Abflugzeit Hinflug</legend>
        <div className="chip-row">{DAY_TIMES.map(time => <button key={time.value} type="button" className="filter-chip" aria-pressed={filters.departureTimes.includes(time.value)} onClick={() => onFilters({ ...filters, departureTimes: toggle<DayTime>(filters.departureTimes, time.value) })}>
          {time.label} <small>{time.hours}</small>
        </button>)}</div>
      </fieldset>
      {airlines.length > 1 && <fieldset className="filter-group">
        <legend>Airlines</legend>
        <div className="chip-row">{airlines.map(airline => <button key={airline.name} type="button" className="filter-chip" aria-pressed={filters.airlines.includes(airline.name)} onClick={() => onFilters({ ...filters, airlines: toggle(filters.airlines, airline.name) })}>
          {airline.name} <small>ab {flights[0]?.currency ?? ''} {Math.round(airline.minPrice).toLocaleString('de-CH')}</small>
        </button>)}</div>
      </fieldset>}
    </div>
    <div className="filter-status">
      <p role="status" className="subtle-note">{filtered.length} von {flights.length} Angeboten sichtbar</p>
      {active && <button type="button" className="text-button" onClick={() => onFilters({ directOnly: false, airlines: [], departureTimes: [] })}>Filter zurücksetzen</button>}
    </div>
  </div>
}
