# Projektstatus

Stand: 20. Dezember 2026. GitHub `main` ist massgeblich und wird nach jedem gemergten PR automatisch auf Vercel (Production, `ai-travelagency.vercel.app`) deployt. Öffentlicher Start geplant am 11. Januar 2027, Ablauf in [LAUNCH_PLAN.md](LAUNCH_PLAN.md).

## Kurzfassung

Die Beta ist live, in 8 Sprachen (DE, EN, FR, IT, ES, NL, SQ, TA). Ein Satz genügt: Die KI liest Abflug, Ziel, Daten und Personen, die Seite sucht echte Flüge und Hotels aus mehreren Quellen und stellt Flug, Hotel, Aktivitäten und Tagesplan zusammen. Gebucht wird beim Anbieter; die Seite verdient über Partnerlinks.

## Datenquellen

| Quelle | Wofür | Stand |
|---|---|---|
| Google Flights / Google Hotels über SerpApi | Flüge und Hotels mit Live-Preisen | live, Gratisplan 250 Suchen/Monat, rationiert (`serpapi-budget.ts`) |
| RapidAPI «Booking COM» (booking-com15) | Flüge und Hotels | live, Basic-Kontingent bis zur Erneuerung aufgebraucht |
| Aviasales (Travelpayouts) | Zwischengespeicherte Flugpreise: Wochenenden, Reiseziele nach Budget, flexible Daten, Routenseiten | live, gratis; Preise mit Flughafenwechsel auf eigene Faust (z. B. Gatwick → Stansted) werden aus dem Link erkannt und weggelassen, Umsteigeflughafen wird angezeigt (`aviasales-itinerary.ts`) |
| Viator | Touren und Aktivitäten | live (Partnerlinks) |
| Travelpayouts-Partner | Mietwagen, Transfer, eSIM, Eintritte, City Pass, Gepäck, Flugverspätung | live (Partnerlinks) |
| OpenAI (gpt-6-luna) | Reisewunsch lesen, Auswahl, Reiseplaner, Tagesplan, Berater | live |
| Duffel / LiteAPI | nur Sandbox | ohne Schlüssel inaktiv |

## Funktionen

| Funktion | Stand |
|---|---|
| Suche aus einem Satz, Stadterkennung, «dieses/nächstes Wochenende», «im Mai» und «Ende Februar» nach festen Regeln | live |
| Flugkarten, Reiter Beste/Günstigste/Schnellste, Filter (Stopps, Gepäck, Zeit, Airline), Preis-Check, Nachbarflughäfen, Einzelflüge | live |
| Hotelkarten, Filter, Kartenansicht | live |
| Flexible Daten (±3 Tage, günstigste Monate), beste Reisezeit | live (Aviasales-Zwischenspeicher, oft lückenhaft) |
| KI-Reiseplaner: ganze Reise aus einem Satz, mit Ausweichlösung ohne KI; Abflugort («ab Genf»), Monatsteil und Budget für mehrere Reisende nach festen Regeln | live |
| Wochenend-Trips (`/wochenende`, ohne Inlandziele und unter 24 h), Reiseziele nach Budget (`/reiseziele`) | live |
| «Meine Reise», Merkliste, gespeicherte Suchen, Kalenderdatei, Teilen-Link | live (nur im Browser gespeichert) |
| SEO: 144 Routenseiten in 4 Sprachen, 50 Reiseziel-Seiten, Sitemap, `llms.txt`, Vorschaubild und App-Icons aus `brand.ts`; jede Seite mit eigener Beschreibung, kanonischer Adresse und Teilen-Vorschau (`page-metadata.ts`) | live, Search Console bestätigt; Prüfung aller 792 Sitemap-Seiten am 20.12.: keine kaputten Links, keine verwaisten Seiten |
| Fehlerüberwachung Sentry (EU), Vercel Web Analytics, tägliche Live-Prüfung | live |
| Rechtstexte: Impressum, Datenschutz, AGB, Hilfe, Kontakt | live; Kontakt-Adresse existiert erst nach dem Domainkauf |

## Prüfungen

Lokal und in CI (`verify`): `npm audit`, `npm test`, `npx tsc --noEmit`, `npx eslint .`, `npm run build`, `npm run smoke`, Playwright Desktop + Mobil (alle APIs gemockt), inklusive 320-px-Handys ohne seitliches Scrollen und Hauptmenü auf 375 px. axe (WCAG A/AA) ohne Fehler auf Start-, Routen-, Reiseziel- und Rechtsseiten (20.12.). Mock-Tests belegen keine Live-Fähigkeit; Live-Prüfungen stehen in den PR-Beschreibungen.

## Offen beim Betreiber

1. 2. Januar 2027: Name, Domain, E-Mail-Postfach (siehe [LAUNCH_PLAN.md](LAUNCH_PLAN.md)).
2. Starttag: Vercel Pro und SerpApi Starter (Kosten).
3. Sentry: `SENTRY_AUTH_TOKEN` für lesbare Browser-Fehler, GitHub-Verknüpfung (optional).
4. Ab 1000 Besuchern pro Monat während 3 Monaten: Booking.com- und Agoda-Programm bei Travelpayouts erneut beantragen.
5. Vor eigenem Verkauf (Stufe 2/3): Firma, Pauschalreiserecht, Zahlungsanbieter.
