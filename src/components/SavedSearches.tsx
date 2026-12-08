'use client'
import { useEffect, useState } from 'react'
import { useI18n } from './I18nProvider'
import { SAVED_SEARCH_KEY, decodeSavedSearches, encodeSavedSearches, isSavedSearch, type SavedSearch } from '@/lib/saved-searches'

type Fields = Omit<SavedSearch, 'id'>
export default function SavedSearches({ current, onRestore, disabled }: { current: Fields; onRestore: (value: SavedSearch) => void; disabled: boolean }) {
 const { t } = useI18n()
 const [items,setItems] = useState<SavedSearch[]>([])
 const [ready,setReady] = useState(false)
 const [message,setMessage] = useState('')
 useEffect(() => {
  try {setItems(decodeSavedSearches(localStorage.getItem(SAVED_SEARCH_KEY)));setReady(true)}
  catch {setMessage(t('saved.storageBlocked'))}
 }, [t])
 const persist = (next: SavedSearch[]) => {
  try {if(next.length)localStorage.setItem(SAVED_SEARCH_KEY,encodeSavedSearches(next));else localStorage.removeItem(SAVED_SEARCH_KEY);setItems(next);return true}
  catch {setMessage(t('saved.saveFailed'));return false}
 }
 const save = () => {
  const value = {...current,id:crypto.randomUUID()}
  if(!isSavedSearch(value)){setMessage(t('saved.invalid'));return}
  if(persist([value,...items].slice(0,10)))setMessage(t('saved.saved'))
 }
 return <section aria-labelledby="saved-searches-title" className="saved-searches space-y-3">
  <h2 id="saved-searches-title" className="font-semibold">{t('saved.title')}</h2>
  <p className="text-xs text-gray-600">{t('saved.note')}</p>
  <button type="button" disabled={!ready || disabled} onClick={save} className="secondary-button">{t('saved.save')}</button>
  {message && <p role="status" className="text-sm">{message}</p>}
  <ul className="space-y-2">
   {items.map(item => <li key={item.id} className="flex flex-wrap items-center gap-2 text-sm">
    <span>{item.origin} → {item.destination} · {item.date}{item.returnDate ? ` ${t('saved.until', { date: item.returnDate })}` : ''} · {t('saved.adults', { n: item.people })}</span>
    <button type="button" disabled={disabled} onClick={() => {onRestore(item);setMessage(t('saved.restored'))}} className="underline text-blue-700">{t('saved.restore')}</button>
    <button type="button" onClick={() => {if(persist(items.filter(v=>v.id!==item.id)))setMessage(t('saved.deleted'))}} aria-label={t('saved.deleteLabel', { origin: item.origin, destination: item.destination })} className="underline">{t('saved.delete')}</button>
   </li>)}
  </ul>
  {items.length > 0 && <button type="button" onClick={() => {if(persist([]))setMessage(t('saved.allDeleted'))}} className="text-sm underline">{t('saved.deleteAll')}</button>}
 </section>
}
