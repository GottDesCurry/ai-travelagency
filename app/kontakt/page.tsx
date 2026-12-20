import { BRAND } from '@/lib/brand'
import ContactContent from '@/components/ContactContent'
export const metadata = { title: `Kontakt – ${BRAND.name}`, description: `So erreichst du ${BRAND.name}: Kontakt zum Betreiber und wer bei Fragen zu einer Buchung beim Anbieter hilft.` }
export default function KontaktPage() {
  return <section className="max-w-3xl mx-auto p-6 space-y-6">
    <ContactContent/>
  </section>
}
