'use client'
import Link from 'next/link'
import { useI18n } from '@/components/I18nProvider'
import { BRAND, COMPANY } from '@/lib/brand'
import { HELP_MESSAGES } from '@/lib/i18n-help'

export default function ContactContent() {
  const { locale } = useI18n()
  const m = HELP_MESSAGES[locale]
  return <>
    <h1 className="text-3xl font-bold">{m.contactTitle}</h1>
    <p>{m.contactIntro}</p>
    <a href={`mailto:${COMPANY.email}`} className="inline-block rounded bg-blue-600 text-white px-4 py-2">{m.contactButton}</a>
    <p className="text-sm">{COMPANY.email} · {m.contactNote}</p>
    <p>{COMPANY.name}<br />{COMPANY.street}<br />{COMPANY.city}, {COMPANY.country}</p>
    <p>{m.contactBooked.replace('{brand}', BRAND.name)}</p>
    <p>{m.contactPrivacy}</p>
    <section id="beta-feedback" aria-labelledby="feedback-title" className="space-y-4">
      <h2 id="feedback-title" className="text-2xl">{m.feedbackTitle}</h2>
      <p>{m.feedbackIntro}</p>
      <pre className="feedback-template">{m.feedbackTemplate}</pre>
    </section>
    <Link href="/hilfe" className="inline-cta-link text-blue-700 underline">{m.toHelp}</Link>
  </>
}
