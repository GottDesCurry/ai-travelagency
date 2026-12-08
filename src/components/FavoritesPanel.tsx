'use client'
import BookingLink from './BookingLink'
import { useI18n } from './I18nProvider'
import type { Favorite } from '@/lib/favorites'

function savedDate(value: string, format: string): string {
  return new Date(value).toLocaleString(format, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export default function FavoritesPanel({ items, message, onRemove, onClear }: { items: Favorite[]; message: string; onRemove: (key: string) => void; onClear: () => void }) {
  const { t, format } = useI18n()
  if (!items.length && !message) return null
  return <section className="section-wrap" aria-labelledby="favorites-title">
    <div className="section-heading"><h2 id="favorites-title">{t('fav.title', { n: items.length })}</h2><p>{t('fav.note')}</p></div>
    {message && <p role="status" className="subtle-note">{message}</p>}
    {items.length > 0 && <ul className="favorites-list">
      {items.map(item => <li key={item.key} className="favorite-item">
        <div>
          <span className="favorite-kind">{item.kind === 'flight' ? t('part.flight') : t('part.hotel')}</span>
          <strong>{item.title}</strong>
          {item.detail && <p>{item.detail}</p>}
          <p>{item.price === null ? t('trip.noPrice') : t('trip.byProvider', { amount: `${item.price.toLocaleString(format, { minimumFractionDigits: 2 })} ${item.currency}` })} · {t('fav.savedAt', { date: savedDate(item.savedAt, format) })}</p>
        </div>
        <div className="favorite-actions">
          <BookingLink url={item.link} label={item.kind === 'flight' ? t('fav.toFlight') : t('fav.toHotel')}/>
          <button type="button" className="secondary-button" onClick={() => onRemove(item.key)} aria-label={t('fav.removeLabel', { label: item.title })}>{t('fav.remove')}</button>
        </div>
      </li>)}
    </ul>}
    {items.length > 1 && <button type="button" className="text-sm underline" onClick={onClear}>{t('fav.clear')}</button>}
  </section>
}
