import { BRAND } from '@/lib/brand'
import { pageMetadata } from '@/lib/page-metadata'
import { GermanOnlyNotice, LegalMarkdown } from '@/components/LegalText'

export const metadata = pageMetadata('/datenschutz', `Datenschutz – ${BRAND.name}`, `Datenschutzerklärung von ${BRAND.name}: welche Daten bei der Reisesuche anfallen, an wen sie gehen und welche Rechte du nach DSG und DSGVO hast.`)

export default function DatenschutzPage() {
  return (
    <div className="max-w-5xl mx-auto p-6">
      <GermanOnlyNotice/>
      <LegalMarkdown file="datenschutz.md"/>
      <section id="settings" aria-labelledby="privacy-settings-title" tabIndex={-1} className="scroll-mt-6 mt-10 rounded-xl border border-gray-200 bg-gray-50 p-6">
        <h2 id="privacy-settings-title" className="text-2xl mb-4">Datenschutz-Einstellungen</h2>
        <p className="mb-3">{BRAND.name} setzt nur das Cookie «lang» für deine Sprachwahl. Analyse- und Werbe-Cookies verwenden wir nicht, deshalb gibt es hier nichts ein- oder auszuschalten.</p>
        <p className="mb-3">Die Besucherstatistik und Ladezeit-Messung von Vercel arbeitet ohne Cookies und ohne Speicher im Browser und erkennt dich nicht wieder (Ziffer 3). Wenn du auch das nicht möchtest, blockiert ein Werbe- oder Skriptblocker sie; die Seite funktioniert trotzdem.</p>
        <p className="mb-3">Technische Fehler meldet die Seite an die Fehlerüberwachung Sentry, ohne Cookies, ohne Speicher im Browser und ohne deine Eingaben oder Suchangaben (Ziffer 3).</p>
        <p className="mb-3">Merkliste, «Meine Reise», gespeicherte Suchen und Preiswachen liegen nur in diesem Browser. Du kannst sie auf der jeweiligen Seite einzeln löschen oder alles über die Browser-Einstellungen («Websitedaten löschen») entfernen.</p>
        <p>Partnerlinks und das Partnerskript von Travelpayouts können Cookies des Partnernetzwerks setzen (Ziffer 6). Ein Werbe- oder Skriptblocker verhindert das; die Suche funktioniert trotzdem.</p>
      </section>
    </div>
  )
}
