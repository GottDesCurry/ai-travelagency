import Link from 'next/link'
import { BRAND } from '@/lib/brand'
export const metadata = { title: `Hilfe – ${BRAND.name}` }
const answers = [
 ['Wie suche ich eine Reise?', 'Gib Abflugort und Reiseziel als Stadt oder Flughafencode ein, wähle die Reisedaten und 1–9 Erwachsene. Du kannst Flüge und Hotels zusammen oder getrennt suchen. Für Hotels braucht es ein Check-out-Datum nach dem Check-in.'],
 ['Woher kommen die Angebote?', 'Wir fragen mehrere Quellen gleichzeitig ab, zum Beispiel Booking.com, Google Flights und Google Hotels sowie zwischengespeicherte Preise von Aviasales. Aktivitäten kommen von Viator. Wir zeigen nur Angebote, die ein Anbieter tatsächlich geliefert hat.'],
 ['Brauche ich die KI?', 'Nein. Du kannst die Felder direkt ausfüllen. Der Reisewunsch, der KI-Reiseberater und der KI-Tagesplan sind Hilfen; prüfe die übernommenen Angaben.'],
 ['Kann ich hier buchen und bezahlen?', 'Nein. Wir zeigen und vergleichen Angebote und leiten dich zum Anbieter weiter. Buchung, Zahlung und Bestätigung erfolgen dort. Ein Klick auf ein Angebot ist noch keine Reservierung. In «Meine Reise» siehst du, welche Teile du noch buchen musst.'],
 ['Welche Kosten sind enthalten?', 'Die Beträge stammen vom Anbieter. Prüfe vor der Buchung dessen Gesamtpreis für alle Reisenden, Gepäck, Zimmerbelegung, Gebühren und Stornobedingungen. Wir garantieren keine vollständige Marktübersicht und keinen Bestpreis.'],
 ['Warum sehe ich keine Angebote oder einen Fehler?', 'Ein Anbieter kann vorübergehend nicht erreichbar sein, sein Tageslimit erreicht haben oder für die Strecke nichts liefern. Flug- und Hotelsuche laufen unabhängig voneinander. Versuche es später noch einmal oder ändere Datum oder Flughafen.'],
 ['Wo werden meine Merkliste und «Meine Reise» gespeichert?', 'Nur in diesem Browser. Es gibt kein Konto und keine Synchronisierung. Auf geteilten Geräten solltest du die Einträge löschen. Private Browsermodi oder gelöschte Browserdaten entfernen sie.'],
 ['Verdient ihr an meiner Buchung?', 'Bei manchen Anbietern ja: Buchst du über einen Partnerlink, erhalten wir eventuell eine Provision. Dein Preis ändert sich dadurch nicht, und die Reihenfolge der Ergebnisse hängt nicht davon ab.'],
 ['Was ist mit Ferienwohnungen, Kindern und Direktzahlung?', 'Diese Funktionen gibt es noch nicht. Die Suche ist derzeit für Erwachsene ausgelegt.'],
 ['Wer hilft nach einer Buchung?', 'Der Anbieter, bei dem du gebucht hast. Seine Kontaktdaten stehen in der Buchungsbestätigung. Feedback zu dieser Website kannst du über unsere Kontaktseite senden.']
]
export default function HelpPage() {
 return <section className="max-w-3xl mx-auto p-6 space-y-6">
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
  {answers.map(([question,answer]) => <details key={question} className="rounded border p-4"><summary className="cursor-pointer font-medium">{question}</summary><p className="mt-3">{answer}</p></details>)}
  <Link href="/kontakt" className="text-blue-700 underline">Kontakt und Fehler melden</Link>
 </section>
}
