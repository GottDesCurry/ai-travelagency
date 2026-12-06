# Roadmap

Ausführlicher Plan: [MASTERPLAN.md](MASTERPLAN.md). Reihenfolge laut Betreiber:

1. **Beta (jetzt):** stabile Suche mit Booking/RapidAPI + OpenAI, Live-Abnahme, Vercel-Production. Kriterien in [PROJECT_STATUS.md](PROJECT_STATUS.md).
2. **Mehrere Anbieter:** Skyscanner, Kiwi, Amadeus, weitere Flug-/Hotel-/Ferienwohnungsanbieter, je nach API-Zugang, Lizenz und Kosten. Gemeinsame Normalisierung (`FlightOffer`/`HotelOffer` sind dafür ausgelegt) und Duplikaterkennung.
3. **Intelligente Reiseoptimierung:** Budgets, flexible Daten, alternative Flughäfen, Gepäck, Pakete Flug+Hotel, Gruppen, Empfehlungen, Reisepläne, Preisalarme, gespeicherte Reisen, Favoriten.
4. **Kommerzialisierung:** Affiliate/Vermittlung, Partnerschaften, Premium. Vorher API-Nutzungsbedingungen, Datenschutz, Recht, Vercel-Tarif prüfen.
5. **Branding/Markteinführung:** Name und Domain offen; bis dahin Vercel-URL. Keine Domain ohne Zustimmung.

Vor öffentlichem Start zusätzlich: globales Rate Limit (geteilter Speicher), getrennte Budgets, Monitoring.

## Vision (Betreiber, 06.12.2026)

Eine Online-Reiseagentur, bei der man alles auf einer Seite bucht: Flug, Hotel, Ferienwohnung, Aktivitäten, Flughafentransfer/Taxi. Ziel: besser als Skyscanner und Google Flights. Schritte dorthin:

1. Suche live (RapidAPI) + KI-Funktionen mit Guthaben; «Meine Reise» als gemeinsamer Warenkorb (Stand: gebaut, lokal).
2. Echte Buchung: Duffel (Flüge) und Nuitée (Hotels) von der Sandbox in den Live-Betrieb, mit Zahlung (z. B. Stripe), Kundenkonto und Buchungsbestätigung. Vorher Recht: Pauschalreisegesetz CH, AGB, Datenschutz.
3. Aktivitäten und Transfers über Partner-APIs (Kandidaten prüfen: Viator, GetYourGuide, Mozio u. ä.). Ferienwohnungen über Expedia/Vrbo-Partnerprogramm (Airbnb hat keine offene API).
4. Vorteil gegenüber Metasuchen: Planung + Buchung + Tagesplan in einem Ablauf, Preisalarme, flexible Daten, Kombipreise.
