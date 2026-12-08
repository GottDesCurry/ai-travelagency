'use client'
import { useCallback, useEffect, useState } from 'react'
import { MY_TRIP_KEY, decodeMyTrip, encodeMyTrip, removeFromMyTrip, updateMyTrip, type MyTrip, type TripContext } from '@/lib/my-trip'
import type { Favorite } from '@/lib/favorites'
import type { Itinerary } from '@/lib/itinerary'

export function useMyTrip() {
  const [trip, setTrip] = useState<MyTrip | null>(null)
  const [ready, setReady] = useState(false)
  const [message, setMessage] = useState('')
  useEffect(() => {
    try { setTrip(decodeMyTrip(localStorage.getItem(MY_TRIP_KEY))); setReady(true) }
    catch { setMessage('Der Browser erlaubt derzeit keine lokale Speicherung. «Meine Reise» ist nicht verfügbar.') }
  }, [])
  const persist = useCallback((next: MyTrip | null) => {
    try {
      if (next) localStorage.setItem(MY_TRIP_KEY, encodeMyTrip(next)); else localStorage.removeItem(MY_TRIP_KEY)
      setTrip(next); return true
    } catch { setMessage('«Meine Reise» konnte nicht gespeichert werden.'); return false }
  }, [])
  const add = useCallback((context: TripContext, change: { flight?: Favorite; hotel?: Favorite; plan?: Itinerary }, label: string) => {
    if (persist(updateMyTrip(trip, context, change))) setMessage(`${label} zu «Meine Reise» hinzugefügt. Es wurde nichts gebucht.`)
  }, [trip, persist])
  const remove = useCallback((part: 'flight' | 'hotel' | 'plan') => { if (trip && persist(removeFromMyTrip(trip, part))) setMessage('Aus «Meine Reise» entfernt.') }, [trip, persist])
  const replace = useCallback((next: MyTrip) => { if (persist(next)) setMessage('Die geteilte Reise ist jetzt deine Reise in diesem Browser.') }, [persist])
  const clear = useCallback(() => { if (persist(null)) setMessage('«Meine Reise» gelöscht.') }, [persist])
  return { trip, ready, message, add, remove, clear, replace }
}
