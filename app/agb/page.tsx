import { BRAND } from '@/lib/brand'
import { GermanOnlyNotice, LegalMarkdown } from '@/components/LegalText'

export const metadata = { title: `AGB – ${BRAND.name}` }

export default function AGBPage() {
  return (
    <section id="terms" className="max-w-5xl mx-auto p-6">
      <GermanOnlyNotice/>
      <LegalMarkdown file="agb.md"/>
    </section>
  )
}
