import Link from 'next/link'
import { BRAND, COMPANY } from '@/lib/brand'
export const metadata = { title: `Kontakt – ${BRAND.name}` }
export default function KontaktPage() {
  return <section className="max-w-3xl mx-auto p-6 space-y-6">
    <h1 className="text-3xl font-bold">Kontakt</h1>
    <p>Fragen, Feedback oder Partneranfragen kannst du per E-Mail an uns richten.</p>
    <a href={`mailto:${COMPANY.email}`} className="inline-block rounded bg-blue-600 text-white px-4 py-2">E-Mail-Programm öffnen</a>
    <p className="text-sm">{COMPANY.email} · Die Nachricht wird in deinem E-Mail-Programm erstellt und erst durch dich versendet.</p>
    <p>{COMPANY.name}<br />{COMPANY.street}<br />{COMPANY.city}, {COMPANY.country}</p>
    <p>Für eine bereits gebuchte Reise wende dich bitte an den Anbieter, bei dem du gebucht hast. Seine Kontaktdaten stehen in deiner Buchungsbestätigung. {BRAND.name} erstellt keine Buchungen und nimmt keine Zahlungen entgegen.</p>
    <p>Bitte sende keine Ausweiskopien, Karteninformationen oder Passwörter. Für einen Fehlerbericht helfen Datum, gewählte Suchoptionen und die angezeigte Fehlermeldung.</p>
    <section id="beta-feedback" aria-labelledby="feedback-title" className="space-y-4">
      <h2 id="feedback-title" className="text-2xl">Feedback</h2>
      <p>Kopiere diese Vorlage in deine E-Mail. Ein Screenshot kann helfen; persönliche Daten bitte vorher entfernen.</p>
      <pre className="feedback-template">{'Gerät und Browser:\nDatum und Uhrzeit:\nWas wollte ich machen?\nWelche Schritte habe ich ausgeführt?\nWas habe ich erwartet?\nWas ist tatsächlich passiert?\nAngezeigte Fehlermeldung:\nWas würde die Planung einfacher machen?'}</pre>
    </section>
    <Link href="/hilfe" className="inline-cta-link text-blue-700 underline">Hilfe zur Suche</Link>
  </section>
}
