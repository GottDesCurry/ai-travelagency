import { BRAND } from '@/lib/brand'
import { pageMetadata } from '@/lib/page-metadata'
import { GermanOnlyNotice, LegalMarkdown } from '@/components/LegalText'

export const metadata = pageMetadata('/agb', `AGB – ${BRAND.name}`, `Allgemeine Geschäftsbedingungen von ${BRAND.name}: wir vergleichen Angebote, gebucht und bezahlt wird beim jeweiligen Anbieter.`)

export default function AGBPage() {
  return (
    <section id="terms" className="max-w-5xl mx-auto p-6">
      <GermanOnlyNotice/>
      <LegalMarkdown file="agb.md"/>
    </section>
  )
}
