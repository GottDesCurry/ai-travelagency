# API-Integrationen

Live-Beta: **Booking.com über RapidAPI** und **OpenAI**. Seit 28.11.2026 vom Betreiber freigegeben: **Duffel** (Flüge) und **Nuitée/LiteAPI** (Hotels), vorerst **nur in der Testumgebung** und nur Suche, keine Buchung.

## Umgebungsvariablen

| Variable | Verwendung | Wo |
|---|---|---|
| `RAPIDAPI_KEY` | alle Booking-Aufrufe | `.env.local` lokal, Vercel → Settings → Environment Variables |
| `OPENAI_API_KEY` | parse-trip, ai-correct-city, ai | ebenso |
| `DUFFEL_ACCESS_TOKEN` | Flugsuche über Duffel statt RapidAPI | nur Vercel **Preview**; nur `duffel_test_…` wird verwendet |
| `LITEAPI_KEY` | Hotelsuche über Nuitée statt RapidAPI | nur Vercel **Preview**; nur `sand_…` wird verwendet |
| `TRAVELPAYOUTS_MARKER` | Partner-ID (Zahl) für Aviasales- und Partnerlinks | Vercel Production + Preview |
| `TRAVELPAYOUTS_TOKEN` | Aviasales-Preise (Data API) und Partnerlink-API | ebenso |
| `TRAVELPAYOUTS_TRS` | Projekt-ID (Zahl) bei Travelpayouts, nötig für Partnerlinks (Booking.com) | ebenso |
| `TRAVELPAYOUTS_DRIVE` | `on` lädt das Travelpayouts-«Drive»-Skript (tpembars.com, URL aus der Projekt-ID `TRAVELPAYOUTS_TRS`) im `<head>` | ebenso |
| `VIATOR_API_KEY` | Aktivitäten von Viator (Affiliate-API, Basic access) | ebenso |
| `SENTRY_DSN` | Fehlerüberwachung Sentry (Projekt `visnujan-baskaran/ai-travelagency`, EU-Region). Öffentlicher Client-Schlüssel, kein Geheimnis. Ohne ihn ist Sentry aus. | Vercel Production + Preview |
| `SENTRY_AUTH_TOKEN` | optional: lädt beim Build Quellcode-Karten zu Sentry hoch (lesbare Fehlerstellen im Browser-Code). Geheim. | Vercel Production (nur Build) |
| `SERPAPI_KEY` | Google Flights über SerpApi (Gratisplan, 250 Suchen/Monat) als Live-Quelle der gemeinsamen Flugsuche | Vercel Production + Preview |

Nur serverseitig, nie mit `NEXT_PUBLIC_`. `.env.example` enthält nur leere Platzhalter. `.env*` ist in `.gitignore`.

## RapidAPI-Hosts im Code

| Host | Endpunkte | Route | Status |
|---|---|---|---|
| `booking-com15.p.rapidapi.com` («Booking COM» von DataCrawler) | `/api/v1/flights/searchFlights` (`fromId=ZRH.AIRPORT`, `currency_code=CHF`) | `/api/flights`, `/api/flights-aggregated`, `/api/search-flights`, `/api/flights-booking` | Seit 06.12.2026. Schema (`data.flightOffers[].segments[].legs[]`, `priceBreakdown.total.units/nanos`, `token`) aus öffentlichen Beispielprojekten übernommen, **nicht live bestätigt**. Liefert keinen Buchungslink; die App verlinkt das Angebot über seinen `token` auf `flights.booking.com` (`src/lib/booking-deeplinks.ts`, Format aus öffentlichen Projekten, nicht live geprüft). |
| `booking-com15.p.rapidapi.com` | `/api/v1/flights/getMinPrice` (Tiefstpreis pro Tag); Städte mit mehreren Flughäfen als `LON.CITY` | `/api/flight-prices` (nur auf Klick) | Seit 08.12.2026. Antwortschema (`data[].departureDate`, `price.units/nanos/currencyCode`) und `.CITY`-IDs **nicht live bestätigt**; prüfen mit Workflow «Live check (manual)», Option `prices`. |
| `booking-com15.p.rapidapi.com` | `/api/v1/hotels/searchDestination`, `/api/v1/hotels/searchHotels` | `/api/hotels`, `/api/hotels-location` (Legacy) | Felder (`data.hotels[].property`, `priceBreakdown.grossPrice`, `reviewScoreWord`, `photoUrls`) **nicht live bestätigt**. Kein Buchungslink in den Suchergebnissen; die App verlinkt auf die Booking.com-Suche nach Hotelname, Stadt, Daten und Personen. |
| `booking-com18.p.rapidapi.com`, `booking-com.p.rapidapi.com` | – | – | Bis 06.12.2026 verwendet (429/401/403), nicht mehr im Code |

