'use client'
import Image from 'next/image'
import Link from 'next/link'
import { useI18n } from '@/components/I18nProvider'
import { exploreText } from '@/lib/i18n-explore'
import { weekendText } from '@/lib/i18n-weekend'

export default function TravelLanding() {
  const { t } = useI18n()
  return <section className="hero" aria-labelledby="landing-title">
    <div className="hero-copy-block">
      <p className="eyebrow">{t('landing.eyebrow')}</p>
      <h2 id="landing-title" className="hero-title">{t('landing.title1')}<br/><em>{t('landing.title2')}</em></h2>
      <p className="hero-copy">{t('landing.copy')}</p>
      <a href="#entdecken" className="hero-cta">{t('landing.cta')} <span aria-hidden="true">↗</span></a>
      <div className="hero-meta"><span>{t('landing.meta1')}</span><span>{t('landing.meta2')}</span><span>{t('landing.meta3')}</span></div>
    </div>
    <div className="sky-card" aria-hidden="true">
      <div className="hero-cloudscape"><Image src="/visuals/cloudscape-blue.webp" alt="" fill priority sizes="(max-width: 800px) 100vw, 55vw"/></div>
      <div className="hero-orbit orbit-a"/><div className="hero-orbit orbit-b"/>
      <div className="hero-plane"><Image src="/visuals/aircraft-blue.webp" alt="" width={1774} height={887} priority sizes="(max-width: 800px) 95vw, 50vw"/></div>
      <div className="sky-ticket"><small>{t('landing.ticketKicker')}</small><strong>ZRH <span>──────── ✈</span> {t('landing.ticketTo')}</strong><span className="ticket-note">{t('landing.ticketNote')}</span></div>
      <div className="sky-caption"><span>{t('landing.caption')}</span><span>FLIGHT / 001</span></div>
    </div>
  </section>
}

const IDEAS = [
  { code: 'LIS', icon: '☀', style: 'dest-coast' },
  { code: 'BCN', icon: '◈', style: 'dest-city' },
  { code: 'KEF', icon: '△', style: 'dest-nature' },
] as const

export function DestinationIdeas({ onChoose, disabled }: { onChoose: (code: string) => void; disabled: boolean }) {
  const { t, locale } = useI18n()
  return <section id="entdecken" className="section-wrap" aria-labelledby="destinations-title">
    <div className="section-heading"><div><p className="eyebrow">{t('ideas.eyebrow')}</p><h2 id="destinations-title">{t('ideas.title')}</h2></div><p>{t('ideas.text')}</p></div>
    <div className="destinations">{IDEAS.map((idea, index) => {
      const name = t(`ideas.${idea.code}.name`)
      return <button key={idea.code} type="button" className={`destination ${idea.style}`} disabled={disabled} onClick={() => onChoose(idea.code)} aria-label={t('ideas.choose', { city: name })}>
        <span className="destination-icon" aria-hidden="true">{idea.icon}</span><small>0{index + 1} / {t(`ideas.${idea.code}.theme`)}</small><h3>{name}</h3><p>{t(`ideas.${idea.code}.copy`)}</p>
      </button>
    })}</div>
    <p className="explore-teaser"><Link href="/reiseziele" className="text-link">{exploreText(locale, 'teaser')} <span aria-hidden="true">→</span></Link></p>
    <p className="explore-teaser"><Link href="/wochenende" className="text-link">{weekendText(locale, 'teaser')} <span aria-hidden="true">→</span></Link></p>
  </section>
}
