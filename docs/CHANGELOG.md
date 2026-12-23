# Changelog

## 2026-12-16 – Für Google und KI-Assistenten lesbar

- Neu `/llms.txt` mit Fakten, Hauptseiten und allen Reiseziel-Seiten; `robots.txt` nennt die KI-Crawler (GPTBot, ClaudeBot, PerplexityBot u. a.) mit denselben Regeln wie alle.
- schema.org `Organization`/`WebSite` auf jeder Seite, `FAQPage` auf `/hilfe` (Fragen jetzt in `src/lib/help-faq.ts`); Hilfe mit Beschreibung und höherer Priorität in der Sitemap.
- Startseite: aussagekräftiger Titel und Beschreibung.
- Tests `tests/ai-visibility.test.cjs`, Smoke-Test prüft `/llms.txt`, KI-Crawler und die Strukturdaten.

## 2026-12-16 – Fehlerüberwachung mit Sentry

- `@sentry/nextjs` 11.27.0: Fehler aus Browser, API-Routen, Server-Komponenten und Middleware gehen an das Sentry-Projekt `visnujan-baskaran/ai-travelagency` (EU-Region Frankfurt, Gratisplan). Dazu Tracing (Browser 10 %, Server 20 %) und die vorhandenen Server-Logzeilen (`console.info/warn/error`) als Sentry-Logs.
- Datenschutz (`src/lib/sentry-privacy.ts`): keine Nutzerdaten, IP, Cookies, Formular- oder KI-Eingaben, keine Query-Strings oder #reise=-Links (auch nicht in Breadcrumbs und Spans, wichtig wegen API-Schlüsseln in Anbieter-URLs), kein Session Replay, kein Feedback-Widget. Browser-Ereignisse laufen über einen Tunnel auf unserer eigenen Domain, die CSP bleibt unverändert.
- Ohne `SENTRY_DSN` ist Sentry aus (lokal, Tests). Quellcode-Karten nur mit `SENTRY_AUTH_TOKEN` im Build.
- `app/global-error.tsx`: letzte Fehlerseite meldet den Fehler an Sentry.
- Datenschutzerklärung: Sentry als Empfänger und Abschnitt «Fehlerüberwachung».

## 2026-12-16 – Kurze Stadttexte auf den Reiseziel-Seiten

- Neu `src/lib/seo-city-facts.ts`: für alle 50 Reiseziele ein kurzer, sachlicher Text in 4 Sprachen (Sehenswürdigkeiten, Lage, Sprache bei Bedarf, Einreisehinweis ESTA für die USA) plus Währung. Keine Preise, Öffnungszeiten, Reisezeiten oder Bewertungen. Abschnitt «{Ziel} kurz erklärt» direkt unter dem Seitenkopf, damit Google die Seiten nicht als dünnen Inhalt wertet.
- Test: jedes Ziel und jede Sprache hat einen Text, Länge 120–520 Zeichen, keine Beträge oder Preiswörter.

## 2026-12-16 – Wochenend-Ideen auf den Reiseziel-Seiten hin und zurück

- «Wochenende in …» (Reiseziel-Seiten, 4 Sprachen): Freitag oder Samstag hin, Sonntag zurück (`weekendReturn` in `src/lib/seo-routes.ts`); «Live-Preis prüfen» fragt den Hin- und Rückflug ab statt nur die einfache Strecke. Die Umstiegszahl aus dem Zwischenspeicher (nur Hinflug) wird dort nicht mehr gezeigt.
- Live-Preis ohne Treffer bei Hin und zurück: eigener Text «für diese Daten … kein Hin- und Rückflug» (6 Sprachen).

## 2026-12-16 – Hin- und Rückflug auf den Routenseiten

