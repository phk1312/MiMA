/* Prüfskript – läuft mit:  TZ=Europe/Vienna node verify.js
   Extrahiert den Logik-Teil aus der HTML-Datei und testet ihn. */
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, 'schulplaner-2026-27.html'), 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
if (scripts.length !== 2) throw new Error('Erwartet 2 Script-Blöcke, gefunden: ' + scripts.length);

/* --- Syntaxprüfung beider Blöcke --- */
scripts.forEach((s, i) => {
  try { new vm.Script(s, { filename: 'block' + (i + 1) + '.js' }); }
  catch (e) { throw new Error('Syntaxfehler in Block ' + (i + 1) + ': ' + e.message); }
});

/* --- Logik-Block in einer Sandbox ausführen --- */
const memory = {};
const localStorage = {
  getItem: k => (k in memory ? memory[k] : null),
  setItem: (k, v) => { memory[k] = String(v); },
  removeItem: k => { delete memory[k]; },
};
const sandbox = { window: {}, localStorage, console, Object, JSON, Date, Math, String, Number };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(scripts[0], sandbox);
const SP = sandbox.window.SP;

let failed = 0, passed = 0;
function eq(actual, expected, label) {
  const a = JSON.stringify(actual), e = JSON.stringify(expected);
  if (a === e) { passed++; return; }
  failed++;
  console.log('  FEHLER  ' + label + '\n          erwartet ' + e + ', bekommen ' + a);
}
function ok(cond, label) { eq(!!cond, true, label); }

console.log('Zeitzone: ' + Intl.DateTimeFormat().resolvedOptions().timeZone);

/* ---------- 1. Zeitzonen-Bug ---------- */
const D = SP.dates;
eq(D.fmt(new Date(2026, 8, 14)), '2026-09-14', 'fmt() ohne UTC-Versatz (Sommerzeit)');
eq(D.fmt(new Date(2027, 0, 15)), '2027-01-15', 'fmt() ohne UTC-Versatz (Winterzeit)');
eq(D.fmt(D.parseISO('2026-10-26')), '2026-10-26', 'parseISO/fmt Rundlauf');
eq(D.addDays('2026-10-24', 2), '2026-10-26', 'addDays über die Zeitumstellung (Ende Sommerzeit)');
eq(D.addDays('2027-03-27', 2), '2027-03-29', 'addDays über die Zeitumstellung (Beginn Sommerzeit)');
eq(D.weekdayIndex('2026-09-14'), 0, '14.9.2026 ist ein Montag');
eq(D.weekdayIndex('2026-10-26'), 0, 'Nationalfeiertag 2026 ist ein Montag');

/* ---------- 2. Kalenderrechnung ---------- */
eq(D.easterSunday(2027), '2027-03-28', 'Ostersonntag 2027');
eq(D.easterSunday(2026), '2026-04-05', 'Ostersonntag 2026');
eq(D.isoWeek('2026-09-14'), 38, 'KW von 14.9.2026');
eq(D.isoWeek('2027-01-04'), 1, 'KW von 4.1.2027');
eq(D.nthWeekday(2027, 2, 0, 2), '2027-02-08', '2. Montag im Februar 2027');
eq(D.lastWeekday(2027, 6, 5), '2027-06-26', 'letzter Samstag im Juni 2027');

/* ---------- 3. Schuljahr Steiermark 2026/27 ---------- */
const y = D.buildSchoolYear(2026, 'ST');
eq(y.label, '2026/27', 'Label');
eq(y.schoolStart, '2026-09-14', 'Schulbeginn Steiermark (2. Montag im September)');
eq(y.summerStart, '2027-07-03', 'Hauptferien ab 1. Samstag im Juli');
eq(y.lastSchoolDay, '2027-07-02', 'letzter Schultag (war vorher fälschlich 9.7.)');
eq(y.semesterFerienStart, '2027-02-08', 'Semesterferien (war vorher fälschlich 15.2.)');
eq(y.semester2Start, '2027-02-15', 'Beginn 2. Semester');

const ferien = {};
y.ferien.forEach(f => { ferien[f.name] = f.start + '..' + f.end; });
eq(ferien['Herbstferien'], '2026-10-27..2026-10-31', 'Herbstferien');
eq(ferien['Weihnachtsferien'], '2026-12-24..2027-01-06', 'Weihnachtsferien');
eq(ferien['Semesterferien'], '2027-02-08..2027-02-13', 'Semesterferien Mo–Sa');
eq(ferien['Osterferien'], '2027-03-20..2027-03-29', 'Osterferien (Sa vor Palmsonntag bis Ostermontag)');
eq(ferien['Pfingstferien'], '2027-05-15..2027-05-17', 'Pfingstferien');

