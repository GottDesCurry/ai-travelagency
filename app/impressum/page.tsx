import { BRAND, COMPANY } from '@/lib/brand'
import { pageMetadata } from '@/lib/page-metadata'
import { GermanOnlyNotice } from '@/components/LegalText'

export const metadata = pageMetadata('/impressum', `Impressum – ${BRAND.name}`, `Impressum von ${BRAND.name}: Betreiber, Adresse und Kontakt. Angaben gemäss Schweizer Recht.`)

export default function ImpressumPage() {
  return (
    <section className="max-w-3xl mx-auto px-6 py-16 space-y-6 legal-text">
      <GermanOnlyNotice/>
      <h1 className="text-3xl font-bold">Impressum</h1>
      <div>
        <p className="font-semibold">{COMPANY.name}</p>
        <p>{COMPANY.street}</p>
        <p>{COMPANY.city}, {COMPANY.country}</p>
      </div>
      <dl className="grid grid-cols-1 sm:grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 sm:gap-y-2">
        <dt className="font-semibold">Rechtsform</dt><dd>{COMPANY.legalForm}</dd>
        <dt className="font-semibold">UID</dt><dd>{COMPANY.uid}</dd>
        <dt className="font-semibold">Vertretungsberechtigt</dt><dd>{COMPANY.representatives.join(', ')}</dd>
        <dt className="font-semibold">E-Mail</dt><dd><a href={`mailto:${COMPANY.email}`} className="underline">{COMPANY.email}</a></dd>
      </dl>
      <h2 className="text-xl font-semibold">Über diese Website</h2>
      <p>{BRAND.name} ist eine Such- und Vergleichsseite für Reisen. Wir sind kein Reiseveranstalter und verkaufen keine Reisen. Gebucht und bezahlt wird immer direkt beim jeweiligen Anbieter; für die Buchung gelten dessen Bedingungen.</p>
      <p>Einige Links sind Partnerlinks: Buchst du darüber, erhalten wir eventuell eine Provision. Dein Preis ändert sich dadurch nicht.</p>
      <h2 className="text-xl font-semibold">Haftung</h2>
      <p>Preise, Verfügbarkeiten und Angebotsangaben stammen von Drittanbietern und können sich jederzeit ändern. Wir prüfen Inhalte sorgfältig, übernehmen aber keine Gewähr für Richtigkeit, Vollständigkeit und Aktualität. Für Inhalte verlinkter Websites sind ausschliesslich deren Betreiber verantwortlich.</p>
    </section>
  )
}