- `/api/live-price` mit `returnDate` live geprüft (16.12.2026, Produktion): ZRH→BCN 15.–18.01.2027 = CHF 142 pro Person hin und zurück, SWISS direkt, Link auf Google Flights mit beiden Daten. 1 SerpApi-Suche.
- Neu `src/components/RoundTripCheck.tsx` auf allen Routenseiten (4 Sprachen): Hin- und Rückflugdatum wählen (Start: günstigster gespeicherter Tag, sonst in 3 Wochen; 4 Nächte), dann «Live-Preis prüfen». Ein neues Datum setzt das Ergebnis zurück. Abfrage erst auf Knopfdruck, kein Kontingent beim Seitenaufruf.

## 2026-12-15 – Nur buchbare Preise zeigen (Live-Preis prüfen)

- Entscheid Betreiber: Eine Zahl erscheint nur, wenn man zu diesem Preis buchen kann. Gespeicherte Aviasales-Preise wählen nur noch Tage und Ziele aus.
- Neu `/api/live-price` (`src/lib/live-price.ts`, `src/components/LivePrice.tsx`): 1 SerpApi-Abfrage Google Flights pro Strecke und Tag (auch hin und zurück), 3 Std. im Vercel-Datencache für alle Besucher, Budget-Schutz `serpApiAllowed`. Ohne Kontingent: Hinweis plus Aviasales-Suchlink ohne Zahl.
- Hauptsuche: Aviasales-Cache nicht mehr in der Ergebnisliste (nur Booking, Google Flights, Duffel-Test). Aviasales-Karte für mehrere Personen entfernt.
- Routen-/Zielseiten (Titel ohne «ab CHF»), Reiseziele, Wochenende, Reiseplaner: «Live-Preis prüfen» statt Zahl. Flexible Daten und Beste Reisezeit vergleichen nur noch in % zum günstigsten Tag.
- SerpApi Gratisplan (Entscheid 15.12.): 250 Abfragen/Monat für Suche, Hotels und Live-Preise zusammen.

## 2026-12-15 – Preisprüfung: Alter der Aviasales-Preise ehrlich zeigen

- Live-Stichprobe (Routenseite Zürich–Barcelona, /reiseziele ab ZRH): Preis, Währung (CHF), Datum, Strecke und 1 Person stimmen mit dem Aviasales-Link überein (`expected_price`, `expected_price_currency`, Suchpfad). Aber: Die Preise waren laut `search_date` im Link bis 7 Tage alt, die Seite schrieb «letzte 48 Stunden».
- Neu: `cachedAviasalesLink` (src/lib/affiliate.ts) liest den Fundtag, verwirft Preise älter als 7 Tage (alle Aviasales-Quellen: Suche, Routen-/Zielseiten, Reiseziele, Wochenende, flexible Daten, Reiseplaner). Fundtag sichtbar auf Flugkarten, Routentabellen («Gefunden am»), Zielseiten, Reiseziele- und Wochenend-Karten. Texte «48 Stunden» in allen 6 Sprachen auf «7 Tage» berichtigt.

## 2026-12-15 – Reiseziel-Seiten für Google

- Neue Seiten «Reisen nach Barcelona» für alle 50 Ziele der Routenseiten in Deutsch, Französisch, Italienisch und Englisch (`/reisen/…`, `/fr/voyages/…`, `/it/viaggi/…`, `/en/travel/…`) plus Übersicht nach Land. Flugpreise ab Zürich/Genf/Basel, günstigster Monat, Wochenend-Ideen, Viator-Aktivitäten, Hotel-Suche. Nur Daten aus dem Aviasales-Zwischenspeicher und von Viator (gleicher Cache wie die Routenseiten), nie RapidAPI/SerpApi, ohne Daten keine Preise.
- hreflang, Canonical, Sitemap, Brotkrumen; Sprachumschalter springt aufs gleiche Ziel. Links von Routenseiten, Footer und Startseite. Routen-URLs unverändert.

## 2026-12-12 – Beste Reisezeit pro Strecke