Gleiche Markennamen auf RapidAPI bedeuten nicht dieselbe API. Vor der Live-Beta muss genau ein abonniertes Produkt pro Suchbereich gewählt und mit echten Antworten abgeglichen werden.

## Gemeinsame Flugsuche (eine Liste aus allen Quellen, seit 09.12.2026)

`searchFlights` (`src/lib/flight-search.ts`, Route `/api/flights-aggregated`) fragt alle eingerichteten Quellen parallel und führt sie mit `mergeFlightOffers` zu einer Liste zusammen: gleicher Flug → ein Eintrag, die anderen Preise stehen als «Gleicher Flug bei …» darunter. `/api/status` zeigt unter `flightSources`, welche Quellen aktiv sind.

| Quelle | Art | Bedingung | Status |
|---|---|---|---|
| Booking.com (RapidAPI) | live | `RAPIDAPI_KEY` | siehe oben |
| Google Flights (SerpApi) `GET https://serpapi.com/search.json?engine=google_flights` | live, vergleicht Airlines und Buchungsseiten bei Google | `SERPAPI_KEY`, alle Personenzahlen (`adults`) | Einfach: 1 Suche. Hin und zurück: 1 Suche + je 1 für die 2 günstigsten Hinflüge (`departure_token`), also 3 von 250 Gratissuchen; 15 min zwischengespeichert. Link: dieselbe Suche auf google.com/travel/flights. Felder live bestätigt am 09.12.2026 (ZRH→BER, ZRH→BCN einfach). `price` bei mehreren Personen = Gesamtpreis wie bei Google Flights; Abgleich 1 vs. 2 Personen live nach dem Merge. |
| Aviasales-Zwischenspeicher (Travelpayouts Data API) | Preise laut Doku der letzten 48 h, live bis 7 Tage alt (Fundtag `search_date` im Link, Prüfung 15.12.2026); älter als 7 Tage wird verworfen, Fundtag wird angezeigt, seit 15.12.2026 nur noch Auswahl von Tagen/Zielen, keine Preisanzeige; Zahl nur als Live-Preis (Google Flights, `/api/live-price`) | `TRAVELPAYOUTS_TOKEN`, nur 1 Person (Preis pro Person) | Ankunftszeit = Abflug + `duration_to` in der Zeitzone des Zielflughafens (`src/data/airport-timezones.json`, aus [mwgg/Airports](https://github.com/mwgg/Airports), MIT). Umsteigeorte unbekannt, nur Anzahl. Hin und zurück ab Stadtcodes (z. B. LON) wird weggelassen, weil der Rückflughafen nicht feststeht. Ein Live-Preis steht immer vor einem gespeicherten Preis desselben Flugs. Bei 2+ Personen bleibt die separate Aviasales-Karte (pro Person). |
| Duffel | Testdaten | `DUFFEL_ACCESS_TOKEN` (`duffel_test_…`) | siehe unten |

Fällt eine Live-Quelle aus (z. B. RapidAPI-Kontingent) und findet keine andere Quelle etwas, kommt deren Fehlermeldung statt «keine Flüge». Echtzeit-Suche über Aviasales (Travelpayouts Flights Search API, viele Portale) braucht laut Travelpayouts 50 000 Nutzer pro Monat; nicht eingebaut.

## Gemeinsame Hotelsuche (seit 09.12.2026)

`/api/hotels` fragt Booking.com (RapidAPI) und, mit `SERPAPI_KEY`, **Google Hotels** (`engine=google_hotels`, `q=Hotels <Stadt>`, CHF, 1 Suche aus dem Gratiskontingent, 15 min zwischengespeichert) parallel. `mergeHotelOffers`: gleicher Hotelname (ohne «Hotel», Akzente, Gross/klein) und gleiche Währung → ein Eintrag mit dem tieferen Gesamtpreis, der andere als «Gleiches Hotel bei …». Google-Felder: `total_rate.extracted_lowest` (ganzer Aufenthalt), `overall_rating` (von 5, als «Google 4.6/5» gezeigt, nicht in 10er-Skala umgerechnet), `reviews`, `extracted_hotel_class`, `images[0]`, `link` (Website des Hotels, nur https). **Nicht live bestätigt.** Ist die Nuitée-Sandbox aktiv, ersetzt sie wie bisher beide.

## Sandbox-Anbieter (Testumgebung)

| Anbieter | Endpunkt | Code | Status |
|---|---|---|---|
| Duffel | `POST https://api.duffel.com/air/offer_requests?return_offers=true`, Header `Duffel-Version: v2` | `src/lib/duffel.ts` | Schema aus dem offiziellen JS-SDK (`duffel-api-javascript`), **nicht live bestätigt** |
| Nuitée (LiteAPI) | `POST https://api.liteapi.travel/v3.0/hotels/rates`, Header `X-API-Key`; Ort über `cityName` + `countryCode` | `src/lib/liteapi.ts` | Schema laut Doku docs.nuitee.com, **nicht live bestätigt** (Preisfeld `offerRetailRate`, Hoteldaten in `hotels[]`) |

- Ist ein gültiger Test-/Sandbox-Schlüssel gesetzt, ersetzt der Anbieter die RapidAPI-Suche im jeweiligen Bereich. Live-Schlüssel (`duffel_live_…`, Produktionsschlüssel ohne `sand_`) werden ignoriert, damit nie versehentlich echte Buchungen oder Kosten entstehen.
- Angebote tragen `testData: true` und werden als «Testdaten · nicht buchbar» angezeigt, ohne Buchungslink.
- Duffel liefert keinen Buchungslink; Buchung bräuchte später `POST /air/orders` mit Passagierdaten und Zahlung (Live: ca. 3 USD pro Buchung). Nuitée-Buchung (`/rates/prebook`, `/rates/book`) ist noch nicht eingebaut.
- Nuitée-Sandbox: 5 Anfragen pro Sekunde pro Schlüssel.
- Prüfen nach dem Eintragen: `npm run live-check` bzw. Workflow «Live check (manual)» (je 1 Abfrage).

## Partnerprogramme (Provision, seit 08.12.2026)

Freigabe Betreiber «Stufe 1»: Geld über Provisionen, ohne eigene Zahlung. Einrichtung: [AFFILIATE_SETUP.md](AFFILIATE_SETUP.md).

| Anbieter | Endpunkt | Code | Status |
|---|---|---|---|
| Travelpayouts / Aviasales | `GET https://api.travelpayouts.com/aviasales/v3/prices_for_dates`, Header `X-Access-Token` | `src/lib/travelpayouts.ts`, Route `/api/flight-deals` | Preise aus dem Aviasales-Zwischenspeicher (letzte 48 h, pro Person), als solche angezeigt. Nur Angebote für genau die gesuchten Tage. Feldnamen laut Hilfe-Center, **nicht live bestätigt**. |
| Travelpayouts / Aviasales | `GET …/aviasales/v3/prices_for_dates` (7 genaue Tage) und `GET …/aviasales/v3/grouped_prices?group_by=month&min_trip_duration=N&max_trip_duration=N` | `src/lib/flex-dates.ts`, Route `/api/flex-dates` | Flexible Daten (±3 Tage) und günstigste Monate, pro Person. Nur Einträge mit genau passender Strecke und Reisedauer. `grouped_prices` **nicht live bestätigt**. |
| Travelpayouts / Aviasales | `GET …/aviasales/v3/grouped_prices?group_by=departure_at&departure_at=YYYY-MM` (+ `min/max_trip_duration=N`), 4 Monate; Rückfall `prices_for_dates?departure_at=YYYY-MM&limit=1000` | `src/lib/best-time.ts`, Route `/api/best-time` | Beste Reisezeit: günstigster gespeicherter Preis pro Abflugtag, daraus Wochentag gegenüber Monatsmedian und günstigste Tage. Nur genau passende Strecke und Reisedauer, keine Prognose. Live bestätigt 12.12.2026 (Tagespreise kommen; welcher der beiden Aufrufe geliefert hat, steht im Log `[best-time] … (grouped|list)`). |
| Travelpayouts / Aviasales | `GET …/aviasales/v3/prices_for_dates?origin=XXX&departure_at=YYYY-MM&return_at=YYYY-MM&one_way=false&limit=1000` (1 Aufruf pro Monat, bei «Flexibel» 3) | `src/lib/explore.ts`, Route `/api/explore`, Seite `/reiseziele` | «Reiseziele für dein Budget»: günstigster zwischengespeicherter Hin- und Rückflug pro Ziel unserer Flughafenliste, pro Person, nur Flug. Reisedauer genau, sonst ±1 Nacht (wird angezeigt). Ziele ohne Preis erscheinen nicht. |
| Travelpayouts / Aviasales | dieselbe Monatsliste wie `/reiseziele` (gleicher Zwischenspeicher `explore-origin`), dazu pro Monatswechsel eine Liste «Hinflug Monat M, Rückflug Monat M+1»; höchstens 5 Abrufe | `src/lib/weekends.ts`, `src/lib/origin-prices.ts`, Route `/api/weekends`, Seite `/wochenende` | «Wochenend-Trips»: günstigster zwischengespeicherter Hin- und Rückflug pro Ziel, Hinflug Freitag oder Samstag, Rückflug Sonntag oder Montag desselben Wochenendes, nächste 8 Wochenenden. Abflug- und Rückflugzeit nur, wenn Aviasales sie liefert. Wochenenden über einen Monatswechsel (z. B. Sa 30. → Mo 1.) kommen aus der zusätzlichen Liste mit Rückflug im Folgemonat (seit Dezember 2026). |
| Travelpayouts Partnerlinks | `POST https://api.travelpayouts.com/links/v1/create` (`trs`, `marker`, `links[]`) | `convertPartnerLink`, Route `/api/go` | Wandelt Booking.com-Links beim Klick in Partnerlinks um (24 h zwischengespeichert). Setzt voraus, dass das Booking.com-Programm in Travelpayouts angenommen ist. Header-Name **nicht live bestätigt**. Fehler → normaler Link. |
| Viator | `GET https://api.viator.com/partner/destinations`, `POST /partner/products/search`, Header `exp-api-key`, `Accept: application/json;version=2.0` | `src/lib/viator.ts`, Route `/api/tours` | Ziel über Flughafencode, sonst Stadtname. `productUrl` enthält die Partner-Kennung bereits. Feldnamen laut Viator-Doku, **nicht live bestätigt**. |

- `/api/go?u=…` leitet nur zu `booking.com`, `aviasales.com`, `viator.com` weiter (kein offener Redirect). Buchungsknöpfe nutzen die Weiterleitung nur, wenn `/api/status` `partners.links: true` meldet.
- Partnerlinks tragen `rel="sponsored"`, Werbehinweis im Fusszeilenbereich (`#werbehinweis`) und bei den Partnerkarten.
- Ohne Variablen: keine Aviasales-/Viator-Abschnitte, Buchungsknöpfe wie bisher.

## OpenAI

| Route | Modell | Zweck | Grenzen |
|---|---|---|---|
| `/api/parse-trip` | gpt-4 | Reiseangaben aus Text | 4000 Zeichen, 15 s, keine Retries, Ausgabe validiert |
| `/api/ai-correct-city` | gpt-6-luna | Rechtschreibkorrektur von Städten | 120 Zeichen, nur für lokal unbekannte Städte, Cache pro Instanz |
| `/api/ai` | gpt-6-luna | 3 beste Flüge aus max. 15 Angeboten | nur IDs, Fallback ohne KI |
| `/api/itinerary` | gpt-6-luna | KI-Tagesplan (bis 14 Tage) | nur auf Knopfdruck, 30 s, max. 4000 Tokens, keine Preise/Links, Ausgabe validiert (Tageszahl, Längen, keine URLs) |
| `/api/advisor` | gpt-6-luna | KI-Reiseberater: 3–5 Ziele aus `src/data/iata-codes.json` | nur auf Knopfdruck, 30 s, max. 1200 Tokens; Antworten mit Preisen, Links oder unbekannten Codes werden verworfen |
| `/api/trip-ideas` | gpt-6-luna | KI-Reiseplaner Schritt 1: liest Budget, Monat, Nächte, Personen, Abflugort, Interessen aus einem Satz und wählt 3–4 Ziele aus der Flughafenliste; Daten und Flugpreis pro Ziel aus dem Aviasales-Zwischenspeicher (gratis, kein SerpApi) | nur auf Knopfdruck, 30 s, max. 1200 Tokens; Antworten mit Preisen, Links oder unbekannten Codes werden verworfen; ohne Travelpayouts-Token Datenvorschlag ohne Preis |
| `/api/trip-compose` | gpt-6-luna | KI-Reiseplaner Schritt 2: wählt aus echten Suchergebnissen je 1 Flug, 1 Hotel und 0–2 Aktivitäten und begründet die Wahl | nur IDs aus der gesendeten Liste (max. 8 Flüge, 10 Hotels, 6 Aktivitäten), 25 s, max. 500 Tokens; Begründung ohne Beträge/Links; Wahl über Budget wird verworfen, wenn ein Paket im Budget existiert; Fallback ohne KI nach festen Regeln |

Kosten pro Suche (Richtwert): 1 parse-trip (nur mit Prompt), 0–2 Korrekturen (nur bei unbekannten Städten), 1 Ranking. Kein echter Kostenwert gemessen, da kein Guthaben.

## Nicht verwendet (bewusst)

Amadeus (eingestellt), Skyscanner, Kiwi und weitere Anbieter. Keine Platzhalter im Code.
