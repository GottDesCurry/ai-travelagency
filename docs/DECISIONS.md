# Entscheidungen

| Datum | Entscheidung | Grund |
|---|---|---|
| 2026-10 | Nur Booking über RapidAPI + OpenAI für die Beta; Amadeus entfernt | Vorgabe Betreiber; Amadeus-Import hatte den Vercel-Build gebrochen |
| 2026-10 | «Lösung B»: saubere Typen statt abgeschalteter Regeln | Vorgabe Betreiber |
| 2026-10 | KI wählt nur Angebots-IDs, Originaldaten bleiben serverseitig | Keine erfundenen Preise/Zeiten/Links |
| 2026-10 | Alle gültigen Flugangebote anzeigen, KI-Auswahl nur als «Empfohlen» | Beta-Baseline vom 13.10.2026 |
| 2026-11-27 | Basis für die Beta ist PR #7, nicht `main` | `main` baut nicht, PR #7 ist der konsolidierte Stand |
| 2026-11-27 | App Router und Pages Router bleiben nebeneinander | keine Konflikte, Migration ohne technischen Nutzen |
| 2026-11-27 | `no-explicit-any` wieder aktiv; für `*.cjs` (Node-Tests/Skripte) CommonJS-Konfiguration | `require()` ist dort die korrekte Modulsyntax, keine Regelabschaltung für TS-Code |
| 2026-11-27 | Lokale Stadterkennung ohne Teilstring-Raten; KI-Korrektur nur bei Unbekanntem | Weniger KI-Kosten, kein stilles Falsch-Mapping (früher passte z. B. jede Eingabe, die in einem Städtenamen vorkam) |
| 2026-11-27 | In-Memory-Rate-Limit statt externem Store | kostenlos, sofort wirksam; globales Limit (z. B. Vercel KV/Upstash) vor grossem öffentlichem Start nötig, kostet ggf. Geld → Zustimmung |
| 2026-11-27 | Keine Bereinigung der Git-Historie wegen des alten RapidAPI-Schlüssels | destruktiv; Rotation beim Anbieter ist die wirksame Massnahme |
| 2026-11-27 | Airline-Logo, Hotelsterne/Bewertungen/Tags erst nach Live-Schema | Felder dürfen nicht geraten oder erfunden werden |
| 2026-11-28 | Duffel (Flüge) und Nuitée/LiteAPI (Hotels) zusätzlich, vorerst nur Sandbox und nur Suche | Freigabe Betreiber; Ziel: echte Buchbarkeit auf einer Seite und Provision (Nuitée-Aufschlag). RapidAPI bleibt für die Live-Beta. Live-Schlüssel werden im Code ignoriert. |
| 2026-12-08 | Keine «Bestpreis-Garantie»; stattdessen Preis-Check, Preiskalender, Nachbarflughäfen, Stadtsuche und Mehrquellen-Vergleich | Mit einer Datenquelle ist «nirgends günstiger» nicht beweisbar; jede Zahl kommt aus echten Angeboten |
| 2026-12-08 | Preiskalender und Nachbarflughäfen nur auf Klick | Normale Suche verbraucht nicht mehr RapidAPI-Kontingent |
| 2026-12-08 | Stufe 1 Geld verdienen: Partnerprogramme (Travelpayouts, Viator) statt eigener Zahlung | Freigabe Betreiber; kein Haftungsrisiko als Reiseveranstalter, alles weiter auf einer Seite. Eigene Buchung (Nuitée-Marge, Duffel-Gebühr, Stripe) erst mit Firma und Rechtsprüfung |
| 2026-12-08 | Partnerlinks serverseitig über `/api/go`, nur zu freigegebenen Seiten | Kennungen bleiben auf dem Server, kein offener Redirect, Rückfall auf normalen Link |
| 2026-12-09 | Reise-Extras als Partnerlinks: Economybookings, Kiwitaxi, Airalo, Tiqets, Radical Storage, AirHelp (alle über Travelpayouts, vom Betreiber verbunden) | Freigabe Betreiber. Nur Links zur Startseite, keine Preise bei uns. Keine Reiseversicherung (EKTA nicht verbunden) |

## 2026-12-11 – Hotelkarte mit Leaflet und OpenStreetMap

- Leaflet (BSD-2) statt Google Maps oder Mapbox: keine Kosten, kein Konto, kein API-Schlüssel. Kacheln von `tile.openstreetmap.org` gemäss Tile Usage Policy (Quellenangabe sichtbar, normaler Browser-Referer, kein Vorladen). Bei viel Verkehr auf einen eigenen oder bezahlten Kachelanbieter wechseln – vorher den Betreiber fragen.
- Standorte nur aus Anbieterdaten, nie geschätzt oder per Geocoding ergänzt.

