'use client'
import Link from 'next/link'
import { useI18n } from '@/components/I18nProvider'
import { HELP_MESSAGES } from '@/lib/i18n-help'

export default function HelpContent() {
  const { locale } = useI18n()
  const m = HELP_MESSAGES[locale]
  return <>
    <h1 className="text-3xl font-bold">{m.title}</h1>
    <section aria-labelledby="beta-quickstart" className="space-y-3">
      <h2 id="beta-quickstart" className="text-xl">{m.quickTitle}</h2>
      <ol className="list-decimal pl-6 space-y-2">{m.quick.map(step => <li key={step}>{step}</li>)}</ol>
    </section>
    {m.faq.map(([question, answer]) => <details key={question} className="rounded border p-4"><summary className="cursor-pointer font-medium">{question}</summary><p className="mt-3">{answer}</p></details>)}
    <Link href="/kontakt" className="inline-cta-link text-blue-700 underline">{m.toContact}</Link>
  </>
}
