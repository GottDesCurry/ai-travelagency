'use client'
import { useCallback, useEffect, useState } from 'react'
import { useI18n } from './I18nProvider'
import { FAVORITES_KEY, decodeFavorites, encodeFavorites, toggleFavorite, type Favorite } from '@/lib/favorites'

/** Device-local shortlist. Storage is optional: without it the hearts are disabled and a note is shown. */
export function useFavorites() {
  const { t } = useI18n()
  const [items, setItems] = useState<Favorite[]>([])
  const [ready, setReady] = useState(false)
  const [message, setMessage] = useState('')
  useEffect(() => {
    try { setItems(decodeFavorites(localStorage.getItem(FAVORITES_KEY))); setReady(true) }
    catch { setMessage(t('fav.storageBlocked')) }
  }, [t])
  const persist = useCallback((next: Favorite[]) => {
    try {
      if (next.length) localStorage.setItem(FAVORITES_KEY, encodeFavorites(next)); else localStorage.removeItem(FAVORITES_KEY)
      setItems(next); return true
    } catch { setMessage(t('fav.saveFailed')); return false }
  }, [t])
  const toggle = useCallback((item: Favorite) => {
    const saved = items.some(existing => existing.key === item.key)
    if (persist(toggleFavorite(items, item))) setMessage(saved ? t('fav.removed', { title: item.title }) : t('fav.added', { title: item.title }))
  }, [items, persist, t])
  const remove = useCallback((key: string) => { if (persist(items.filter(item => item.key !== key))) setMessage(t('fav.entryRemoved')) }, [items, persist, t])
  const clear = useCallback(() => { if (persist([])) setMessage(t('fav.cleared')) }, [persist, t])
  const has = useCallback((key: string) => items.some(item => item.key === key), [items])
  return { items, ready, message, toggle, remove, clear, has }
}
