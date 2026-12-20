import { BRAND } from '@/lib/brand'
import { pageMetadata } from '@/lib/page-metadata'
import { faqJsonLd, jsonLd } from '@/lib/ai-visibility'
import HelpContent from '@/components/HelpContent'
export const metadata = pageMetadata('/hilfe', `Hilfe und häufige Fragen – ${BRAND.name}`, `So funktioniert ${BRAND.name}: woher die Flug- und Hotelangebote kommen, wo du buchst und bezahlst, was die KI macht und wer nach der Buchung hilft.`)
export default function HelpPage() {
 return <section className="max-w-3xl mx-auto p-6 space-y-6">
  <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqJsonLd()) }}/>
  <HelpContent/>
 </section>
}
