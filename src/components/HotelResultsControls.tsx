'use client'
import { countWith, priceBounds, SCORE_OPTIONS, STAR_OPTIONS, type HotelFilters } from '@/lib/hotel-filters'
import type { HotelOffer } from '@/lib/hotel-offers'
import { useI18n } from './I18nProvider'

export default function HotelResultsControls({ hotels, filters, onFilters, sort, onSort, shown, filtered }: {
  hotels: HotelOffer[]
  filters: HotelFilters
  onFilters: (filters: HotelFilters) => void
  sort: 'price' | 'rating'
  onSort: (sort: 'price' | 'rating') => void
  shown: number
  filtered: number
}) {
  const { t, format } = useI18n()
  const bounds = priceBounds(hotels)
  const currency = hotels.find(hotel => hotel.price !== null)?.currency ?? ''
  const active = filters.minStars > 0 || filters.minScore > 0 || filters.maxPrice !== null
  const hasStars = hotels.some(hotel => hotel.stars !== undefined)
  const hasScores = hotels.some(hotel => hotel.reviewScore !== undefined)
  return <div className="flight-controls hotel-controls">
    <div className="result-toolbar hotel-toolbar">
      <label htmlFor="hotel-sort">{t('hotels.sortBy')}<br/><select id="hotel-sort" value={sort} onChange={event => onSort(event.target.value === 'rating' ? 'rating' : 'price')}><option value="price">{t('hotels.sortPrice')}</option><option value="rating">{t('hotels.sortRating')}</option></select></label>
      {bounds && <label className="price-range" htmlFor="hotel-max-price">{t('hotels.maxPrice')}: <strong>{filters.maxPrice === null ? t('hotels.all') : `${currency} ${filters.maxPrice.toLocaleString(format)}`}</strong><br/>
        <input id="hotel-max-price" type="range" min={bounds.min} max={bounds.max} step={10} value={filters.maxPrice ?? bounds.max}
          onChange={event => { const value = Number(event.target.value); onFilters({ ...filters, maxPrice: value >= bounds.max ? null : value }) }}/>
      </label>}
    </div>
    <div className="filter-row">
      {hasStars && <fieldset className="filter-group">
        <legend>{t('hotels.stars')}</legend>
        <div className="chip-row">{STAR_OPTIONS.map(value => <button key={value} type="button" className="filter-chip" aria-pressed={filters.minStars === value} onClick={() => onFilters({ ...filters, minStars: filters.minStars === value ? 0 : value })}>
          {value === 5 ? t('hotels.starsFive') : t('hotels.starsMin', { n: value })} <small>{countWith(hotels, filters, { minStars: value })}</small>
        </button>)}</div>
      </fieldset>}
      {hasScores && <fieldset className="filter-group">
        <legend>{t('hotels.guestRating')}</legend>
        <div className="chip-row">{SCORE_OPTIONS.map(option => <button key={option.value} type="button" className="filter-chip" aria-pressed={filters.minScore === option.value} onClick={() => onFilters({ ...filters, minScore: filters.minScore === option.value ? 0 : option.value })}>
          {t(`hotels.score${option.value}`)} <small>{countWith(hotels, filters, { minScore: option.value })}</small>
        </button>)}</div>
      </fieldset>}
    </div>
    <div className="filter-status">
      <p role="status" className="subtle-note">{filtered === hotels.length ? t('hotels.visible', { shown, total: hotels.length }) : t('hotels.visibleFiltered', { shown, filtered, total: hotels.length })}</p>
      {active && <button type="button" className="text-button" onClick={() => onFilters({ minStars: 0, minScore: 0, maxPrice: null })}>{t('filters.reset')}</button>}
    </div>
  </div>
}
