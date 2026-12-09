'use client'
import { useState } from 'react'
import Image from 'next/image'
import BookingLink from './BookingLink'
import FavoriteButton from './FavoriteButton'
import { TripChoiceButton, type FavoriteControl, type TripChoice } from './FlightCard'
import { HOTEL_PROVIDER_LABELS, type HotelOffer } from '@/lib/hotel-offers'
import { useI18n } from './I18nProvider'
import { translate, type Locale } from '@/lib/i18n'

function scoreWord(rating: string): string {
  return rating.replace(/\s*\(\d+(?:\.\d+)?\/10\)\s*$/, '').trim()
}
export function hotelPriceNote(price: number | null, currency: string, stay?: { nights: number; adults: number }, locale: Locale = 'de', format = 'de-CH'): string {
  const t = (key: Parameters<typeof translate>[1], vars?: Record<string, string | number>) => translate(locale, key, vars)
  if (price === null) return t('price.none')
  if (!stay || stay.nights < 1) return t('price.stay')
  const guests = stay.adults === 1 ? t('price.person') : t('price.people', { n: stay.adults })
  const nights = stay.nights === 1 ? t('price.night') : t('price.nights', { n: stay.nights })
  const note = t('price.stayFor', { nights, guests })
  const perNight = `${(price / stay.nights).toLocaleString(format, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`
  return stay.nights > 1 ? `${note} · ${t('price.perNight', { amount: perNight })}` : note
}
export default function HotelCard({ hotel, favorite, tripChoice, stay }: { hotel: HotelOffer; favorite?: FavoriteControl; tripChoice?: TripChoice; stay?: { nights: number; adults: number } }) {
  const [photoFailed, setPhotoFailed] = useState(false)
  const { t, locale, format } = useI18n()
  const word = scoreWord(hotel.rating)
  return <article className="HotelCard offer-card hotel-card">
    <div className="hotel-photo">
      {hotel.photo && !photoFailed ? <Image src={hotel.photo} alt={hotel.name} fill unoptimized className="object-cover" onError={() => setPhotoFailed(true)} /> : <span className="hotel-photo-empty" aria-hidden="true">🏨</span>}
      {favorite && <span className="hotel-photo-favorite"><FavoriteButton {...favorite} label={`Hotel ${hotel.name}`}/></span>}
    </div>
    {hotel.testData && <span className="test-badge">{t('card.testData')}</span>}
    <div className="hotel-head">
      <div>
        <h3>{hotel.name}</h3>
        {hotel.stars && <p className="hotel-stars" aria-label={`${hotel.stars} Sterne`}>{'★'.repeat(hotel.stars)}</p>}
        {hotel.address && <p className="hotel-area">{hotel.address}</p>}
      </div>
      {hotel.reviewScore !== undefined && <p className="review-badge" aria-label={`Bewertung ${hotel.reviewScore.toFixed(1)} von 10`}>{hotel.reviewScore.toFixed(1)}</p>}
    </div>
    {(word || hotel.reviewCount !== undefined) && <p className="review-line">{word}{word && hotel.reviewCount !== undefined ? ' · ' : ''}{hotel.reviewCount !== undefined ? t('card.reviews', { n: hotel.reviewCount.toLocaleString(format) }) : ''}</p>}
    <div className="flight-footer">
      <div>
        <p className="offer-price">{hotel.price === null ? t('card.priceAtProvider') : `${hotel.price.toLocaleString(format, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${hotel.currency}`}</p>
        <p className="price-note">{hotelPriceNote(hotel.price, hotel.currency, stay, locale, format)}{hotel.provider ? ` ${t('price.by', { provider: HOTEL_PROVIDER_LABELS[hotel.provider] })}` : ''}</p>
        {hotel.alsoAt?.map(other => <p key={other.provider} className="price-note price-elsewhere">{t('price.sameHotel', { provider: HOTEL_PROVIDER_LABELS[other.provider], amount: `${other.price.toLocaleString(format, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${other.currency}` })}</p>)}
      </div>
      <div className="flight-actions">
        {hotel.testData ? <p className="text-sm text-gray-500">Testangebot aus der Nuitée-Sandbox. Eine Buchung ist hier nicht möglich.</p> : <BookingLink url={hotel.bookingLink} label={t('card.toHotel')} />}
        {tripChoice && <TripChoiceButton choice={tripChoice} label={`Hotel ${hotel.name}`}/>}
      </div>
    </div>
  </article>
}
