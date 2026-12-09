'use client'
import { partnerRedirect } from '@/lib/affiliate'
import { TRIP_EXTRAS } from '@/lib/trip-extras'
import { useI18n } from './I18nProvider'
import { usePartnerLinksActive } from './usePartnerLinks'

/** Car rental, transfer, eSIM and insurance partners. Shown only once partner links are set up. */
export default function TripExtras({ city }: { city?: string }) {
  const { t } = useI18n()
  const active = usePartnerLinksActive()
  if (!active) return null
  return <section className="section-wrap" aria-labelledby="extras-title">
    <div className="section-heading"><p className="eyebrow">{t('extras.eyebrow')}</p><h2 id="extras-title">{city ? t('extras.titleCity', { city }) : t('extras.title')}</h2><p>{t('extras.note')}</p></div>
    <div className="offer-grid">{TRIP_EXTRAS.map(extra => <article key={extra.id} className="offer-card extra-card">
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