const ft = {};
y.feiertage.forEach(f => { ft[f.name] = f.date; });
eq(ft['Nationalfeiertag'], '2026-10-26', 'Nationalfeiertag');
eq(ft['Mariä Empfängnis'], '2026-12-08', 'Mariä Empfängnis');
eq(ft['Ostermontag'], '2027-03-29', 'Ostermontag');
eq(ft['Christi Himmelfahrt'], '2027-05-06', 'Christi Himmelfahrt');
eq(ft['Pfingstmontag'], '2027-05-17', 'Pfingstmontag');
eq(ft['Fronleichnam'], '2027-05-27', 'Fronleichnam');

/* ---------- 4. Andere Bundesländer ---------- */
const wien = D.buildSchoolYear(2026, 'W');
eq(wien.schoolStart, '2026-09-07', 'Wien: Schulbeginn 1. Montag im September');
eq(wien.lastSchoolDay, '2027-06-25', 'Wien: letzter Schultag');
eq(wien.semesterFerienStart, '2027-02-01', 'Wien: Semesterferien 1. Februarwoche');
eq(D.buildSchoolYear(2026, 'S').semesterFerienStart, '2027-02-15', 'Salzburg 2027: verlegt in die 3. Woche');
eq(D.buildSchoolYear(2026, 'T').semesterFerienStart, '2027-02-15', 'Tirol 2027: verlegt');
eq(D.buildSchoolYear(2026, 'K').semesterFerienStart, '2027-02-08', 'Kärnten 2027: 2. Woche');
/* Folgejahr muss ohne Datenpflege funktionieren */
const y2 = D.buildSchoolYear(2027, 'ST');
eq(y2.schoolStart, '2027-09-13', 'Schuljahr 2027/28 wird mitberechnet');
eq(y2.semesterFerienStart, '2028-02-14', '2028: 2. Montag im Februar (keine Verlegung eingetragen)');

/* ---------- 5. Wochen ---------- */
const weeks = D.buildWeeks(y, {});
eq(weeks[0].monday, '2026-09-14', 'erste Woche');
eq(weeks[0].kw, 38, 'KW der ersten Woche');
eq(weeks[0].schoolWeek, 1, 'erste Schulwoche');
eq(weeks[weeks.length - 1].friday, '2027-07-02', 'letzte Woche endet am letzten Schultag');
const w = m => weeks.filter(x => x.monday === m)[0];
ok(w('2026-10-26').allFree, 'Woche mit Nationalfeiertag + Herbstferien ist komplett frei');
eq(w('2026-10-26').schoolWeek, null, 'Ferienwoche bekommt keine Schulwochen-Nummer');
eq(w('2026-12-21').days.map(d => d.free), [null, null, null, 'Weihnachtsferien', 'Christtag'],
  'Weihnachtsferien ab Do 24.12., Christtag am Fr 25.12.');
ok(!w('2026-12-21').allFree, '21.–23.12. sind noch Unterrichtstage');
ok(w('2026-12-28').allFree, 'Woche zwischen den Feiertagen ist frei');
eq(w('2026-09-21').schoolWeek, 2, 'Schulwochen zählen fortlaufend');
eq(w('2026-11-02').schoolWeek, 7, 'Ferienwochen werden nicht mitgezählt');
eq(w('2027-02-08').semester, 1, 'Semesterferien-Woche schließt das 1. Semester ab');
eq(w('2027-02-15').semester, 2, '2. Semester startet danach');
/* Feiertage müssen auf dem richtigen Wochentag liegen (alter Bug) */
eq(w('2026-10-26').days[0].free, 'Nationalfeiertag', 'Feiertag liegt auf Montag, nicht auf Dienstag');
eq(w('2026-12-07').days[1].free, 'Mariä Empfängnis', '8.12.2026 ist der Dienstag der Woche');
/* schulautonome Tage */
const weeksFree = D.buildWeeks(y, { '2026-11-02': 'schulautonom frei' });
eq(weeksFree.filter(x => x.monday === '2026-11-02')[0].days[0].freeKind, 'autonom', 'eigener freier Tag wird erkannt');

