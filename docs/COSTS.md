# Laufende Kosten und Sparmassnahmen

Stand 09.12.2026. Preise laut Anbieterseiten, ohne MWST.

| Posten | Heute | Bei echtem Betrieb |
|---|---|---|
| Hosting Vercel | Hobby, gratis – nur für nicht-kommerzielle Nutzung. Sobald Partnerlinks Geld bringen, gilt die Seite als kommerziell. | Pro 20 $/Monat |
| OpenAI | nach Verbrauch; ein Reisewunsch, ein Ranking oder ein Tagesplan kostet Bruchteile eines Rappens bis ca. 4 Rappen (gpt-4o) | wächst mit Besuchern |
| SerpApi (Google Flights/Hotels) | Gratis, 250 Suchen/Monat (≈ 8/Tag), verteilt durch `serpapi-budget.ts` | Starter 25 $ (1000) oder Developer 75 $ (5000) |
| RapidAPI Booking COM | Basic, Kontingent bis zur Erneuerung aufgebraucht | grösserer Plan nach Freigabe |
| Travelpayouts, Viator | gratis (Provision) | gratis |

## Sparen ohne schlechtere Ergebnisse

- Gleiche Anfragen kosten nur einmal: Tagesplan und KI-Reiseberater 6 Std., KI-Auswahl der Flüge und Anbietersuchen 15 Min. pro Server-Instanz. SerpApi berechnet identische Suchen innerhalb 1 Std. ohnehin nicht.
- Kleines Modell (gpt-4o-mini) nur für die Korrektur eines Städtenamens. Alles, was Besucher sehen, bleibt auf gpt-4o, bis ein Live-Vergleich zeigt, dass das kleine Modell gleich gut ist.
- Verworfen: Google Hotels nur fragen, wenn Booking.com wenig findet. Das hätte den Preisvergleich «Gleiches Hotel bei …» verschlechtert.

## Hosting-Alternativen (nur geprüft, nicht umgezogen)

- **Cloudflare Workers + OpenNext:** Gratisplan erlaubt Geschäftsnutzung, aber nur 10 ms CPU pro Anfrage – für Next.js-Seiten mit Server-Rendering zu knapp. Realistisch ist Workers Paid (ca. 5 $/Monat). Umbau nötig: `fs` (Rechtstexte), `unstable_cache`, Bildoptimierung, Umgebungsvariablen; geschätzt 1–2 Tage plus Testen.
- **Netlify Free:** erlaubt kommerzielle Projekte, aber mit festen Monatsgrenzen; bei Überschreitung wird die Seite bis Monatsende pausiert.
- **Empfehlung:** Solange getestet wird, Vercel Hobby. Zum öffentlichen Start Vercel Pro (kein Umbau, kein Risiko) oder, wenn 15 $/Monat zählen, ein geplanter Umzug zu Cloudflare Workers Paid.
