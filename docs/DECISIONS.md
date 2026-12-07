# Entscheidungen

## Wearable-Anbieter: Junction (Sandbox EU)
- Sandbox ist funktional gleich wie Production, nur max. 50 Nutzer pro Team.
- Kein Testabo nötig.
- Base-URL: `https://api.sandbox.eu.junction.com/`
- Key beginnt mit `sk_eu_`. Header: `X-Vital-API-Key`.
- Link Widget: fertiges Login-Fenster für Whoop, Oura, Garmin, Fitbit, Polar usw.
- Demo-Nutzer mit synthetischen Daten (z. B. `whoop_v2`) als Fallback. Zählen zu den 50.
- Über die Devices API sieht man den Backfill-Status. Daraus wird die Ladeanzeige.
- Sense API kann Daten zusammenfassen. Noch prüfen.

## Apple Watch / Apple Health
- Keine Web-API. Weg 1: App „Junction Connect“ (App Store: „Vital Connect“), Besucher gibt einen Code ein. Ob das in der Sandbox geht, ist noch offen. Muss mit echtem iPhone getestet werden.
- Weg 2 (Fallback): Handeingabe von 4 bis 5 Werten.

## Modell
- Demo: Claude API (Leander, 7.12.: Team-Spec "no AI" ist überholt, Legal ist für den Expo Day zweitrangig).
- Claude schreibt nur Texte und Chat. Alle Zahlen und Sicherheitsregeln kommen aus dem Regel-Code nach Spec.
- Später: EU-gehostetes Modell, gleiche Wissensdateien.

## Nutzer-Budget (50 in der Sandbox)
- Für interne Tests 2 bis 3 feste Testnutzer verwenden, keine neuen pro Durchlauf.
- Über 40 Plätze für Freitag freihalten.

## Ablauf-Reihenfolge
- Erst Gerät verbinden, dann Onboarding-Fragen. So laden die Daten, während die Person antwortet.
- Timeout ca. 90 Sekunden. Danach automatisch Handeingabe oder Demo-Daten.

## Sicherheit und Datenschutz
- Keys nur in `.env` im Backend. Browser bekommt nur kurzlebige Link-Tokens.
- Einwilligung am Anfang. Hinweis: keine medizinische Beratung.
- Nach jedem Besucher: Daten lokal löschen, Junction-User abmelden.

## Design
- Orientierung an designs.here (Pieces für Formular, Block für Startscreen, Background für Wartescreen).
- Chat im WhatsApp-Look, aber Nuvo-Branding, kein WhatsApp-Logo.

## Repo
- Privates GitHub-Repo `LeanderCe/Nuvo`. Später Übergabe ans Team.

## WHOOP
- WHOOP geht bei Junction nur mit eigener WHOOP-App (BYOO), laut Doku in bezahlten Plänen. Fallback: Zahlen von Hand oder Demo-Daten.