/* ---------- 6. Datenhaltung ---------- */
const store = SP.store;
store.load();
const e1 = store.add({ kind: 'day', date: '2026-09-15', title: 'Schularbeit 3B', cat: 'pruefung', start: '08:00', end: '09:40' });
const e2 = store.add({ kind: 'week', weekMonday: '2026-09-14', title: 'Korrekturen', cat: 'abgabe' });
eq(store.forDate('2026-09-15').length, 1, 'Eintrag am Tag gefunden');
eq(store.forWeekOnly('2026-09-14').length, 1, 'Wocheneintrag gefunden');
eq(store.forDate('2026-09-15')[0].end, '09:40', 'Uhrzeit gespeichert');
eq(store.forWeekOnly('2026-09-14')[0].start, null, 'Wocheneinträge haben keine Uhrzeit');
store.update(e1.id, { title: 'Schularbeit 3B (verschoben)', date: '2026-09-17' });
eq(store.forDate('2026-09-15').length, 0, 'Verschieben entfernt vom alten Tag');
eq(store.forDate('2026-09-17')[0].title, 'Schularbeit 3B (verschoben)', 'Bearbeiten funktioniert');
const removed = store.remove(e1.id);
eq(store.forDate('2026-09-17').length, 0, 'Löschen funktioniert');
store.restore(removed);
eq(store.forDate('2026-09-17').length, 1, 'Undo stellt den Eintrag wieder her');
ok(memory['schulplaner-v2'], 'Daten liegen im localStorage');
eq(store.lastError(), null, 'kein Speicherfehler');

/* Neuladen: bleiben die Daten erhalten? (alter Bug: window.storage) */
const sandbox2 = { window: {}, localStorage, console, Object, JSON, Date, Math, String, Number };
sandbox2.globalThis = sandbox2;
vm.createContext(sandbox2);
vm.runInContext(scripts[0], sandbox2);
sandbox2.window.SP.store.load();
eq(sandbox2.window.SP.store.all().length, 2, 'Einträge überleben einen Reload');

/* Import des alten Formats */
const legacy = JSON.stringify({
  days: { '2026-09-16': [{ id: 'old1', title: 'Elternabend', cat: 'besprechung' }] },
  weeks: { '2026-09-14': [{ id: 'old2', title: 'Jahresplanung', cat: 'sonstiges' }] },
});
const total = store.importJSON(legacy);
eq(total, 4, 'altes Format wird importiert');
eq(store.forDate('2026-09-16')[0].title, 'Elternabend', 'Tageseintrag aus altem Format');
/* Eigenes Backup-Format */
const backup = store.exportJSON();
const roundtrip = JSON.parse(backup);
ok(roundtrip.entries && Object.keys(roundtrip.entries).length === 4, 'Backup enthält alle Einträge');

/* ---------- 7. ICS ---------- */
const ics = SP.ics.build(y);
ok(ics.indexOf('\r\n') > 0, 'ICS nutzt CRLF');
ok(/BEGIN:VCALENDAR/.test(ics) && /END:VCALENDAR/.test(ics), 'ICS-Rahmen');
ok(ics.indexOf('DTSTART;VALUE=DATE:20260916') >= 0, 'ganztägiger Termin als DATE');
ok(ics.indexOf('DTEND;VALUE=DATE:20260917') >= 0, 'DTEND ist exklusiv (Folgetag)');
ok(ics.indexOf('DTSTART;TZID=Europe/Vienna:20260917T080000') >= 0, 'Termin mit Uhrzeit');
ok(ics.indexOf('DTSTART;VALUE=DATE:20260914') >= 0 && ics.indexOf('DTEND;VALUE=DATE:20260919') >= 0,
  'Wocheneintrag läuft Mo–Fr (Ende Sa)');
ok(/UID:e[a-z0-9]+@schulplaner/.test(ics), 'stabile UIDs');
const longTitle = store.add({ kind: 'day', date: '2026-09-18', title: 'X'.repeat(110), cat: 'sonstiges' });
const ics2 = SP.ics.build(y);
ok(ics2.split('\r\n').every(l => l.length <= 75), 'lange Zeilen werden gefaltet (max. 75 Zeichen)');
ok(ics2.indexOf('SUMMARY:' + 'X'.repeat(65)) >= 0, 'Faltung zerstört den Inhalt nicht');
store.remove(longTitle.id);
/* Sonderzeichen escapen */
const spec = store.add({ kind: 'day', date: '2026-09-18', title: 'Test; mit, Zeichen\\', cat: 'sonstiges', note: 'Zeile1\nZeile2' });
const ics3 = SP.ics.build(y);
ok(ics3.indexOf('SUMMARY:Test\\; mit\\, Zeichen\\\\') >= 0, 'Semikolon/Komma/Backslash escaped');
ok(ics3.indexOf('DESCRIPTION:Zeile1\\nZeile2') >= 0, 'Zeilenumbruch escaped');
store.remove(spec.id);

/* ---------- Ergebnis ---------- */
console.log('\n' + passed + ' Prüfungen bestanden, ' + failed + ' fehlgeschlagen.');
process.exit(failed ? 1 : 0);
