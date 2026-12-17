'use client'
import { flightSearchLinks, type FlightLinkQuery } from '@/lib/flight-search-links'
import { useI18n } from './I18nProvider'
import { usePartnerLinks } from './usePartnerLinks'

/** Shown when no live flight source answered, or none had a flight (empty): direct searches at Google Flights and Aviasales, without a price. */
export default function FlightSearchLinks({ query, empty = false }: { query: FlightLinkQuery; empty?: boolean }) {
  const { t, locale } = useI18n()
  const partner = usePartnerLinks()
  const links = flightSearchLinks(query, locale)
  if (!links.google && !links.aviasales) return null
  return <div className="hotel-fallback flight-fallback">
    <p className="subtle-note">{t(empty ? 'search.flightFallbackEmpty' : 'search.flightFallback')}</p>
    <p className="watch-actions">
      {links.google && <a href={links.google} target="_blank" rel="noopener noreferrer" className="secondary-button">Google Flights</a>}
      {links.aviasales && <a href={partner(links.aviasales)} target="_blank" rel="sponsored noopener noreferrer" className="secondary-button">Aviasales</a>}
    </p>
  </div>
}