- Nach jeder Flugsuche neuer Bereich «Wann fliegst du am günstigsten?» (`src/components/BestTime.tsx`). Auf Knopfdruck lädt `/api/best-time` die günstigsten gespeicherten Aviasales-Preise pro Abflugtag für diesen und die nächsten drei Monate (4 Aufrufe `grouped_prices?group_by=departure_at`, gleiche Reisedauer wie die Suche; ohne Treffer Rückfall auf die Monatsliste `prices_for_dates`). Gratis, kein SerpApi-/RapidAPI-Kontingent, 1 Stunde zwischengespeichert.
- Anzeige: Abflug-Wochentag im Vergleich zum Monatsmittel (Balken, Anzahl Tage), günstigste fünf Tage (Klick sucht die aktuellen Flüge). Ein «günstigster Wochentag» wird nur genannt, wenn mindestens 14 Tage Preise haben, der Wochentag mindestens 3 Tage hat und er im Schnitt mindestens 5 % unter dem Monatsmittel liegt; sonst steht «kein klarer Unterschied» oder «zu wenige Preise». Abdeckung (x von y Tagen) und Hinweis «keine Prognose» stehen immer dabei.
- Wochentag-Vergleich: Jeder Tag wird mit dem Median seines Monats verglichen (nur Monate mit mindestens 3 Preisen), Balken zeigen ± % zum Monatsmittel. Grund: Live-Daten ZRH–BCN zeigten teure Feiertagspreise im Dezember, die rohe Mittelwerte pro Wochentag verzerrten (Mittwoch CHF 119 statt ca. CHF 60).
- Texte in allen 6 Sprachen. LIVE BESTÄTIGT 12.12.2026: `/api/best-time` liefert echte Tagespreise (ZRH–BCN einfach 46 Tage, ZRH–LON einfach 26 Tage, ZRH–BCN hin/zurück 4 Nächte nur 5 Tage).

## 2026-12-11 – Hotels auf der Karte

- Hotelergebnisse mit Umschalter «Liste / Karte». Die Karte (Leaflet 1.9.4 + OpenStreetMap-Kacheln, kostenlos, ohne Konto, mit Quellenangabe) zeigt jedes Hotel als Preis-Pin; ein Pin öffnet die normale Hotelkarte mit Merken, «Meine Reise» und Buchungslink.
- Koordinaten nur aus den Anbieterantworten: Booking.com `property.latitude/longitude`, Google Hotels `gps_coordinates` (kein zusätzlicher SerpApi-Aufruf), LiteAPI-Sandbox `latitude/longitude`. Ungültige Werte und 0,0 werden verworfen; Hotels ohne Standort bleiben in der Liste und werden gezählt. Beim Zusammenführen derselben Hotels bleibt ein vorhandener Standort erhalten.
- Leaflet und die Kartenbilder laden erst beim Öffnen der Karte. Datenschutzerklärung Ziffer 5 ergänzt (OpenStreetMap Foundation).
- Offen: Live-Abgleich, ob Booking.com `latitude/longitude` in `searchHotels` liefert (Feldnamen laut Anbieterbeispielen, noch nicht live bestätigt).

## 2026-12-11 – Zielseiten in vier Sprachen, 80 Strecken

- Routenseiten auch auf Französisch (`/fr/vols/…`), Italienisch (`/it/voli/…`) und Englisch (`/en/flights/…`) mit `hreflang`; Seitensprache folgt der URL (`middleware.ts`), Sprachumschalter springt auf dieselbe Strecke.
- 80 statt 32 Strecken (u. a. Nizza, Split, Dubrovnik, Valencia, Neapel, Malta, Gran Canaria, Marrakesch, Tokio, Malediven).
- Startseite: Abschnitt «Beliebte Flugrouten» mit Links auf die Routenseiten.

## 2026-12-11 – Besucherstatistik mit Vercel Analytics

- Vercel Web Analytics und Speed Insights im Root-Layout (`SiteAnalytics`), cookielos, nur Pfad ohne Suchangaben oder geteilte Reise (`analyticsUrl`).
- Datenschutzerklärung (Ziffern 2, 3, 5, 6) und Datenschutz-Einstellungen ergänzt; Stand 11. Dezember 2026.
- Muss einmal im Vercel-Dashboard eingeschaltet werden (siehe `docs/DEPLOYMENT.md`).

