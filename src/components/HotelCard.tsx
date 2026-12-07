'use client'
import Image from 'next/image'
import BookingLink from './BookingLink'
import FavoriteButton from './FavoriteButton'
import { TripChoiceButton, type FavoriteControl, type TripChoice } from './FlightCard'
import type { HotelOffer } from '@/lib/hotel-offers'
export default function HotelCard({ hotel, favorite, tripChoice }: { hotel: HotelOffer; favorite?: FavoriteControl; tripChoice?: TripChoice }) {
  return <article className="HotelCard offer-card space-y-3">
    {hotel.photo && <div className="hotel-photo"><Image src={hotel.photo} alt={hotel.name} fill unoptimized className="object-cover" /></div>}
    <div className="offer-card-top"><h3 className="text-lg font-bold">{hotel.name}</h3>{favorite && <FavoriteButton {...favorite} label={`Hotel ${hotel.name}`}/>}</div>
    {hotel.testData && <span className="test-badge">Testdaten · nicht buchbar</span>}
    {hotel.rating && <p>{hotel.rating}</p>}
    {hotel.address && <p>📍 {hotel.address}</p>}
    <p className="offer-price">{hotel.price === null ? 'Preis nicht verfügbar' : `${hotel.price.toLocaleString('de-CH', { minimumFractionDigits: 2 })} ${hotel.currency} laut Anbieter für den gewählten Aufenthalt`}</p>
    {tripChoice && <TripChoiceButton choice={tripChoice} label={`Hotel ${hotel.name}`}/>}
    {hotel.testData ? <p className="text-sm text-gray-500">Testangebot aus der Nuitée-Sandbox. Eine Buchung ist hier nicht möglich.</p> : <BookingLink url={hotel.bookingLink} label="Zum Hotelangebot" />}
  </article>
}
