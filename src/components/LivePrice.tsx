'use client'
import { useState } from 'react'
import { useI18n } from './I18nProvider'
import { isLivePriceAnswer, type LivePriceAnswer } from '@/lib/live-price'

// Shows a bookable price only after a live check (Google Flights). Before that, and when the
// live allowance is used up, no number is shown: only the button or a plain search link.
export default function LivePrice({ origin, destination, date, returnDate, compact = false }: { origin: string; destination: string; date: string; returnDate?: string; compact?: boolean }) {
  const { t, format } = useI18n()
  const [state, setState] = useState<'idle' | 'loading' | 'error' | LivePriceAnswer>('idle')
  const check = async () => {
    setState('loading')
    try {
      const params = new URLSearchParams({ origin, destination, date, ...(returnDate ? { returnDate } : {}) })
      const response = await fetch(`/api/live-price?${params}`)
      const value: unknown = await response.json()
      setState(response.ok && isLivePriceAnswer(value) ? value : 'error')
    } catch { setState('error') }
  }
  if (state === 'idle' || state === 'loading') return <button type="button" className={compact ? 'text-button live-price-button' : 'secondary-button live-price-button'} onClick={check} disabled={state === 'loading'} aria-busy={state === 'loading'}>{state === 'loading' ? t('live.checking') : t('live.check')}</button>
  if (state === 'error' || state.status !== 'live') {
    const fallback = state === 'error' ? undefined : state.fallback
    return <span className="live-price">
      <span className="price-note">{state !== 'error' && state.status === 'none' ? t(returnDate ? 'live.noneTrip' : 'live.none') : t('live.unavailable')}</span>
      {fallback && <> <a href={fallback} target="_blank" rel="sponsored noopener noreferrer" className="text-link">{t('live.fallback')}</a></>}
    </span>
  }
  const amount = `${state.currency} ${Math.round(state.price).toLocaleString(format)}`
  const time = new Date(state.checkedAt).toLocaleTimeString(format, { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Zurich' })
  return <span className="live-price">
    {/* Spaces between the parts: in a line of text (weekend tips) the parts would run together. */}
    <strong className="live-price-amount">{t(state.roundTrip ? 'live.roundTrip' : 'live.oneWay', { amount })}</strong>{' '}
    <span className="price-note">{t('live.source', { airline: state.airline, stops: state.stops === 0 ? t('live.direct') : t('live.stops', { n: state.stops }), time })}</span>
    {state.link && <>{' '}<a href={state.link} target="_blank" rel="noopener noreferrer" className="text-link">{t('live.view')}</a></>}
  </span>
}