## 2026-12-10 – Flüge: Gepäck auf der Karte und als Filter

- Jede Flugkarte zeigt ohne Klick Handgepäck und Aufgabegepäck (inkl. / nicht inkl., Stück und kg, wenn angegeben) neben den Stopps. Liefert die Quelle nichts, steht «Gepäck unbekannt», nie eine Annahme.
- Neue Filter: «Handgepäck inklusive», «Aufgabegepäck inklusive», «Ohne Aufgabegepäck»; kombinierbar mit «Nur Direktflüge». Angebote ohne Gepäckangaben fallen bei aktivem Gepäckfilter weg, die Anzahl wird angezeigt.
- Quellen: Booking COM (`travellerCabinLuggage` / `travellerCheckedLuggage` pro Richtung, `brandedFareInfo.*BaggageExcluded`), Google Flights über SerpApi (Hinweise in `extensions`, z. B. «Checked baggage for a fee»; Suche dafür mit `hl=en`, Link für Reisende bleibt `hl=de`), Duffel-Test (`passengers[].baggages`). Aviasales-Zwischenspeicher liefert keine Gepäckdaten.
- Nicht live geprüft: Booking-Felder (Kontingent bis Januar aufgebraucht) und die genauen Google-Texte. Nicht erkannte Google-Gepäckhinweise werden ohne Personendaten geloggt (`[google-flights] unread baggage notes`).

## 2026-12-10 – Reiseplaner: Begründung ohne «F1»

- Live nach #52: Die KI-Auswahl klappt (200), aber die Begründung nannte «Der Flug F1». Referenzen im Text werden jetzt durch Airline bzw. Hotelname ersetzt; die KI wird angewiesen, sie nicht zu nennen.

## 2026-12-10 – Reiseplaner: KI-Auswahl zuverlässiger, Rückflug zählt mit

- Zweiter Live-Rundgang nach #51: Planer baut das ganze Paket (Flug, Hotel, Aktivitäten, Tagesplan) und speichert es in «Meine Reise». Aber `/api/trip-compose` antwortete 502 «KI-Auswahl ungültig», gewählt wurde nach festen Regeln.
- Die KI sieht jetzt kurze Referenzen (F1, H1 …) statt der langen Anbieter-IDs; der Server ordnet sie zurück. Abgelehnte Antworten werden ohne Inhalt geloggt (`[trip-compose-ai] rejected`).
- Umstiege zählen Hin- und Rückflug: ein Direktflug hin mit 13 Stunden und Umstieg zurück galt bisher als «direkt». Die KI sieht zusätzlich die Dauer des Rückflugs.

## 2026-12-09 – Freunde-Test: Live-Rundgang und Korrekturen

- Live-Rundgang mit echtem Browser gegen die Produktionsseite (`scripts/live-ui-walk.cjs`, z. B. aus GitHub Actions, da der Cloud-Container die Seite nicht erreicht). Ergebnis: Suche ZRH–BCN liefert Google-Flüge, Google-Hotels, Viator-Touren und KI-Ranking; Reiseplaner liefert Ideen, Flüge und Tagesplan.
- Fehler: Hotels waren durch die SerpApi-Bremse pausiert (18/250 am Anfang des Abrechnungsmonats), danach zeigte der Reiseplaner fälschlich «keinen Flug und kein Hotel» und nichts zum Speichern. Jetzt: Flug (wenig Umstiege, günstig, Budget pro Person), Aktivitäten und Tagesplan bleiben, dazu ein Link zur Booking.com-Hotelsuche für Ort und Daten; speichern in «Meine Reise» geht. Die Hauptsuche zeigt bei einem Hotelfehler denselben Link.
- SerpApi-Vorsprung am Monatsanfang: Flüge 40, Hotels 30 (vorher 30/15); die 250 im Monat bleiben die Obergrenze.
- Reisewunsch: ausgeschriebene Zahlen («4 Nächte», «2 Personen») gehen vor der KI-Lesart (die KI machte aus 4 Nächten 3). «Ab Zürich» am Satzanfang wird erkannt. Die KI duzt.
- Bekannt, nicht von uns behebbar: Das Travelpayouts-Drive-Skript (`TRAVELPAYOUTS_DRIVE=on`) meldet auf jeder Seite einen CORS-Fehler in der Konsole (`tpembars.com/entrypoint_config`). Für Nutzer unsichtbar.
## 2026-12-09 – Flexible Daten (±3 Tage) und günstigste Monate

