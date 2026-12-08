# Changelog

## 2026-12-08 – Branch `claude/hotel-cards`

- Hotels: alle bis zu 20 Treffer der einen Anbieterabfrage werden genutzt (vorher 3), 6 sichtbar, «Weitere Hotels anzeigen», Sortierung nach Preis oder Bewertung. Keine zusätzlichen API-Anfragen.
- Neue Hotelkarte: grösseres Foto (Booking.com-CDN 500 px statt 60 px, bei Fehler Platzhalter), Sterne und Bewertung mit Anzahl direkt vom Anbieter, Gesamtpreis gross.

## 2026-12-08 – Branch `claude/flight-link-fix`

- Flug-Buchungslinks: echte Booking-COM-Tokens sind 778–846 Zeichen lang; die Grenze lag bei 512, deshalb hatte keine Flugkarte einen Link. Jetzt bis 4096 Zeichen, prozent-kodiert. Live-Check: 15/15 Flüge mit Link.
- Neue Flugkarte: Airline-Logo vom Anbieter (sonst Kürzel), grosse Ab- und Ankunftszeiten, Dauer und Stopps auf einer Linie, «+1» bei Ankunft am Folgetag, Flugdetails aufklappbar, Gesamtpreis gross.

## 2026-12-07 – Branch `claude/booking-links`

- Booking-COM-Treffer bekommen Links zum Anbieter: Flüge über den Angebots-Token auf flights.booking.com, Hotels über die Booking.com-Suche nach Hotelname, Stadt, Daten und Personen. Preis und Verfügbarkeit werden dort bestätigt.

## 2026-12-02 – Branch `claude/ai-day-plan`

- 2026-12-06: «Meine Reise»: Flug, Hotel und Tagesplan zu einer Reise zusammenstellen (lokal, validiert), Leiste mit Gesamtpreis auf der Startseite, Seite `/meine-reise` mit Buchungslink je Anbieter. Neue Reisedaten starten eine neue Reise.

- KI-Tagesplan aus dem früheren PR #1 zurückgeholt: Interessen wählen, Plan für bis zu 14 Tage (Vormittag/Nachmittag/Abend, Tipps). Nur auf Knopfdruck, Rate Limit, Ausgabe geprüft (richtige Tageszahl, keine Links, keine Preise). Datenschutztext ergänzt.

## 2026-11-28 – Branch `claude/duffel-nuitee-sandbox`

- Duffel-Flugsuche (Testmodus) und Nuitée/LiteAPI-Hotelsuche (Sandbox) als Adapter; aktiv nur mit `duffel_test_…` bzw. `sand_…`-Schlüssel, Live-Schlüssel werden ignoriert.
- Sandbox-Angebote sichtbar als «Testdaten · nicht buchbar», ohne Buchungslink; Hinweis «Testumgebung» über der Suche.
- Live-Check prüft zusätzlich Duffel und Nuitée (je 1 Abfrage); Workflow nimmt die Secrets `DUFFEL_ACCESS_TOKEN`, `LITEAPI_KEY`.

## 2026-11-28 – Branch `claude/beta-readiness`

- `/api/status` meldet nur, ob Such- und KI-Schlüssel gesetzt sind (keine Anbieteraufrufe, keine Werte).
- Hinweis über dem Suchformular, wenn die Flug-/Hotelsuche oder die KI in dieser Version nicht freigeschaltet ist.
- `npm run live-check`: manueller Live-Test nach Schlüsselwechsel (max. 3 RapidAPI-Abfragen, OpenAI nur mit `--openai`), erkennt Schema-Abweichungen.

## 2026-11-27 – Branch `claude/ux-improvements`

- Merkliste: Herz auf Flug- und Hotelkarten, Liste unter den Ergebnissen, nur im Browser (localStorage, validiert, max. 30). Gespeichert wird nur, was die Karte zeigt; Preise sind als Stand beim Merken markiert.
- «Günstigste Kombination Flug + Hotel»: Summe echter Anbieterpreise, nur bei gleicher Währung und vorhandenem Hotelpreis, ohne Umrechnung, mit Hinweis zur Preisbasis.
- Startseite: «Wohin zieht es dich?» mit dem Suchformular steht zuoberst (Seitentitel h1); der Bildbereich folgt weiter unten. Nach dem Intro erhält der Suchtitel den Fokus.
- Kalender: Hinreise ab heute (Zeitzone Zürich), Rückreise frühestens am Hinreisedatum.
- PRs #1–#7 geschlossen (durch #8 ersetzt).

## 2026-11-27 – Branch `claude/beta-stabilization`

- `any` vollständig entfernt, `no-explicit-any` wieder aktiv; `eslint .` sauber (auch Tests/Skripte).
- Sicherheitsupdates: Next.js 15.5.29 (kritische Lücken in ≤15.5.28), axios 1.21, transitive Pakete; `npm audit` 0.
- Rate Limiting/Kostenbremse für alle OpenAI- und RapidAPI-Routen.
- Lokale Stadt-/Flughafenerkennung (112 Flughäfen, Aliase), KI-Korrektur nur bei Unbekanntem, Server-Cache; klare Meldung bei unbekannten/mehrdeutigen Städten statt stillem Falsch-Mapping.
- Reisewunsch: sichtbarer Hinweis, wenn Angaben aus dem Formular übernommen werden; Prompt präzisiert (Gruppenangaben, fehlendes Jahr, ungültige Daten).
- Client prüft `/api/parse-trip`-Antworten zur Laufzeit.
- Neue Tests: Stadterkennung, Rate Limit, Browserfälle für Korrektur und unbekannte Stadt.
- Dokumentation: CLAUDE.md, docs/PROJECT_STATUS, ARCHITECTURE, API_INTEGRATIONS, DECISIONS, TESTING, DEPLOYMENT, ROADMAP, PROJECT_OVERVIEW.

## 2026-10-06 bis 2026-10-14 – PR #7

Build repariert, Amadeus/Kiwi entfernt, gemeinsame Angebotsverträge, KI-Ranking nur über IDs, Hin-/Rückflug, Fehlerbehandlung, Timeouts, neues Design, gespeicherte Suchen, CI. Details: `git log` und `docs/IMPLEMENTATION_STATUS.md`.
