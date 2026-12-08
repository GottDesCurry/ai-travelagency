'use client'
import { countWith, priceBounds, SCORE_OPTIONS, STAR_OPTIONS, type HotelFilters } from '@/lib/hotel-filters'
import type { HotelOffer } from '@/lib/hotel-offers'

export default function HotelResultsControls({ hotels, filters, onFilters, sort, onSort, shown, filtered }: {
  hotels: HotelOffer[]
  filters: HotelFilters
  onFilters: (filters: HotelFilters) => void
  sort: 'price' | 'rating'
  onSort: (sort: 'price' | 'rating') => void
  shown: number
  filtered: number
}) {
  const bounds = priceBounds(hotels)
  const currency = hotels.find(hotel => hotel.price !== null)?.currency ?? ''
  const active = filters.minStars > 0 || filters.minScore > 0 || filters.maxPrice !== null
  const hasStars = hotels.some(hotel => hotel.stars !== undefined)
  const hasScores = hotels.some(hotel => hotel.reviewScore !== undefined)
  return <div className="flight-controls hotel-controls">
    <div className="result-toolbar hotel-toolbar">
      <label htmlFor="hotel-sort">Sortieren nach<br/><select id="hotel-sort" value={sort} onChange={event => onSort(event.target.value === 'rating' ? 'rating' : 'price')}><option value="price">Preis: günstig zuerst</option><option value="rating">Beste Bewertung</option></select></label>
      {bounds && <label className="price-range" htmlFor="hotel-max-price">Höchstpreis: <strong>{filters.maxPrice === null ? 'alle' : `${currency} ${filters.maxPrice.toLocaleString('de-CH')}`}</strong><br/>
        <input id="hotel-max-price" type="range" min={bounds.min} max={bounds.max} step={10} value={filters.maxPrice ?? bounds.max}
          onChange={event => { const value = Number(event.target.value); onFilters({ ...filters, maxPrice: value >= bounds.max ? null : value }) }}/>
      </label>}
    </div>
    <div className="filter-row">
      {hasStars && <fieldset className="filter-group">
        <legend>Sterne</legend>
        <div className="chip-row">{STAR_OPTIONS.map(value => <button key={value} type="button" className="filter-chip" aria-pressed={filters.minStars === value} onClick={() => onFilters({ ...filters, minStars: filters.minStars === value ? 0 : value })}>
          {value === 5 ? '5 Sterne' : `${value}+ Sterne`} <small>{countWith(hotels, filters, { minStars: value })}</small>
        </button>)}</div>
      </fieldset>}
      {hasScores && <fieldset className="filter-group">
        <legend>Gästebewertung</legend>
        <div className="chip-row">{SCORE_OPTIONS.map(option => <button key={option.value} type="button" className="filter-chip" aria-pressed={filters.minScore === option.value} onClick={() => onFilters({ ...filters, minScore: filters.minScore === option.value ? 0 : option.value })}>
          {option.label} <small>{countWith(hotels, filters, { minScore: option.value })}</small>
        </button>)}</div>
      </fieldset>}
    </div>
    <div className="filter-status">
      <p role="status" className="subtle-note">{shown} von {filtered === hotels.length ? hotels.length : `${filtered} passenden (${hotels.length} gesamt)`} Hotels sichtbar</p>
      {active && <button type="button" className="text-button" onClick={() => onFilters({ minStars: 0, minScore: 0, maxPrice: null })}>Filter zurücksetzen</button>}
    </div>
  </div>
}
