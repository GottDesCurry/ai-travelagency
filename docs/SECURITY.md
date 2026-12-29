# Sicherheit (Stand 24.12.2026)

## Erledigt
- **Sicherheits-Header** für alle Seiten und APIs (`next.config.ts`): Content-Security-Policy (nur eigene Skripte, Bilder von HTTPS-Servern der Anbieter, keine Einbettung in fremde Seiten), `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, kein `X-Powered-By`. HSTS setzt Vercel selbst.
- **Geteilte Reisen** (`#reise=` im Link): Wer den Link baut, bestimmt den Inhalt. Beim Öffnen bleiben Buchungsknöpfe nur, wenn sie auf bekannte Anbieter zeigen (`TRUSTED_PROVIDER_HOSTS`, derzeit booking.com). So kann niemand über unsere Seite auf eine gefälschte Zahlungsseite locken. Neben jedem Buchungsknopf steht die Zieldomain.
- **Eingaben**: alle API-Routen prüfen Typ, Länge und Format (IATA-Codes, Daten, 1–9 Personen, Stadtnamen max. 120 Zeichen); KI-Antworten werden nur als Auswahl vorhandener Angebots-IDs übernommen.
- **Kalenderdatei**: Semikolons werden nach RFC 5545 korrekt maskiert.
- **Abhängigkeiten**: `npm audit --omit=dev` ohne Befund.
- **SSRF**: Server ruft nur feste Anbieter-Hosts auf; Nutzereingaben landen nur als Query-Parameter.

## Hacker-Test
`npm run build && npm run security-check` greift die gebaute Seite auf dem eigenen Rechner an (12 Angriffe, OpenAI ist durch einen lokalen Ersatz ersetzt, keine Kosten). Läuft bei jedem Pull Request in der CI.

Am 24.12.2026 gefunden und behoben:
- **KI-Rangliste** (`/api/ai`): Der Zwischenspeicher behielt ganze Angebote, die der Browser geschickt hatte. Die API gab dadurch fremden Besuchern Angebote samt Link eines Angreifers zurück. Unsere eigene Oberfläche zeigte diese Links nicht an (sie nimmt nur die Angebots-ID), die Reihenfolge liess sich aber beeinflussen. Jetzt werden nur IDs gespeichert, und zwar unter allen Daten, welche die KI sah.
- **KI-Kosten** (`/api/ai`): Texte in Flugdaten waren in der Länge unbegrenzt (bis 1 MB pro Anfrage an OpenAI). Jetzt höchstens 256 KB pro Anfrage und 30 000 Zeichen an die KI, sonst Rangliste ohne KI.
- **Fremde Webseiten** konnten die Browser ihrer Besucher unsere Such- und KI-Limits verbrauchen lassen. Solche Anfragen lehnt `middleware.ts` ab (`Sec-Fetch-Site: cross-site`).
- **Rate-Limit mit IPv6**: Ein Anschluss hat Billionen Adressen. Gezählt wird jetzt pro /64-Netz.
- **Kalenderdatei**: Ein einzelnes Wagenrücklauf-Zeichen in einem geteilten Reisenamen konnte eine eigene Zeile einfügen.

Wiederholung am 29.12.2026: keine neue Lücke. Neu geprüft: Umgehen der Sperre für fremde Webseiten über andere Schreibweisen der Adresse oder `x-middleware-subrequest` (jetzt fester Teil des Tests) und Texte, die reguläre Ausdrücke ausbremsen (langsamster Fall 13 ms).

## Offen (Betreiber)
- **Alter RapidAPI-Schlüssel ist in der öffentlichen Git-Historie** (Präfix `77e2e7…`). RapidAPI-Schlüssel gelten pro RapidAPI-App für alle abonnierten APIs. Schlüssel in RapidAPI unter *Apps → Authorization* neu erzeugen und in Vercel sowie im GitHub-Secret `RAPIDAPI_KEY` ersetzen. Das Entfernen aus der Historie reicht nicht (Kopien existieren).
- **Rate-Limits** gelten pro Serverless-Instanz, nicht global. Vor einem grossen Start: gemeinsamer Speicher (z. B. Upstash/Vercel KV, Kosten → Betreiber fragen) und Budget-Limits bei OpenAI und RapidAPI setzen.
- **CSP** erlaubt `'unsafe-inline'` für Skripte (Next.js ohne Nonce). Strenger nur mit Nonce-Middleware, was alle Seiten dynamisch macht.

## Zahlungen
Die Seite nimmt keine Zahlungen und keine Kartendaten entgegen. Gebucht und bezahlt wird beim jeweiligen Anbieter. Eigene Zahlungen (z. B. Stripe) erst nach Entscheid des Betreibers (Konto, Gebühren, Pauschalreiserecht).
