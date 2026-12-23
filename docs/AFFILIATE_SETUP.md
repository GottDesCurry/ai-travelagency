# Partnerprogramme einrichten (Stufe 1: Provisionen)

Ziel: Mit jeder Buchung über unsere Links verdient Book Repeat eine Provision. Bezahlt wird weiter beim Anbieter, der Preis für Reisende bleibt gleich. Alle Konten legt der Betreiber selbst an (gratis). Schlüssel nur in Vercel eintragen, nie in Code, Chat oder Screenshots.

## 1. Travelpayouts (Flüge über Aviasales, Booking.com-Partnerlinks)

1. Auf travelpayouts.com registrieren («Join»), E-Mail bestätigen.
2. Ein Projekt anlegen: Website `book-repeat.ch` bzw. die Vercel-Adresse, Kategorie Reise, kurze Beschreibung («KI-Reisesuche für Flüge, Hotels und Aktivitäten»).
3. Unter «Programs» beitreten: **Aviasales** (sofort) und **Booking.com** (wird geprüft; Booking nimmt laut Programmseite vor allem Inhalts-Websites an, eine Absage ist möglich). Weitere Programme (Mietwagen, Transfers) später.
4. Werte abschreiben:
   - **Partner-ID / Marker** (Zahl unten links unter der E-Mail «ID …», in erzeugten Links als `marker=`): → `TRAVELPAYOUTS_MARKER`
   - **API-Token** (Profil → «API token»): → `TRAVELPAYOUTS_TOKEN`
   - **Projekt-ID** (Zahl im Drive-Skript hinter `?t=`, z. B. `tpembars.com/…js?t=123456`): → `TRAVELPAYOUTS_TRS`

## 2. Viator (Aktivitäten, bis 8 % Provision)

1. Auf partnerresources.viator.com «Affiliate» wählen und registrieren (Viator Partner Program).
2. Nach der Anmeldung: «Tools» → «Affiliate API» → API-Schlüssel kopieren (Basic access ist sofort frei).
3. → `VIATOR_API_KEY`

## 3. In Vercel eintragen

Vercel → Projekt `ai-travelagency` → Settings → Environment Variables, für **Production** und **Preview**:

| Variable | Pflicht für |
|---|---|
| `TRAVELPAYOUTS_MARKER` | Aviasales-Link mit Provision |
| `TRAVELPAYOUTS_TOKEN` | Aviasales-Preise und Partnerlinks |
| `TRAVELPAYOUTS_TRS` | Booking.com-Partnerlinks |
| `TRAVELPAYOUTS_DRIVE` | Wert `on`: Drive-Skript von Travelpayouts im `<head>` (verlangt die Travelpayouts-Anmeldung) |
| `VIATOR_API_KEY` | Aktivitäten |

Danach neu deployen (Deployments → … → Redeploy). Prüfen: `https://<domain>/api/status` zeigt `"partners":{"flightPrices":true,"links":true,"activities":true}`.

## 4. Was die App dann zeigt

- **Flugsuche**: Karte «Flugpreise bei Aviasales vergleichen» mit bis zu drei zwischengespeicherten Preisen (pro Person, bis 7 Tage alt, Fundtag sichtbar, klar so beschriftet) und Link zur Aviasales-Suche.
- **Hotel- und Flugknöpfe zu Booking.com**: laufen über `/api/go` und werden dort zu Travelpayouts-Partnerlinks, sobald das Booking-Programm angenommen ist. Sonst normaler Link.
- **Aktivitäten**: Abschnitt «Touren und Aktivitäten in …» mit Viator-Angeboten.
- **Für deine Reise** (nach der Suche und in «Meine Reise»): Mietwagen (Economybookings), Flughafentransfer (Kiwitaxi), eSIM (Airalo), Eintritte (Tiqets), City Pass (Go City, nur in den 24 Städten mit Pass, Liste in `src/lib/trip-extras.ts`), Gepäckaufbewahrung (Radical Storage), Entschädigung bei Flugverspätung (AirHelp). Nur Links zur Startseite des Anbieters, keine Preise bei uns. Erscheint, sobald `partners.links` true ist. Jedes Programm muss in Travelpayouts unter «Programs» mit «Join» verbunden sein, sonst lehnt die Link-API ab und der normale Link (ohne Provision) wird genutzt.
- **Werbehinweis** in der Fusszeile und bei den Partnerkarten; Hinweise in Datenschutz und AGB.

## Noch nicht live geprüft

Feldnamen der Aviasales- und Viator-Antworten sowie der Header der Travelpayouts-Link-API stammen aus der offiziellen Doku. Nach dem Eintragen der Schlüssel einmal suchen und prüfen, ob Preise, Aktivitäten und Weiterleitungen erscheinen.

## Später (Stufe 2/3, braucht Entscheid)

Eigene Buchung mit Marge über Nuitée/LiteAPI (Hotels) und Duffel (Flüge), eigene Kasse über Stripe. Braucht Firma, Rechtsprüfung (Pauschalreisegesetz) und Live-Schlüssel → erst nach Freigabe.
