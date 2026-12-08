'use client'
import { useCallback, useEffect, useState } from 'react'
import { MY_TRIP_KEY, decodeMyTrip, encodeMyTrip, removeFromMyTrip, updateMyTrip, type MyTrip, type TripContext } from '@/lib/my-trip'
import type { Favorite } from '@/lib/favorites'
import type { Itinerary } from '@/lib/itinerary'
import { useI18n } from './I18nProvider'

export function useMyTrip() {
  const { t } = useI18n()
  const [trip, setTrip] = useState<MyTrip | null>(null)
  const [ready, setReady] = useState(false)
  const [message, setMessage] = useState('')
  useEffect(() => {
    try { setTrip(decodeMyTrip(localStorage.getItem(MY_TRIP_KEY))); setReady(true) }
    catch { setMessage(t('trip.storageBlocked')) }
  }, [t])
  const persist = useCallback((next: MyTrip | null) => {
    try {
      if (next) localStorage.setItem(MY_TRIP_KEY, encodeMyTrip(next)); else localStorage.removeItem(MY_TRIP_KEY)
      setTrip(next); return true
    } catch { setMessage(t('trip.saveFailed')); return false }
  }, [t])
  const add = useCallback((context: TripContext, change: { flight?: Favorite; hotel?: Favorite; plan?: Itinerary }, part: 'flight' | 'hotel' | 'plan') => {
    if (persist(updateMyTrip(trip, context, change))) setMessage(t('trip.added', { part: t(`part.${part}`) }))
  }, [trip, persist, t])
  const remove = useCallback((part: 'flight' | 'hotel' | 'plan') => { if (trip && persist(removeFromMyTrip(trip, part))) setMessage(t('trip.removed')) }, [trip, persist, t])
  const replace = useCallback((next: MyTrip) => { if (persist(next)) setMessage(t('trip.replaced')) }, [persist, t])
  const clear = useCallback(() => { if (persist(null)) setMessage(t('trip.cleared')) }, [persist, t])
  return { trip, ready, message, add, remove, clear, replace }
}
