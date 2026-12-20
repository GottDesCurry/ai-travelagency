# Startplan: öffentlicher Start am 11. Januar 2027

Stand 17.12.2026. Ziel: Bis zum 2. Januar ist alles erledigt, was ohne Entscheide des Betreibers geht. Am 2. Januar entscheidet der Betreiber Name, Domain und E-Mail; danach folgen nur noch die Schritte unten.

## A. Betreiber am 2. Januar (Kosten oder Konten, nur er)

1. **Name festlegen** (Vorschlag aus der Prüfung vom 15.12.: «Saytrip»; `saytrip.ch` war frei).
2. **Domain kaufen** (.ch), z. B. bei Infomaniak oder direkt bei Vercel. Bei Vercel ist sie sofort mit dem Projekt verbunden.
3. **E-Mail-Postfach** für die Domain einrichten (z. B. `hallo@<domain>`) und eine Testmail senden und empfangen. Ohne funktionierende Adresse kein öffentlicher Start (UWG Art. 3 Abs. 1 lit. s).
4. Gleichen Namen auf Instagram und TikTok sichern.
5. Claude den Namen, die Domain und die E-Mail-Adresse mitteilen.
6. Seit 20.12.2026 betreibt Visnujan Baskaran die Seite als Privatperson (die frühere KLG wird aufgelöst). Vor den ersten Provisionen bei der SVA Luzern klären, ob eine Anmeldung als Selbständigerwerbender (AHV) nötig ist. Handelsregister und Mehrwertsteuer erst ab CHF 100'000 Umsatz pro Jahr.

## B. Claude danach (ein PR, am selben Tag)

1. `src/lib/brand.ts`: `BRAND.name`, `BRAND.wordmark`, `BRAND.initial`, `COMPANY.email`. Alle Texte in 8 Sprachen, Rechtstexte, `llms.txt`, Vorschaubild (`/og-image.png`), Offline-Seite und Tests lesen diese Werte. Probelauf am 17.12.2026 mit einem anderen Namen und einer anderen Adresse: Unit-Tests, Build und Smoke-Test grün, keine alte Bezeichnung in den erzeugten Seiten.
2. Logo-Icons (`/icons/*.png`, Tab-Icon) und Vorschaubild werden beim Build aus `BRAND.initial` und `BRAND.name` gezeichnet (`src/lib/brand-icon.tsx`); keine Bilddateien zu ersetzen. Nur `public/logo-b-icon.png` (nicht eingebunden) kann weg.
3. Domain im Vercel-Projekt als Hauptdomain, `ai-travelagency.vercel.app` leitet weiter. `src/lib/site.ts` übernimmt die Adresse automatisch (`VERCEL_PROJECT_PRODUCTION_URL`): Canonical, Sitemap, hreflang, Open Graph.
4. Google Search Console: neue Domain-Property (DNS-Eintrag), Sitemap einreichen, Adressänderung melden.
5. Travelpayouts und Viator: neue Website-Adresse im Partnerkonto eintragen (Betreiber, Login nötig).
6. Live-Prüfung: Startseite, Suche, Planer, Rechtsseiten, Kontakt-Link, Vorschaubild in einem Messenger.

Die Speicher-Schlüssel `book-repeat:*` im Browser bleiben absichtlich gleich, sonst verlieren Besucher ihre gespeicherten Reisen.

## C. Am Starttag (Kosten, Freigabe des Betreibers)

| Posten | Preis | Warum |
|---|---|---|
| Vercel Pro | 20 $/Monat | Hobby erlaubt keine kommerzielle Nutzung (Partnerlinks) |
| SerpApi Starter | 25 $/Monat (1000 Suchen) | Gratisplan reicht für etwa 8 Suchen pro Tag |
| Ausgabenlimits | – | OpenAI-Limit und Vercel Spend Management setzen |

Danach: Beta-Hinweis behalten, tägliche Live-Prüfung läuft (`.github/workflows/daily-check.yml`), Sentry meldet neue Fehler per E-Mail.

## D. Bekannte Grenzen zum Start

- Rate-Limits gelten pro Server-Instanz, nicht global (siehe `docs/SECURITY.md`). Für den Start mit wenig Verkehr ausreichend; bei Wachstum gemeinsamer Speicher nötig (Kosten).
- Booking.com- und Agoda-Partnerprogramme bei Travelpayouts erst ab 1000 Besuchern pro Monat während 3 Monaten.
- Rechtstexte sind absichtlich nur auf Deutsch.
