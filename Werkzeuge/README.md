# Werkzeuge

## schulplaner-2026-27.html

Wochenplaner für das Schuljahr 2026/27 (Steiermark) als **einzelne HTML-Datei**: herunterladen,
doppelklicken, läuft im Browser. Kein Server, keine Installation, kein Konto, funktioniert offline.

**Was drin ist**

- Semesterübersicht mit Kalenderwoche, Schulwoche, Ferien und Feiertagen; Wochenansicht Mo–Fr
- Einträge pro Tag oder für die ganze Woche, mit Kategorie, Uhrzeit, Notiz und „erledigt"
- Bearbeiten und Verschieben von Einträgen, Löschen mit „Rückgängig"
- Schulautonome freie Tage selbst markierbar (standortabhängig, in keinem Regelwerk enthalten)
- Filter nach Kategorie, Druckansicht, Tastaturbedienung (`Esc`, Pfeiltasten)
- **Backup/Import** als JSON-Datei und **.ics-Export** für den Import in Outlook oder Google Kalender

**Wichtig:** Die Einträge liegen im Speicher des jeweiligen Browsers, nicht in der Datei selbst.
Wer den Planer auf einem zweiten Gerät nutzen oder die Daten sichern will, verwendet
„Backup" und liest die Datei dort über „Import" ein. Beim Leeren der Browserdaten sind
nicht gesicherte Einträge verloren.

**Ferientermine** werden aus den Regeln des Schulzeitgesetzes berechnet, nicht hart eingetippt:
Schulbeginn 14. September 2026, Semesterferien 8.–13. Februar 2027, letzter Schultag 2. Juli 2027.
Für ein anderes Bundesland oder Schuljahr genügt es, im Kopf der Datei `bundesland` und
`schoolYearStart` zu ändern. Länderabweichungen per Verordnung stehen in `SEMESTER_OVERRIDES`
(für 2027 sind dort Vorarlberg, Salzburg und Tirol mit der 3. Februarwoche eingetragen).
Vor dem Verplanen eines neuen Schuljahres bitte gegen den offiziellen Ferienkalender prüfen.

## verify.js

Prüfskript für die Rechenlogik des Planers (Datumsberechnung, Ferientermine mehrerer
Bundesländer, Schulwochenzählung, Datenhaltung, ICS-Format). Aufruf mit installiertem Node.js:

```
TZ=Europe/Vienna node verify.js
```

Erwartete Ausgabe: `79 Prüfungen bestanden, 0 fehlgeschlagen.`
