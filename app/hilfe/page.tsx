import Link from 'next/link'
import { BRAND } from '@/lib/brand'
import { faqJsonLd, jsonLd } from '@/lib/ai-visibility'
import { HELP_FAQ } from '@/lib/help-faq'
export const metadata = {
 title: `Hilfe und häufige Fragen – ${BRAND.name}`,
 description: `So funktioniert ${BRAND.name}: woher die Flug- und Hotelangebote kommen, wo du buchst und bezahlst, was die KI macht und wer nach der Buchung hilft.`,
 alternates: { canonical: '/hilfe' },
}
export default function HelpPage() {
 return <section className="max-w-3xl mx-auto p-6 space-y-6">
  <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqJsonLd()) }}/>
  <h1 className="text-3xl font-bold">Hilfe</h1>
  <section aria-labelledby="beta-quickstart" className="space-y-3">
    <h2 id="beta-quickstart" className="text-xl">So findest du deine Reise</h2>
    <ol className="list-decimal pl-6 space-y-2">
      <li>Gib Ziel und zukünftige Reisedaten ein und starte die Suche.</li>
      <li>Sortiere Flüge nach Preis oder Dauer und nutze die Filter, zum Beispiel für Direktflüge.</li>
      <li>Lege Flug und Hotel in «Meine Reise». Dort siehst du den Gesamtpreis und was noch zu buchen ist.</li>
      <li>Öffne das Angebot beim Anbieter und prüfe Daten, Gesamtpreis und Bedingungen, bevor du buchst.</li>
      <li>Etwas unklar oder kaputt? Schreib uns über die Kontaktseite.</li>
    </ol>
  </section>
  {HELP_FAQ.map(([question,answer]) => <details key={question} className="rounded border p-4"><summary className="cursor-pointer font-medium">{question}</summary><p className="mt-3">{answer}</p></details>)}
  <Link href="/kontakt" className="inline-cta-link text-blue-700 underline">Kontakt und Fehler melden</Link>
 </section>
}
