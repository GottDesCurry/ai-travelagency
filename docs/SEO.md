# Besucher über Google (SEO)

Stand 09.12.2026.

## Was es gibt

- **Routenseiten** `/fluege/<von>-<nach>` (z. B. `/fluege/zuerich-berlin`), 32 Strecken ab Zürich, Genf und Basel. Liste in `src/lib/seo-routes.ts`.
  - Preise nach Monat und günstigste Abflugtage: nur aus dem Aviasales-Zwischenspeicher (Travelpayouts Data API `prices_for_dates` mit Monat), einfache Strecke, 1 erwachsene Person, mit Abfragezeit. Ohne Daten steht «keine zwischengespeicherten Preise», nie eine erfundene Zahl.
  - Beliebte Aktivitäten am Ziel von Viator.
  - Knopf «Flüge … suchen» öffnet die normale Suche mit `?von=ZRH&nach=BER`.
  - Daten liegen 6 Std. (Preise) bzw. 24 Std. (Aktivitäten) im Vercel-Datencache (`src/lib/route-data.ts`). RapidAPI und SerpApi werden von diesen Seiten **nie** aufgerufen.
- **Übersicht** `/fluege`, verlinkt im Footer («Beliebte Flugrouten»).
- `sitemap.xml`, `robots.txt` (sperrt `/api/` und `/meine-reise`), Canonical-Links, Open Graph, Brotkrumen (schema.org `BreadcrumbList`).
- Adresse der Seite: `src/lib/site.ts` nimmt Vercels `VERCEL_PROJECT_PRODUCTION_URL` (heute `ai-travelagency.vercel.app`). Mit eigener Domain passt sich alles automatisch an.

## Nicht live geprüft

- `prices_for_dates` mit nur einem Monat (`departure_at=YYYY-MM`) ist laut Travelpayouts-Doku erlaubt, die Antwort wurde aber noch nicht mit echten Daten gesehen. Nach dem Deploy `/fluege/zuerich-berlin` öffnen.

## Google Search Console (macht der Betreiber, kostenlos)

1. https://search.google.com/search-console öffnen, mit Google-Konto anmelden.
2. «Property hinzufügen» → **URL-Präfix** → `https://ai-travelagency.vercel.app/`.
3. Bestätigung per **HTML-Tag**: den Inhalt von `content="…"` an Claude geben; er wird als `google-site-verification` in die Metadaten eingebaut (kein Geheimnis).
4. Danach unter «Sitemaps» `sitemap.xml` einreichen.
5. Mit eigener Domain (z. B. book-repeat.ch, falls gekauft) eine neue Property anlegen; die alte Vercel-Adresse sollte dann auf die Domain umleiten.

## Nächste Schritte

- Routenseiten auch auf Französisch, Italienisch und Englisch (eigene URLs + `hreflang`).
- Zielseiten pro Stadt (Hotels + Aktivitäten).
- Eigene Domain: Vercel-Adressen gelten bei Google als schwächer; Kauf nur nach Freigabe.
