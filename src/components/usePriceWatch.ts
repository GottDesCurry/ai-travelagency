'use client'
import { useCallback, useEffect, useState } from 'react'
import { useI18n } from './I18nProvider'
import { PRICE_WATCH_KEY, addWatch, decodeWatches, encodeWatches, recordPrice, type PriceWatch } from '@/lib/price-watch'

/** Device-local price watch list. Without storage the feature is switched off with a note. */
export function usePriceWatch() {
  const { t } = useI18n()
  const [items, setItems] = useState<PriceWatch[]>([])
  const [ready, setReady] = useState(false)
  const [message, setMessage] = useState('')
  useEffect(() => {
    try { setItems(decodeWatches(localStorage.getItem(PRICE_WATCH_KEY))); setReady(true) }
    catch { setMessage(t('watch.storageBlocked')) }
  }, [t])
  const persist = useCallback((next: PriceWatch[]) => {
    try {
      if (next.length) localStorage.setItem(PRICE_WATCH_KEY, encodeWatches(next)); else localStorage.removeItem(PRICE_WATCH_KEY)
      setItems(next); return true
    } catch { setMessage(t('watch.saveFailed')); return false }
  }, [t])
  const watch = useCallback((search: Parameters<typeof addWatch>[1], price: number) => {
    if (persist(addWatch(items, search, price, new Date().toISOString()))) setMessage(t('watch.added', { route: `${search.origin} → ${search.destination}` }))
  }, [items, persist, t])
  const record = useCallback((id: string, price: number, currency: string) => {
    if (!items.some(item => item.id === id && item.currency === currency)) return
    persist(recordPrice(items, id, price, currency, new Date().toISOString()))
  }, [items, persist])
  const remove = useCallback((id: string) => { if (persist(items.filter(item => item.id !== id))) setMessage(t('watch.removed')) }, [items, persist, t])
  return { items, ready, message, watch, record, remove }
}
