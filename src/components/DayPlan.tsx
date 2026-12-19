'use client'
import { useRef, useState } from 'react'
import { requestJson } from '@/lib/search-client'
import { useI18n } from './I18nProvider'
import { resolveCity } from '@/lib/city-lookup'
import { localCityName } from '@/lib/city-names'
import { localizeError } from '@/lib/error-i18n'
import { INTERESTS, MAX_PLAN_DAYS, isItinerary, planDays, type Interest, type Itinerary } from '@/lib/itinerary'

export default function DayPlan({ destination, date, returnDate, people, onSave, saved = false }: { destination: string; date: string; returnDate: string; people: number; onSave?: (plan: Itinerary) => void; saved?: boolean }) {
  const { t, locale } = useI18n()
  const [interests, setInterests] = useState<Interest[]>([])
  const [plan, setPlan] = useState<Itinerary | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const active = useRef<AbortController | null>(null)
  const found = resolveCity(destination)
  const shownDestination = found.kind === 'found' ? localCityName(found.code, destination, locale) : destination
  const ready = Boolean(destination.trim() && date && returnDate && returnDate > date)
  const toggle = (item: Interest) => setInterests(list => list.includes(item) ? list.filter(value => value !== item) : [...list, item])

  const create = async () => {
    active.current?.abort()
    const controller = new AbortController(); active.current = controller
    setLoading(true); setError(''); setPlan(null)
    try {
      const data = await requestJson('/api/itinerary', { method: 'POST', signal: controller.signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ destination, date, returnDate, people, interests, language: locale }) }, 40000)
      if (!isItinerary(data, planDays(date, returnDate))) throw new Error(t('plan.incomplete'))
      setPlan(data)
    } catch (err) {
      if (!controller.signal.aborted) setError(err instanceof Error ? err.message : t('plan.failed'))
    } finally {
      if (active.current === controller) { active.current = null; setLoading(false) }
    }
  }

  return <section className="section-wrap" aria-labelledby="day-plan-title">
    <div className="section-heading"><div><p className="eyebrow">{t('plan.eyebrow')}</p><h2 id="day-plan-title">{ready ? t('plan.titleFor', { destination: shownDestination }) : t('plan.title')}</h2></div><p>{t('plan.intro')}</p></div>
    <div className="planner-card day-plan">
      {!ready && <p className="subtle-note">{t('plan.needTrip', { days: MAX_PLAN_DAYS })}</p>}
      <fieldset className="interest-chips" disabled={loading}>
        <legend className="field-label">{t('plan.interests')}</legend>
        {INTERESTS.map(item => <button key={item} type="button" className={`interest-chip${interests.includes(item) ? ' is-on' : ''}`} aria-pressed={interests.includes(item)} onClick={() => toggle(item)}>{t(`interest.${item}`)}</button>)}
      </fieldset>
      <div className="day-plan-actions">
        <button type="button" className="primary-button" disabled={!ready || loading} aria-busy={loading} onClick={() => void create()}>{loading ? t('plan.creating') : plan ? t('plan.recreate') : t('plan.create')}</button>
        {loading && <button type="button" className="secondary-button" onClick={() => { active.current?.abort(); active.current = null; setLoading(false) }}>{t('plan.cancel')}</button>}
      </div>
      {error && <p role="alert" className="notice">{localizeError(error, locale, t)}</p>}
      {plan && <div className="itinerary" aria-live="polite">
        <p>{plan.summary}</p>
        <p className="subtle-note">{t('plan.aiNote')}</p>
        {onSave && <button type="button" className="secondary-button" disabled={saved} onClick={() => onSave(plan)}>{saved ? t('plan.saved') : t('plan.save')}</button>}
        <ol className="day-list">{plan.days.map(day => <li key={day.day} className="day-card">
          <p className="day-number">{t('plan.day', { n: String(day.day).padStart(2, '0') })}</p><h3>{day.title}</h3>
          <dl className="day-slots"><div><dt>{t('plan.morning')}</dt><dd>{day.morning}</dd></div><div><dt>{t('plan.afternoon')}</dt><dd>{day.afternoon}</dd></div><div><dt>{t('plan.evening')}</dt><dd>{day.evening}</dd></div></dl>
        </li>)}</ol>
        {plan.tips.length > 0 && <aside className="day-card"><h3>{t('plan.tips')}</h3><ul>{plan.tips.map((tip, index) => <li key={index}>{tip}</li>)}</ul></aside>}
      </div>}
    </div>
  </section>
}
