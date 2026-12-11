'use client'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Map as LeafletMap, Marker } from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { HotelOffer } from '@/lib/hotel-offers'
import { mappableHotels, pinLabel } from '@/lib/hotel-map'
import { useI18n } from './I18nProvider'

// OpenStreetMap standard tiles: free, no account, attribution required
// (https://operations.osmfoundation.org/policies/tiles/).
const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>'

/**
 * Hotels with a provider position as price pins on an OpenStreetMap map. Leaflet is loaded only
 * when the map is opened. A pin selects the hotel; its full card is rendered below the map.
 */
export default function HotelMap({ hotels, total, renderCard }: { hotels: HotelOffer[]; total: number; renderCard: (hotel: HotelOffer) => ReactNode }) {
  const { t, format } = useI18n()
  const container = useRef<HTMLDivElement>(null)
  const markers = useRef(new Map<string, Marker>())
  const cardRef = useRef<HTMLDivElement>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const placed = mappableHotels(hotels)
  const missing = hotels.length - placed.length
  const selected = placed.find(hotel => hotel.id === selectedId) ?? null
  // The pins are rebuilt only when the visible hotels, their prices or the language change (not on re-sorting).
  const signature = placed.map(hotel => `${hotel.id}:${hotel.price}`).sort().join('|')
  const latest = useRef({ placed, t, format })
  useEffect(() => { latest.current = { placed, t, format } })

  useEffect(() => {
    const element = container.current
    if (!signature || !element) return
    let cancelled = false
    let map: LeafletMap | null = null
    const pins = markers.current
    import('leaflet').then(({ default: L }) => {
      if (cancelled) return
      const { placed: current, t: translate, format: numbers } = latest.current
      map = L.map(element, { scrollWheelZoom: false })
      L.tileLayer(TILE_URL, { maxZoom: 19, attribution: ATTRIBUTION }).addTo(map)
      for (const hotel of current) {
        if (!hotel.location) continue
        const label = pinLabel(hotel, numbers)
        const pin = document.createElement('span')
        pin.className = 'map-pin'
        pin.textContent = label ?? '•'
        const name = translate('hotels.mapPin', { name: hotel.name, price: label ?? translate('price.none') })
        const marker = L.marker([hotel.location.lat, hotel.location.lng], { icon: L.divIcon({ html: pin, className: 'map-pin-wrap', iconSize: undefined }), title: name, alt: name, keyboard: true, riseOnHover: true })
        marker.on('click', () => setSelectedId(hotel.id))
        marker.addTo(map)
        pins.set(hotel.id, marker)
      }
      const bounds = L.latLngBounds(current.flatMap(hotel => hotel.location ? [[hotel.location.lat, hotel.location.lng] as [number, number]] : []))
      map.fitBounds(bounds, { padding: [48, 48], maxZoom: 15 })
      setState('ready')
    }).catch(() => { if (!cancelled) setState('failed') })
    return () => {
      cancelled = true
      pins.clear()
      map?.remove()
    }
  }, [signature, format])

  useEffect(() => {
    for (const [id, marker] of markers.current) {
      marker.getElement()?.querySelector('.map-pin')?.classList.toggle('is-selected', id === selectedId)
      marker.setZIndexOffset(id === selectedId ? 1000 : 0)
    }
    if (selectedId) cardRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [selectedId, state])

  if (!placed.length) return <p className="subtle-note map-note">{t('hotels.mapNone')}</p>
  return <div className="hotel-map-wrap">
    <p className="subtle-note map-note" role="status">{t('hotels.mapCount', { shown: placed.length, total })}{missing > 0 ? ` ${t('hotels.mapMissing', { n: missing })}` : ''}{state === 'ready' ? ` ${t('hotels.mapHint')}` : ''}</p>
    {state === 'loading' && <p className="subtle-note map-loading">{t('hotels.mapLoading')}</p>}
    <div className="hotel-map" ref={container} role="region" aria-label={t('hotels.mapLabel')} aria-busy={state === 'loading'}/>
    {state === 'failed' && <p className="subtle-note">{t('hotels.mapFailed')}</p>}
    {selected && <div className="map-selection" ref={cardRef}>
      <button type="button" className="text-button" onClick={() => setSelectedId(null)}>{t('hotels.mapClose')}</button>
      {renderCard(selected)}
    </div>}
  </div>
}
