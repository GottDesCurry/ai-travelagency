'use client'
import Link from 'next/link'
import { useI18n } from '@/components/I18nProvider'
import { exploreText } from '@/lib/i18n-explore'
import { homeText } from '@/lib/i18n-home'
import { weekendText } from '@/lib/i18n-weekend'

const SHORTCUTS = [
  { key: 'weekend', icon: '✈', style: 'dest-city' },
  { key: 'explore', icon: '◎', style: 'dest-coast' },
  { key: 'planner', icon: '✦', style: 'dest-nature' },
] as const

/** Ways in for visitors without a fixed trip: weekend trips, destinations by budget, the AI planner. */
export function DiscoverShortcuts() {
  const { locale } = useI18n()
  const card = (key: typeof SHORTCUTS[number]['key']) => key === 'weekend'
    ? { href: '/wochenende', title: weekendText(locale, 'footer'), text: weekendText(locale, 'teaser') }
    : key === 'explore'
      ? { href: '/reiseziele', title: exploreText(locale, 'footer'), text: exploreText(locale, 'teaser') }
      : { href: '#ki-reiseplaner', title: homeText(locale, 'plannerCard'), text: homeText(locale, 'plannerCardText') }
  return <section id="entdecken" className="section-wrap discover" aria-labelledby="discover-title">
    <div className="section-heading"><div><p className="eyebrow">{homeText(locale, 'discoverEyebrow')}</p><h2 id="discover-title">{homeText(locale, 'discoverTitle')}</h2></div><p>{homeText(locale, 'discoverText')}</p></div>
    <ul className="shortcut-grid">{SHORTCUTS.map(item => {
      const { href, title, text } = card(item.key)
      return <li key={item.key}><Link href={href} className={`shortcut-card ${item.style}`}>
        <span className="destination-icon" aria-hidden="true">{item.icon}</span>
        <strong>{title}</strong><span>{text}</span><span className="shortcut-go" aria-hidden="true">→</span>
      </Link></li>
    })}</ul>
  </section>
}

const IDEAS = [
  { code: 'LIS', icon: '☀', style: 'dest-coast' },
  { code: 'BCN', icon: '◈', style: 'dest-city' },
  { code: 'KEF', icon: '△', style: 'dest-nature' },
] as const

export function DestinationIdeas({ onChoose, disabled }: { onChoose: (code: string) => void; disabled: boolean }) {
  const { t } = useI18n()
  return <section className="section-wrap" aria-labelledby="destinations-title">
    <div className="section-heading"><div><p className="eyebrow">{t('ideas.eyebrow')}</p><h2 id="destinations-title">{t('ideas.title')}</h2></div><p>{t('ideas.text')}</p></div>
    <div className="destinations">{IDEAS.map((idea, index) => {
      const name = t(`ideas.${idea.code}.name`)
      return <button key={idea.code} type="button" className={`destination ${idea.style}`} disabled={disabled} onClick={() => onChoose(idea.code)} aria-label={t('ideas.choose', { city: name })}>
        <span className="destination-icon" aria-hidden="true">{idea.icon}</span><small>0{index + 1} / {t(`ideas.${idea.code}.theme`)}</small><h3>{name}</h3><p>{t(`ideas.${idea.code}.copy`)}</p>
      </button>
    })}</div>
  </section>
}
