# Besucher über Google (SEO)

Stand 15.12.2026.

## Was es gibt

- **Routenseiten** in vier Sprachen, 80 Strecken ab Zürich, Genf und Basel (Liste und Namen: `src/lib/seo-catalog.ts`, Texte: `src/lib/seo-texts.ts`, Seite: `src/components/seo/RoutePages.tsx`):
  - Deutsch `/fluege/zuerich-barcelona`, Französisch `/fr/vols/zurich-barcelone`, Italienisch `/it/voli/zurigo-barcellona`, Englisch `/en/flights/zurich-barcelona`.
  - `hreflang` in den Metadaten und in der Sitemap; `middleware.ts` setzt die Seitensprache (Menü, `<html lang>`) nach der URL. Der Sprachumschalter springt auf dieselbe Strecke in der neuen Sprache (Spanisch/Niederländisch: Englisch).
  - Die deutschen URLs der ersten Version bleiben gleich (Test).
  - Preise nach Monat und günstigste Abflugtage: nur aus dem Aviasales-Zwischenspeicher (Travelpayouts Data API `prices_for_dates` mit Monat), einfache Strecke, 1 erwachsene Person, mit Abfragezeit. Ohne Daten steht «keine zwischengespeicherten Preise», nie eine erfundene Zahl.
  - Beliebte Aktivitäten am Ziel von Viator.
  - Knopf «Flüge … suchen» öffnet die normale Suche mit `?von=ZRH&nach=BER`.
  - Daten liegen 6 Std. (Preise) bzw. 24 Std. (Aktivitäten) im Vercel-Datencache (`src/lib/route-data.ts`). RapidAPI und SerpApi werden von diesen Seiten **nie** aufgerufen.
- **Reiseziel-Seiten** (seit 15.12.2026) in vier Sprachen, eine pro Ziel der Routenseiten (50 Städte; Seite `src/components/seo/DestinationPages.tsx`, Texte `src/lib/seo-destination-texts.ts`):
  - Deutsch `/reisen/barcelona`, Französisch `/fr/voyages/barcelone`, Italienisch `/it/viaggi/barcellona`, Englisch `/en/travel/barcelona`; Übersicht nach Land `/reisen`, `/fr/voyages`, `/it/viaggi`, `/en/travel`.
  - Inhalt: günstigster Preis und günstigster Monat ab Zürich/Genf/Basel (gleicher Datencache wie die Routenseiten, also keine zusätzlichen Partner-Aufrufe), günstigste Hinflüge an Freitag/Samstag als Wochenend-Idee (einfache Strecke, Link zu `/wochenende`), Viator-Aktivitäten, Hotel-Suche (`/?nach=BCN`), Tipps, ähnliche Ziele (gleiches Land zuerst).
  - Verlinkt von jeder Routenseite, von der Routen-Übersicht, im Footer («Reiseziele von A bis Z») und auf der Startseite («Beliebte Reiseziele»). `/reiseziele` (Reiseziele nach Budget) bleibt unverändert.
- **Übersicht** `/fluege`, `/fr/vols`, `/it/voli`, `/en/flights`, verlinkt im Footer und auf der Startseite («Beliebte Flugrouten»).
- `sitemap.xml`, `robots.txt` (sperrt `/api/` und `/meine-reise`), Canonical-Links, Open Graph, Brotkrumen (schema.org `BreadcrumbList`).
- **KI-Assistenten** (seit 16.12.2026, `src/lib/ai-visibility.ts`):
  - `robots.txt` nennt die Crawler von ChatGPT/OpenAI, Claude, Perplexity, Google-Extended, Apple und Bing ausdrücklich, mit denselben Regeln wie alle anderen. So sperrt eine spätere Pauschalregel sie nicht aus Versehen aus. Die Vercel-Firewall hat keine eigene Regel (geprüft 16.12.2026).
  - `/llms.txt` (llmstxt.org): kurze Beschreibung in Klartext, Fakten aus der Hilfe-Seite und dem Impressum, Hauptseiten und alle Reiseziel-Seiten. Keine Preise, keine Anweisungen an KI-Systeme (Test).
  - schema.org `Organization` + `WebSite` auf jeder Seite (Name, Firma, Adresse, E-Mail wie im Impressum; keine Bewertungen), `FAQPage` auf `/hilfe` mit genau den sichtbaren Fragen (`src/lib/help-faq.ts`).
  - Startseite: Titel «Book Repeat – Flüge und Hotels vergleichen, Reise mit KI planen» und eine Beschreibung mit den Quellen.
  - Wichtig: Das macht die Seite lesbar und die Fakten richtig zitierbar. Ob ChatGPT oder Google sie empfiehlt, lässt sich nicht steuern; Änderungen zeigen sich frühestens nach etwa 30 Tagen.
- Adresse der Seite: `src/lib/site.ts` nimmt Vercels `VERCEL_PROJECT_PRODUCTION_URL` (heute `ai-travelagency.vercel.app`). Mit eigener Domain passt sich alles automatisch an.

## Live geprüft

- 09.12.2026: `/fluege/zuerich-berlin` zeigt echte Aviasales-Monatspreise (Partnercode im Link) und Viator-Aktivitäten.

## Google Search Console (macht der Betreiber, kostenlos)

1. https://search.google.com/search-console öffnen, mit Google-Konto anmelden.
2. «Property hinzufügen» → **URL-Präfix** → `https://ai-travelagency.vercel.app/`.
3. Bestätigung per **HTML-Tag**: den Inhalt von `content="…"` an Claude geben; er wird als `google-site-verification` in die Metadaten eingebaut (kein Geheimnis).
4. Danach unter «Sitemaps» `sitemap.xml` einreichen.
5. Mit eigener Domain (z. B. book-repeat.ch, falls gekauft) eine neue Property anlegen; die alte Vercel-Adresse sollte dann auf die Domain umleiten.

## Nächste Schritte

- Zielseiten pro Stadt (Hotels + Aktivitäten).
- Eigene Domain: Vercel-Adressen gelten bei Google als schwächer; Kauf nur nach Freigabe.

## Search Console (eingerichtet 11.12.2026)

- Bestätigung per HTML-Datei: `public/google5a51d5fe0b3a2259.html`. **Nicht löschen oder ändern**, sonst verliert Google die Bestätigung (der Smoke-Test prüft die Datei).
