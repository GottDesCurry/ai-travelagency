'use client'
import { useState } from 'react'
import Image from 'next/image'
import BookingLink from './BookingLink'
import FavoriteButton from './FavoriteButton'
import { TripChoiceButton, type FavoriteControl, type TripChoice } from './FlightCard'
import type { HotelOffer } from '@/lib/hotel-offers'

function scoreWord(rating: string): string {
  return rating.replace(/\s*\(\d+(?:\.\d+)?\/10\)\s*$/, '').trim()
}
const chf = (value: number) => value.toLocaleString('de-CH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export function hotelPriceNote(price: number | null, currency: string, stay?: { nights: number; adults: number }): string {
  if (price === null) return 'Kein Preis in der Anbieterantwort'
  if (!stay || stay.nights < 1) return 'Gesamtpreis für den Aufenthalt laut Anbieter'
  const guests = `${stay.adults} ${stay.adults === 1 ? 'Person' : 'Personen'}`
  const nights = `${stay.nights} ${stay.nights === 1 ? 'Nacht' : 'Nächte'}`
  return stay.nights > 1 ? `Gesamtpreis für ${nights}, ${guests} · ≈ ${chf(price / stay.nights)} ${currency} pro Nacht` : `Gesamtpreis für ${nights}, ${guests}`
}
export default function HotelCard({ hotel, favorite, tripChoice, stay }: { hotel: HotelOffer; favorite?: FavoriteControl; tripChoice?: TripChoice; stay?: { nights: number; adults: number } }) {
  const [photoFailed, setPhotoFailed] = useState(false)
  const word = scoreWord(hotel.rating)
  return <article className="HotelCard offer-card hotel-card">
    <div className="hotel-photo">
      {hotel.photo && !photoFailed ? <Image src={hotel.photo} alt={hotel.name} fill unoptimized className="object-cover" onError={() => setPhotoFailed(true)} /> : <span className="hotel-photo-empty" aria-hidden="true">🏨</span>}
      {favorite && <span className="hotel-photo-favorite"><FavoriteButton {...favorite} label={`Hotel ${hotel.name}`}/></span>}
    </div>
    {hotel.testData && <span className="test-badge">Testdaten · nicht buchbar</span>}
    <div className="hotel-head">
      <div>
        <h3>{hotel.name}</h3>
        {hotel.stars && <p className="hotel-stars" aria-label={`${hotel.stars} Sterne`}>{'★'.repeat(hotel.stars)}</p>}
        {hotel.address && <p className="hotel-area">{hotel.address}</p>}
      </div>
      {hotel.reviewScore !== undefined && <p className="review-badge" aria-label={`Bewertung ${hotel.reviewScore.toFixed(1)} von 10`}>{hotel.reviewScore.toFixed(1)}</p>}
    </div>
    {(word || hotel.reviewCount !== undefined) && <p className="review-line">{word}{word && hotel.reviewCount !== undefined ? ' · ' : ''}{hotel.reviewCount !== undefined ? `${hotel.reviewCount.toLocaleString('de-CH')} Bewertungen` : ''}</p>}
    <div className="flight-footer">
      <div>
        <p className="offer-price">{hotel.price === null ? 'Preis beim Anbieter' : `${hotel.price.toLocaleString('de-CH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${hotel.currency}`}</p>
        <p className="price-note">{hotelPriceNote(hotel.price, hotel.currency, stay)}</p>
      </div>
      <div className="flight-actions">
        {hotel.testData ? <p className="text-sm text-gray-500">Testangebot aus der Nuitée-Sandbox. Eine Buchung ist hier nicht möglich.</p> : <BookingLink url={hotel.bookingLink} label="Zum Hotelangebot" />}
        {tripChoice && <TripChoiceButton choice={tripChoice} label={`Hotel ${hotel.name}`}/>}
      </div>
    </div>
  </article>
}