- Nach jeder Flugsuche (auch ohne Treffer am gesuchten Tag) lädt der neue Bereich «Flexible Daten» automatisch die Tiefstpreise für 3 Tage vor und nach dem Datum (gleiche Reisedauer) und die günstigsten Monate (bis 12). Ein Klick sucht die Flüge für diesen Tag bzw. den günstigsten Tag im Monat.
- Quelle: Aviasales-Zwischenspeicher über Travelpayouts (gratis, pro Person, letzte 48 h): Tage mit `prices_for_dates` (genaue Daten, 1 Aufruf pro Tag), Monate mit `grouped_prices?group_by=month` und `min/max_trip_duration` = Nächte. Nur Einträge mit genau passender Strecke und Reisedauer; gibt es für die Reisedauer keine Monatspreise, zeigt der Bereich offen gekennzeichnet nur den Hinflug. Kein SerpApi- oder RapidAPI-Kontingent.
- Ohne Travelpayouts bleibt der bisherige Booking-Preiskalender auf Klick (aus dem Preis-Check hierher verschoben).
- `grouped_prices` ist **nicht live bestätigt**; nach dem Merge auf Production prüfen.

## 2026-12-09 – KI-Reiseplaner ohne KI-Guthaben

- Live-Test zeigte «Die KI ist aktuell nicht verfügbar»: das OpenAI-Guthaben ist leer (`insufficient_quota`).
- Neu: Ist die KI nicht erreichbar, liest `/api/trip-ideas` Budget, Monat, Nächte, Personen und Abflugort mit festen Regeln (6 Sprachen) und zeigt die günstigsten echten Hin- und Rückflüge ab dem Abflugort im Reisemonat (Aviasales-Zwischenspeicher, gratis, `prices_for_dates` nur mit `origin`). Der Hinweis sagt offen, dass Wünsche wie Wetter ohne KI nicht berücksichtigt werden. Zusammenstellen funktioniert danach mit den festen Regeln.

## 2026-12-09 – KI-Reiseplaner: ganze Reise aus einem Satz

- Neuer Bereich direkt unter der Suche: Wunsch wie «4 Tage Sonne im März, unter 600 CHF ab Zürich» eingeben. Die KI (`/api/trip-ideas`) liest Budget, Monat, Nächte, Personen, Abflugort und Interessen und schlägt 3–4 Ziele aus der eigenen Flughafenliste vor. Was nicht im Satz steht, wird sichtbar als «angenommen» markiert.
- Pro Ziel die günstigsten Hin- und Rückflug-Daten der gewünschten Länge im Monat aus dem Aviasales-Zwischenspeicher (gratis, kein SerpApi). Ohne Preis: Datenvorschlag (10. des Monats, mindestens 2 Wochen voraus).
- «Reise zusammenstellen» sucht für das gewählte Ziel echte Flüge, Hotels, Viator-Aktivitäten und den KI-Tagesplan (wie eine normale Suche, ohne Ranking-Aufruf). `/api/trip-compose` wählt je 1 Flug, 1 Hotel und bis 2 Aktivitäten nur per ID und begründet die Wahl. Summe und Budgetprüfung rechnet der Code (gleiche Währung, keine Umrechnung). Ohne KI wählen feste Regeln (Hotelbewertung, Umstiege, Budget).
- «In «Meine Reise» übernehmen» speichert Flug, Hotel und Tagesplan. «Alle Angebote ansehen» startet die normale Suche mit denselben Daten.
- Der bisherige Bereich «Noch kein Ziel?» ist darin aufgegangen; `/api/advisor` bleibt bestehen. Texte in allen 6 Sprachen (`src/lib/i18n-planner.ts`).
- Nicht live geprüft: Aviasales `prices_for_dates` mit Monat (`departure_at=YYYY-MM`, `return_at=YYYY-MM`, `one_way=false`).

