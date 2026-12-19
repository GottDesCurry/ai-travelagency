'use client'
import { partnerRedirect } from '@/lib/affiliate'
import { countryOf, hotelCityName } from '@/lib/city-lookup'
import { localCityName } from '@/lib/city-names'
import { tripExtras } from '@/lib/trip-extras'
import { useI18n } from './I18nProvider'
import { usePartnerLinksActive } from './usePartnerLinks'

/** Car rental, transfer, eSIM, tickets, city pass, luggage and delay partners. Shown only once partner links are set up. */
export default function TripExtras({ city, iata }: { city?: string; iata?: string }) {
  const { t, locale } = useI18n()
  const active = usePartnerLinksActive()
  if (!active) return null
  const place = iata ?? city
  const shown = city && iata ? localCityName(iata, city, locale) : city
  const extras = tripExtras(place ? countryOf(place) : null, place ? hotelCityName(place) : null)
  return <section className="section-wrap" aria-labelledby="extras-title">
    <div className="section-heading"><p className="eyebrow">{t('extras.eyebrow')}</p><h2 id="extras-title">{shown ? t('extras.titleCity', { city: shown }) : t('extras.title')}</h2><p>{t('extras.note')}</p></div>
    <div className="offer-grid">{extras.map(extra => <article key={extra.id} className="offer-card extra-card">
      <p className="extra-icon" aria-hidden="true">{extra.icon}</p>
      <h3>{t(`extras.${extra.id}.title`)}</h3>
      <p>{t(`extras.${extra.id}.text`)}</p>
      <div className="flight-actions">
        <a href={partnerRedirect(extra.link)} target="_blank" rel="sponsored noopener noreferrer" className="secondary-button">{t('extras.view', { brand: extra.brand })}</a>
        <p className="partner-badge">{t('partner.badge')}</p>
      </div>
    </article>)}</div>
    <p className="subtle-note">{t('partner.disclosure')}</p>
  </section>
}
