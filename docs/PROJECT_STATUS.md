# Projektstatus

Stand: 8. Dezember 2026. GitHub `main` ist massgeblich und wird nach jedem gemergten PR automatisch auf Vercel (Production) deployt.

## Kurzfassung

Die Beta ist live und sucht echte Flüge und Hotels über RapidAPI «Booking COM» von DataCrawler (`booking-com15.p.rapidapi.com`). Flug- und Hotelkarten haben Buchungslinks zu Booking.com. Am 8.12.2026 ist das Monatskontingent des Plans BASIC aufgebraucht (HTTP 429); bis zur Erneuerung liefert die Live-Suche keine Ergebnisse. Entscheid des Betreibers: vorerst kein Upgrade, zuerst alles ohne Live-Anfragen fertigstellen.

## Wichtige PRs

| PR | Inhalt |
|---|---|
| #14 | Wechsel auf booking-com15 (Flüge `flights/searchFlights`, Hotels `hotels/searchDestination` → `searchHotels`), live bestätigt 7.12.2026 |
| #15, #16 | Buchungslinks: Flüge `flights.booking.com/flights/…/<token>/`, Hotels `booking.com/searchresults.html`; Live-Check 15/15 Flüge mit Link |
| #16 | Neue Flugkarte mit Airline-Logo (vom Anbieter), Zeiten, Dauer, Stopps, Details |
| #17 | Bis 20 Hotels pro Suche, Sortierung, Hotelkarte mit Sternen, Bewertung, Foto |
| #18 | Zwischenspeicher: gleiche Suche 15 min ohne neue API-Anfrage, CDN-Header |
| #19 | Flüge: Reiter Beste/Günstigste/Schnellste, Filter Airline, Abflugzeit, Direktflug |
| #21 | Hotels: Filter Sterne, Gästebewertung, Höchstpreis |
| #20 (Entwurf) | Aktivitäten am Reiseziel und in «Meine Reise»; wartet auf Live-Prüfung von `attraction/searchAttractions` |

## Prüfungen

Lokal und in CI (`verify`): `npx tsc --noEmit`, `npm run lint`, `npm test` (Node-Tests), `npm run build`, `npm run smoke`, Playwright `npx playwright test --trace off` (Desktop + Mobil, alle APIs gemockt). Bekannt: Der Test «flight intro supports skip and Escape» schlägt beim ersten Kaltstart gelegentlich fehl, auch auf `main`.

Live: Workflow «Live check (manual)» (Repository-Secret `RAPIDAPI_KEY`, optional `OPENAI_API_KEY`), Inputs `openai` und (auf PR #20) `activities`. Verbraucht Kontingent.

## Offene Punkte beim Betreiber

1. **RapidAPI-Kontingent**: Erneuerungsdatum im RapidAPI-Dashboard; danach PR #20 live prüfen und mergen.
2. **Alter RapidAPI-Schlüssel** stand früher im Quellcode (öffentliche Git-Historie) und muss rotiert werden.
3. **OpenAI-Guthaben**: ohne Guthaben laufen KI-Suche, KI-Ranking und Tagesplan nicht; die normale Suche funktioniert weiter.
4. **Duffel / Nuitée**: nur Sandbox freigegeben; Sandbox-Schlüssel fehlen noch.
5. Vor echtem Verkauf: Schweizer Pauschalreiserecht prüfen.
6. **Partnerprogramme**: Konten bei Travelpayouts und Viator anlegen, Variablen in Vercel setzen (siehe [AFFILIATE_SETUP.md](AFFILIATE_SETUP.md)); danach Live-Prüfung der Felder.

## Funktionsstand

| Funktion | Stand |
|---|---|
| Suche Flug / Hotel / beides, KI-Reisewunsch, Stadterkennung | live |
| Flugkarten mit Logo, Buchungslink, Hin-/Rückflug, Details | live |
| Flug-Reiter und -Filter | live (im Browser, ohne API-Kosten) |
| Gepäck auf der Flugkarte und Gepäckfilter | umgesetzt; Booking- und Google-Felder noch nicht live geprüft |
| Hotelkarten mit Sternen, Bewertung, Foto, Buchungslink | live |
| Hotelfilter und Sortierung | live (im Browser) |
| Zwischenspeicher für gleiche Suchen | live |
| Preis-Check (Einordnung, Direktflug-Aufpreis) und Nachbarflughäfen | live (im Browser, ohne API-Kosten) |
| Preiskalender ±Tage, Stadtsuche `XXX.CITY` | umgesetzt, Live-Prüfung offen (Kontingent) |
| Einzelflüge vergleichen, Preis beobachten (lokal) | live (Einzelflüge: 2 Suchen auf Klick) |
| KI-Reiseberater (Ziele aus eigener Liste, Preise vom Anbieter) | umgesetzt, braucht OpenAI-Guthaben |
| Mehrquellen-Vergleich Booking + Duffel | umgesetzt, aktiv sobald Duffel-Testschlüssel gesetzt |
| Merkliste, gespeicherte Suchen, günstigste Kombination | live (lokal im Browser) |
| Reiseziele für dein Budget (`/reiseziele`) | live (Aviasales-Zwischenspeicher, gratis) |
| Wochenend-Trips (`/wochenende`, Fr/Sa hin, So/Mo zurück, nächste 8 Wochenenden) | umgesetzt, gleicher Aviasales-Zwischenspeicher, Live-Prüfung nach dem Merge |
| «Meine Reise» (Flug, Hotel, Tagesplan) | live (lokal im Browser) |
| Aktivitäten (Touren, Tickets) inkl. «Meine Reise» | fertig, Entwurf PR #20, Live-Prüfung offen |
| KI-Tagesplan | umgesetzt, braucht OpenAI-Guthaben |
| Duffel / Nuitée Sandbox | umgesetzt, Sandbox-Schlüssel fehlen |
| Ferienwohnungen, Mietwagen, Flughafentransfer | offen (Anbieter und Kosten klären; Airbnb hat keine offene API) |
