'use client'
import Link from 'next/link'
import { useI18n } from '@/components/I18nProvider'
import { HELP_MESSAGES, type FaqEntry } from '@/lib/i18n-help'

// Indexes into the FAQ list: where offers come from, booking here, costs, commission.
const TOP_QUESTIONS: readonly number[] = [1, 3, 4, 7]

const faqItem = ([question, answer]: FaqEntry) => <details key={question} className="faq-item"><summary>{question}</summary><p>{answer}</p></details>

export default function HelpContent() {
  const { locale } = useI18n()
  const m = HELP_MESSAGES[locale]
  // The four questions visitors ask most stay open to see; the rest sits behind one toggle.
  const top = TOP_QUESTIONS.map(index => m.faq[index]).filter(entry => entry !== undefined)
  const rest = m.faq.filter((_, index) => !TOP_QUESTIONS.includes(index))
  return <>
    <h1 className="text-3xl font-bold">{m.title}</h1>
    <section aria-labelledby="beta-quickstart" className="space-y-3">
      <h2 id="beta-quickstart" className="text-xl">{m.quickTitle}</h2>
      <ol className="list-decimal pl-6 space-y-2">{m.quick.map(step => <li key={step}>{step}</li>)}</ol>
    </section>
    <div className="faq-list">{top.map(faqItem)}</div>
    {rest.length > 0 && <details className="faq-more"><summary>{m.moreQuestions.replace('{n}', String(rest.length))}</summary><div className="faq-list">{rest.map(faqItem)}</div></details>}
    <Link href="/kontakt" className="inline-cta-link text-blue-700 underline">{m.toContact}</Link>
  </>
}
