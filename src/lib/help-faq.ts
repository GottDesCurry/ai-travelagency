// Questions and answers of the help page (/hilfe). Also used for its FAQPage structured data and
// for /llms.txt, so search engines and AI assistants read exactly what visitors see.
export const HELP_FAQ: readonly (readonly [question: string, answer: string])[] = [
  ['Wie suche ich eine Reise?', 'Gib Abflugort und Reiseziel als Stadt oder Flughafencode ein, wähle die Reisedaten und 1–9 Erwachsene. Du kannst Flüge und Hotels zusammen oder getrennt suchen. Für Hotels braucht es ein Check-out-Datum nach dem Check-in.'],
  ['Woher kommen die Angebote?', 'Wir fragen mehrere Quellen gleichzeitig ab, zum Beispiel Booking.com, Google Flights und Google Hotels sowie zwischengespeicherte Preise von Aviasales. Aktivitäten kommen von Viator. Wir zeigen nur Angebote, die ein Anbieter tatsächlich geliefert hat.'],
  ['Brauche ich die KI?', 'Nein. Du kannst die Felder direkt ausfüllen. Der Reisewunsch, der KI-Reiseberater und der KI-Tagesplan sind Hilfen; prüfe die übernommenen Angaben.'],
  ['Kann ich hier buchen und bezahlen?', 'Nein. Wir zeigen und vergleichen Angebote und leiten dich zum Anbieter weiter. Buchung, Zahlung und Bestätigung erfolgen dort. Ein Klick auf ein Angebot ist noch keine Reservierung. In «Meine Reise» siehst du, welche Teile du noch buchen musst.'],
  ['Welche Kosten sind enthalten?', 'Die Beträge stammen vom Anbieter. Prüfe vor der Buchung dessen Gesamtpreis für alle Reisenden, Gepäck, Zimmerbelegung, Gebühren und Stornobedingungen. Wir garantieren keine vollständige Marktübersicht und keinen Bestpreis.'],
  ['Warum sehe ich keine Angebote oder einen Fehler?', 'Ein Anbieter kann vorübergehend nicht erreichbar sein, sein Tageslimit erreicht haben oder für die Strecke nichts liefern. Flug- und Hotelsuche laufen unabhängig voneinander. Versuche es später noch einmal oder ändere Datum oder Flughafen.'],
  ['Wo werden meine Merkliste und «Meine Reise» gespeichert?', 'Nur in diesem Browser. Es gibt kein Konto und keine Synchronisierung. Auf geteilten Geräten solltest du die Einträge löschen. Private Browsermodi oder gelöschte Browserdaten entfernen sie.'],
  ['Verdient ihr an meiner Buchung?', 'Bei manchen Anbietern ja: Buchst du über einen Partnerlink, erhalten wir eventuell eine Provision. Dein Preis ändert sich dadurch nicht, und die Reihenfolge der Ergebnisse hängt nicht davon ab.'],
  ['Was ist mit Ferienwohnungen, Kindern und Direktzahlung?', 'Diese Funktionen gibt es noch nicht. Die Suche ist derzeit für Erwachsene ausgelegt.'],
  ['Wer hilft nach einer Buchung?', 'Der Anbieter, bei dem du gebucht hast. Seine Kontaktdaten stehen in der Buchungsbestätigung. Feedback zu dieser Website kannst du über unsere Kontaktseite senden.'],
]
