'use client'
import { useCallback, useEffect, useState } from 'react'
import { PRICE_WATCH_KEY, addWatch, decodeWatches, encodeWatches, recordPrice, type PriceWatch } from '@/lib/price-watch'

/** Device-local price watch list. Without storage the feature is switched off with a note. */
export function usePriceWatch() {
  const [items, setItems] = useState<PriceWatch[]>([])
  const [ready, setReady] = useState(false)
  const [message, setMessage] = useState('')
  useEffect(() => {
    try { setItems(decodeWatches(localStorage.getItem(PRICE_WATCH_KEY))); setReady(true) }
    catch { setMessage('Der Browser erlaubt derzeit keine lokale Speicherung. Preise können nicht beobachtet werden.') }
  }, [])
  const persist = useCallback((next: PriceWatch[]) => {
    try {
      if (next.length) localStorage.setItem(PRICE_WATCH_KEY, encodeWatches(next)); else localStorage.removeItem(PRICE_WATCH_KEY)
      setItems(next); return true
    } catch { setMessage('Die Preisbeobachtung konnte nicht lokal gespeichert werden.'); return false }
  }, [])
  const watch = useCallback((search: Parameters<typeof addWatch>[1], price: number) => {
    if (persist(addWatch(items, search, price, new Date().toISOString()))) setMessage(`Preis für ${search.origin} → ${search.destination} wird beobachtet (nur in diesem Browser).`)
  }, [items, persist])
  const record = useCallback((id: string, price: number, currency: string) => {
    if (!items.some(item => item.id === id && item.currency === currency)) return
    persist(recordPrice(items, id, price, currency, new Date().toISOString()))
  }, [items, persist])
  const remove = useCallback((id: string) => { if (persist(items.filter(item => item.id !== id))) setMessage('Beobachtung entfernt.') }, [items, persist])
  return { items, ready, message, watch, record, remove }
}
