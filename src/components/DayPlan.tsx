'use client'
import { useRef, useState } from 'react'
import { requestJson } from '@/lib/search-client'
import { INTERESTS, MAX_PLAN_DAYS, isItinerary, planDays, type Interest, type Itinerary } from '@/lib/itinerary'

export default function DayPlan({ destination, date, returnDate, people, onSave, saved = false }: { destination: string; date: string; returnDate: string; people: number; onSave?: (plan: Itinerary) => void; saved?: boolean }) {
  const [interests, setInterests] = useState<Interest[]>([])
  const [plan, setPlan] = useState<Itinerary | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const active = useRef<AbortController | null>(null)
  const ready = Boolean(destination.trim() && date && returnDate && returnDate > date)
  const toggle = (item: Interest) => setInterests(list => list.includes(item) ? list.filter(value => value !== item) : [...list, item])

  const create = async () => {
    active.current?.abort()
    const controller = new AbortController(); active.current = controller
    setLoading(true); setError(''); setPlan(null)
    try {
      const data = await requestJson('/api/itinerary', { method: 'POST', signal: controller.signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ destination, date, returnDate, people, interests }) }, 40000)
      if (!isItinerary(data, planDays(date, returnDate))) throw new Error('Der Tagesplan war unvollständig. Bitte erneut versuchen.')
      setPlan(data)
    } catch (err) {
      if (!controller.signal.aborted) setError(err instanceof Error ? err.message : 'Der Tagesplan konnte nicht erstellt werden.')
    } finally {
      if (active.current === controller) { active.current = null; setLoading(false) }
    }
  }

  return <section className="section-wrap" aria-labelledby="day-plan-title">
    <div className="section-heading"><div><p className="eyebrow">VOR ORT</p><h2 id="day-plan-title">KI-Tagesplan{ready ? ` für ${destination}` : ''}</h2></div><p>Ideen für jeden Tag deiner Reise, passend zu deinen Interessen.</p></div>
    <div className="planner-card day-plan">
      {!ready && <p className="subtle-note">Gib oben Reiseziel, Hin- und Rückreisedatum ein, dann kann die KI deinen Tagesplan vorschlagen (bis {MAX_PLAN_DAYS} Tage).</p>}
      <fieldset className="interest-chips" disabled={loading}>
        <legend className="field-label">Interessen (optional)</legend>
        {INTERESTS.map(item => <button key={item} type="button" className={`interest-chip${interests.includes(item) ? ' is-on' : ''}`} aria-pressed={interests.includes(item)} onClick={() => toggle(item)}>{item}</button>)}
      </fieldset>
      <div className="day-plan-actions">
        <button type="button" className="primary-button" disabled={!ready || loading} aria-busy={loading} onClick={() => void create()}>{loading ? 'Tagesplan wird erstellt …' : plan ? 'Neu erstellen' : 'Tagesplan erstellen'}</button>
        {loading && <button type="button" className="secondary-button" onClick={() => { active.current?.abort(); active.current = null; setLoading(false) }}>Abbrechen</button>}
      </div>
      {error && <p role="alert" className="notice">{error}</p>}
      {plan && <div className="itinerary" aria-live="polite">
        <p>{plan.summary}</p>
        <p className="subtle-note">KI-Vorschlag: Öffnungszeiten, Wege und Verfügbarkeit bitte vor Ort prüfen. Nichts davon ist gebucht.</p>
        {onSave && <button type="button" className="secondary-button" disabled={saved} onClick={() => onSave(plan)}>{saved ? '✓ In «Meine Reise»' : 'Tagesplan in «Meine Reise» übernehmen'}</button>}
        <ol className="day-list">{plan.days.map(day => <li key={day.day} className="day-card">
          <p className="day-number">TAG {String(day.day).padStart(2, '0')}</p><h3>{day.title}</h3>
          <dl className="day-slots"><div><dt>Vormittag</dt><dd>{day.morning}</dd></div><div><dt>Nachmittag</dt><dd>{day.afternoon}</dd></div><div><dt>Abend</dt><dd>{day.evening}</dd></div></dl>
        </li>)}</ol>
        {plan.tips.length > 0 && <aside className="day-card"><h3>Gut zu wissen</h3><ul>{plan.tips.map((tip, index) => <li key={index}>{tip}</li>)}</ul></aside>}
      </div>}
    </div>
  </section>
}
