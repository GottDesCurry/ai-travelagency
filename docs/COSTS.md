# Laufende Kosten und Sparmassnahmen

Stand 14.12.2026. Preise laut Anbieterseiten, ohne MWST.

| Posten | Heute | Bei echtem Betrieb |
|---|---|---|
| Hosting Vercel | Hobby, gratis – nur für nicht-kommerzielle Nutzung. Sobald Partnerlinks Geld bringen, gilt die Seite als kommerziell. | Pro 20 $/Monat |
| OpenAI | nach Verbrauch; seit 14.12.2026 gpt-6-luna (0.10 $/0.50 $ pro 1 Mio. Token), etwa ein 25stel von gpt-4o: ein Tagesplan kostet weniger als 0.2 Rappen | wächst mit Besuchern, bleibt klein |
| SerpApi (Google Flights/Hotels) | Gratis, 250 Suchen/Monat (≈ 8/Tag), verteilt durch `serpapi-budget.ts` | Starter 25 $ (1000) oder Developer 75 $ (5000) |
| RapidAPI Booking COM | Basic, Kontingent bis zur Erneuerung aufgebraucht | grösserer Plan nach Freigabe |
| Travelpayouts, Viator | gratis (Provision) | gratis |

## Sparen ohne schlechtere Ergebnisse

- Gleiche Anfragen kosten nur einmal: Tagesplan und KI-Reiseberater 6 Std., KI-Auswahl der Flüge und Anbietersuchen 15 Min. pro Server-Instanz. SerpApi berechnet identische Suchen innerhalb 1 Std. ohnehin nicht.
- Alle KI-Funktionen laufen auf gpt-6-luna mit abgeschaltetem Reasoning. OpenAI schaltet gpt-4o und gpt-4o-mini am 14.01.2027 ab. Live-Vergleich am 14.12.2026 mit denselben 13 Anfragen auf der Produktion, vorher gpt-4o, nachher gpt-6-luna: alle Antworten gültig; der KI-Reiseplaner (Reiseideen) lieferte mit gpt-4o einen Fehler (502), mit gpt-6-luna 4 Ziele; bei «im Mai, eine Woche» rät gpt-6-luna kein Datum mehr (wie im Prompt verlangt); Antwortzeiten ähnlich (1–5 s). Die Paket-Auswahl wählte bei «nicht zu teuer» das Hotel mit 6.4 statt 8.9. Lösung (Test 15.12.2026, je 3 Durchläufe mit echtem Schlüssel): Paket- und Flugauswahl laufen mit kurzem Nachdenken (`reasoning_effort: 'low'`), dann 3 von 3 Mal das gut bewertete Hotel, bei «so günstig wie möglich» weiterhin das günstigste Paket; ca. 0.8 s langsamer, Kosten weiter unter 0.1 Rappen pro Auswahl. «Nächstes Wochenende» bleibt meist ohne Datum, weil es mehrdeutig ist und der Prompt dann null verlangt.
- SerpApi kostet im Starter-Plan 2.5 Cent pro Suche, ein Hin- und Rückflug 3 Suchen. Das ist mehr, als ein Besucher über Partnerlinks einbringt (ca. 2 Rappen). Darum bleibt SerpApi rationiert (`serpapi-budget.ts`) und zwischengespeichert.
- Das Travelpayouts-«Drive»-Skript (`TRAVELPAYOUTS_DRIVE`) wird nur für die Bestätigung der Website gebraucht. Auf `off` spart es eine fremde Anfrage pro Seitenaufruf und einen Cookie-Hinweis.
- Tägliche Live-Prüfung (`.github/workflows/daily-check.yml`): kein RapidAPI- oder SerpApi-Kontingent, eine winzige OpenAI-Anfrage.
- Verworfen: Google Hotels nur fragen, wenn Booking.com wenig findet. Das hätte den Preisvergleich «Gleiches Hotel bei …» verschlechtert.

## Hosting-Alternativen (nur geprüft, nicht umgezogen)

- **Cloudflare Workers + OpenNext:** Gratisplan erlaubt Geschäftsnutzung, aber nur 10 ms CPU pro Anfrage – für Next.js-Seiten mit Server-Rendering zu knapp. Realistisch ist Workers Paid (ca. 5 $/Monat). Umbau nötig: `fs` (Rechtstexte), `unstable_cache`, Bildoptimierung, Umgebungsvariablen; geschätzt 1–2 Tage plus Testen.
- **Netlify Free:** erlaubt kommerzielle Projekte, aber mit festen Monatsgrenzen; bei Überschreitung wird die Seite bis Monatsende pausiert.
- **Empfehlung:** Solange getestet wird, Vercel Hobby. Zum öffentlichen Start Vercel Pro (kein Umbau, kein Risiko) oder, wenn 15 $/Monat zählen, ein geplanter Umzug zu Cloudflare Workers Paid.