## 2026-12-09 – Kosten senken ohne schlechtere Ergebnisse

- Gleiche KI-Anfragen werden zwischengespeichert: Tagesplan und Reiseberater 6 Std., KI-Auswahl der Flüge 15 Min.
- Modellwahl an einer Stelle (`src/lib/ai-models.ts`); nur die Städtenamen-Korrektur nutzt gpt-4o-mini, Antwortlänge begrenzt.
- `docs/COSTS.md`: Kostenübersicht und Hosting-Vergleich.

## 2026-12-09 – SerpApi-Kontingent über den Monat verteilen

- `src/lib/serpapi-budget.ts`: liest alle 5 Minuten die kostenlose SerpApi Account API (zählt nicht zum Kontingent) und pausiert Google Flights/Hotels, wenn der Verbrauch dem gleichmässigen Monatstempo voraus ist (Vorsprung: Flüge 30, Hotels 15 Suchen). Dann antworten die anderen Quellen allein. Ist das Konto nicht lesbar, wird wie bisher gesucht.
- Gratisplan (250/Monat) = rund 8 SerpApi-Suchen pro Tag. Für echten Betrieb reicht das nicht; ein grösserer Plan braucht die Freigabe des Betreibers.

## 2026-12-09 – Übersetzungslücken geschlossen

- Startseite unten («Deine nächste Reise», «Worauf hast du Lust?» mit Lissabon/Barcelona/Island), Hinweise zur Verfügbarkeit, Suchstatus («Suche beendet …»), Hinweise zum Reisewunsch und Meldungen zur Stadterkennung in allen sechs Sprachen.
- Fehlermeldungen der Server (deutsch) werden in `src/lib/error-i18n.ts` in die Oberflächensprache übersetzt; unbekannte deutsche Meldungen werden zu «Etwas hat nicht geklappt …», damit nie ein halb deutscher Bildschirm entsteht.

## 2026-12-09 – Startklar: Name an einer Stelle, Rechtstexte, 404

- Name und Firmendaten stehen nur noch in `src/lib/brand.ts` (`BRAND`, `COMPANY`). Texte in allen Sprachen nutzen `{site}`, die Rechtstexte `{site}`, `{company}`, `{address}`, `{email}`. Speicherschlüssel `book-repeat:*` bleiben absichtlich gleich (sonst gingen gespeicherte Daten der Besucher verloren).
- Datenschutzerklärung neu nach DSG/DSGVO: alle Empfänger mit Land (Vercel, RapidAPI, SerpApi, Travelpayouts, Viator, OpenAI), Bilder von Anbieterservern, lokaler Speicher, Cookie «lang», Partnerskript, Rechte, EDÖB.
- AGB neu: Vergleichsseite statt Vermittlung, Buchung beim Anbieter, KI-Hinweis, Partnerlinks beeinflussen die Reihenfolge nicht.
- Impressum mit Rechtsform und Hinweis «kein Reiseveranstalter»; Kontakt und Hilfe aktualisiert (ohne «Beta-Test»-Sprache).
- Rechtstexte zeigen in anderen Sprachen den Hinweis «nur auf Deutsch».
- Eigene 404-Seite in allen sechs Sprachen.

## 2026-12-09 – Zielseiten für Google

- 32 Routenseiten `/fluege/<von>-<nach>` (Zürich, Genf, Basel → beliebte Ziele) mit zwischengespeicherten Aviasales-Preisen nach Monat/Abflugtag und Viator-Aktivitäten; ohne Daten kein Preis. Übersicht `/fluege`, Footer-Link.
- `sitemap.xml`, `robots.txt`, Canonical-Links, Open Graph und Brotkrumen-Daten. Die Seitenadresse kommt von Vercel (vorher fest `book-repeat.ch`, die nicht verbunden ist).
- Die Suche übernimmt `?von=ZRH&nach=BER` aus dem Link. Details: `docs/SEO.md`.

## 2026-12-09 – Eine Flugsuche über alle Quellen

- Aviasales-Preise (Travelpayouts-Zwischenspeicher) stehen jetzt direkt in der normalen Flugliste, zusammen mit Booking.com und Duffel, ohne Doppelte, nach Preis sortiert, mit Badge «Preis aus den letzten 48 Std.» und Partnerlink. Die separate Aviasales-Karte erscheint nur noch bei 2+ Personen (Preise pro Person).
- Neue Live-Quelle **Google Flights über SerpApi** (Freigabe 09.12.2026, Gratisplan), aktiv sobald `SERPAPI_KEY` gesetzt ist; vorerst nur für 1 Person.
- Ist RapidAPI ausgeschöpft, zeigen die anderen Quellen trotzdem Flüge.
- `/api/status` meldet `flightSources`.
- Hotels: Booking.com und **Google Hotels** (gleicher `SERPAPI_KEY`) in einer Liste, gleiche Hotels einmal mit dem tieferen Preis und «Gleiches Hotel bei …».
- Google Flights: liefert die Antwort kein lesbares Angebot, steht ihre Form (ohne Werte) im Log.

## 2026-12-08 – Einzelflüge, Preis beobachten, KI-Reiseberater

- **Einzelflüge vergleichen** (im Preis-Check, nur auf Klick, 2 normale Suchen): günstigster Hinflug + günstigster Rückflug als zwei Tickets gegenüber dem günstigsten Hin- und Rückflug, mit beiden Buchungslinks und Hinweis auf fehlenden Anschlussschutz.
- **Preis beobachten**: Route mit aktuellem Tiefstpreis lokal im Browser speichern; jede neue Suche derselben Route oder «Jetzt prüfen» aktualisiert den Preis und zeigt «CHF x günstiger/teurer». Keine Hintergrundabfragen, keine E-Mail (bräuchte einen Mail-Dienst).
- **KI-Reiseberater** (`/api/advisor`): Wunsch in Worten, die KI wählt 3–5 Ziele nur aus der eigenen Flughafenliste und begründet sie. Antworten mit Preisen, Links oder unbekannten Zielen werden verworfen. «Flugpreis prüfen» holt den Tiefstpreis beim Anbieter (Preiskalender), «Als Reiseziel übernehmen» füllt das Formular.

## 2026-12-08 – Branch `claude/project-thread-f9sfgb` (Günstiger finden)

- **Preis-Check** über den Flugergebnissen: günstigster Flug, Anzahl verglichener Angebote und Quellen, Abstand zum mittleren Preis der Suche, was ein Direktflug bzw. der schnellste Flug mehr kostet und an Zeit/Umstiegen spart. Nur Zahlen aus den Angeboten der Suche.
- **Preiskalender** («Preise rund um dein Datum zeigen»): Tiefstpreis pro Abflugtag über `flights/getMinPrice`, nur auf Klick (1 Anfrage, 15 min Zwischenspeicher). Klick auf einen Tag sucht neu, die Reisedauer bleibt gleich. Schema nicht live geprüft; bei unerwarteter Antwort erscheint eine Meldung statt Zahlen.
- **Nachbarflughäfen**: Knöpfe wie «Ab Basel (BSL)» oder «Nach Girona (GRO)» starten eine normale Suche ab/nach dem anderen Flughafen.
- **Ganze Städte**: Städte mit mehreren Flughäfen (London, Paris, New York, Mailand …) werden als `XXX.CITY` gesucht und verlinkt statt als nicht existierender Flughafen `XXX.AIRPORT`. Nicht live geprüft (Live-Check `--prices`).
- **Mehrere Quellen**: Sind Booking COM und Duffel (Test) eingerichtet, werden beide parallel gefragt und verglichen. Gleiche Flüge erscheinen einmal mit dem tieferen Preis und dem Preis der anderen Quelle; fällt eine Quelle aus, bleiben die Angebote der anderen. Vorher ersetzte Duffel die Booking-Suche.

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
