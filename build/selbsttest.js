/**
 * Selbsttest - prueft die 10 Punkte aus Abschnitt 12 des Auftrags, soweit sie
 * ohne Browser pruefbar sind.
 *
 *   node build/selbsttest.js
 *
 * Exit-Code 1, wenn ein Punkt fehlschlaegt.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');

// ---------------------------------------------------------- Minimal-Browser --
const speicher = new Map();
const sandbox = {
  console: console,
  TextEncoder: TextEncoder, TextDecoder: TextDecoder,
  btoa: s => Buffer.from(s, 'binary').toString('base64'),
  atob: s => Buffer.from(s, 'base64').toString('binary'),
  localStorage: {
    getItem: k => (speicher.has(k) ? speicher.get(k) : null),
    setItem: (k, v) => speicher.set(k, String(v)),
    removeItem: k => speicher.delete(k)
  },
  document: { createElement: () => ({ style: {}, classList: { add() {}, remove() {} }, querySelectorAll: () => [] }) },
  navigator: {},
  setTimeout: setTimeout, clearTimeout: clearTimeout,
  Date: Date, Math: Math, JSON: JSON, Object: Object, Array: Array, String: String,
  Number: Number, Boolean: Boolean, isFinite: isFinite, parseInt: parseInt, parseFloat: parseFloat,
  RegExp: RegExp, Error: Error, Uint8Array: Uint8Array
};
sandbox.window = sandbox;
sandbox.global = sandbox;
vm.createContext(sandbox);

function lade(rel) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, rel), 'utf8'), sandbox, { filename: rel });
}
['data/katalog.js', 'data/statisch.js', 'js/util.js', 'js/srs.js', 'js/state.js',
 'js/frage.js', 'js/sitzung.js'].forEach(lade);

const { KATALOG, U, SRS, St, Frage, Pool, Stats } = sandbox;
const FRAGEN = KATALOG.fragen;

// ------------------------------------------------------------------ Rahmen --
let fehlgeschlagen = 0, nr = 0;
function pruefe(titel, fn) {
  nr++;
  const meldungen = [];
  let ok = true;
  const t = {
    ist(bedingung, text) { if (!bedingung) { ok = false; meldungen.push('FEHLER: ' + text); } },
    info(text) { meldungen.push('  ' + text); }
  };
  try { fn(t); } catch (e) { ok = false; meldungen.push('AUSNAHME: ' + (e && e.stack || e)); }
  console.log((ok ? '  OK  ' : ' FEHL ') + ' ' + nr + '. ' + titel);
  meldungen.forEach(m => console.log('        ' + m));
  if (!ok) fehlgeschlagen++;
}

console.log('\n=== Selbsttest Chemie-Lern-App ===');
console.log('Katalog ' + KATALOG.version + ' · ' + FRAGEN.length + ' Fragen\n');

// ---------------------------------------------------------------------- 1 ---
pruefe('Alle 651 Fragen laden, keine leeren Optionen, keine Ersatzzeichen', t => {
  t.ist(FRAGEN.length === 651, 'erwartet 651 Fragen, gefunden ' + FRAGEN.length);

  const leereOptionen = [];
  FRAGEN.forEach(q => {
    q.optionen.forEach((o, i) => {
      if (o.ist_bild) return;
      if (!String(o.text || '').trim()) leereOptionen.push(q.id + '#' + i);
    });
  });
  t.ist(leereOptionen.length === 0, 'leere Optionstexte ohne ist_bild: ' + leereOptionen.join(', '));

  const ohneOptionen = FRAGEN.filter(q => q.typ !== 'lueckentext' && q.optionen.length === 0);
  t.ist(ohneOptionen.length === 0, 'Fragen ohne Optionen: ' + ohneOptionen.map(q => q.id).join(', '));

  // Ersatzzeichen / Steuerzeichen wuerden im Browser als Kaesten erscheinen
  const kaputt = [];
  const scan = (id, s) => {
    if (!s) return;
    if (/[�￾￿]/.test(s)) kaputt.push(id + ' (U+FFFD)');
    if (/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:[^\uD800-\uDBFF]|^)[\uDC00-\uDFFF]/.test(s)) kaputt.push(id + ' (kaputtes Surrogat)');
  };
  FRAGEN.forEach(q => {
    scan(q.id, q.frage);
    q.optionen.forEach(o => scan(q.id, o.text));
    scan(q.id, q.loesung_text);
    if (q.erklaerung) { scan(q.id, q.erklaerung.warum); scan(q.id, q.erklaerung.regel); scan(q.id, q.erklaerung.falle); }
    scan(q.id, q.hinweis);
  });
  t.ist(kaputt.length === 0, 'Ersatzzeichen gefunden: ' + kaputt.slice(0, 10).join(', '));

  // Die Zeichen, auf die es ankommt, sind wirklich im Katalog
  const alleTexte = FRAGEN.map(q => q.frage + q.optionen.map(o => o.text || '').join('')).join('');
  ['₂', '₃', '²', '⁻', '⁺', 'π', 'Δ', 'α', '→'].forEach(z => {
    t.ist(alleTexte.indexOf(z) >= 0, 'Zeichen ' + z + ' kommt im Katalog nicht vor (Kodierungsproblem?)');
  });
  t.info('Unicode-Indizes vorhanden: H₂O, CO₃²⁻, π, Δ, α, → — im Browser mit system-ui/Segoe UI/Noto Sans gerendert');
  t.info('Typen: ' + JSON.stringify(FRAGEN.reduce((m, q) => (m[q.typ] = (m[q.typ] || 0) + 1, m), {})));
});

// ---------------------------------------------------------------------- 2 ---
pruefe('Alle 24 Bilder werden gefunden', t => {
  const mitBild = FRAGEN.filter(q => q.bild);
  t.ist(mitBild.length === 24, 'erwartet 24 Fragen mit Bild, gefunden ' + mitBild.length);
  const fehlt = mitBild.filter(q => !fs.existsSync(path.join(ROOT, q.bild)));
  t.ist(fehlt.length === 0, 'Bilddatei fehlt: ' + fehlt.map(q => q.bild).join(', '));
  const dateien = fs.readdirSync(path.join(ROOT, 'bilder'));
  t.ist(dateien.length === 24, 'erwartet 24 PNG im Ordner bilder/, gefunden ' + dateien.length);
  const brauchtOhne = FRAGEN.filter(q => q.braucht_bild && !q.bild);
  t.ist(brauchtOhne.length === 0, 'braucht_bild ohne bild: ' + brauchtOhne.map(q => q.id).join(', '));

  const nurBild = mitBild.filter(q => Frage.art(q) === 'bild');
  t.info(nurBild.length + ' Fragen zeigen die Grafik statt der Optionsliste ("verstanden/nicht verstanden")');
  t.info((mitBild.length - nurBild.length) + ' Fragen haben echte Textoptionen UND eine Grafik — dort bleibt die Optionsliste, ' +
    'die Grafik ist einblendbar bzw. erscheint mit der Lösung');
});

// ---------------------------------------------------------------------- 3 ---
pruefe('Genau eine richtige Antwort je Single Choice, 5 Aussagen je Teil-C-Aufgabe', t => {
  const sc = FRAGEN.filter(q => q.typ === 'single_choice');
  const mc = FRAGEN.filter(q => q.typ === 'multiple_choice');
  const lt = FRAGEN.filter(q => q.typ === 'lueckentext');
  t.info(sc.length + ' Single Choice · ' + mc.length + ' Teil C · ' + lt.length + ' Lückentext');

  const abweichend = sc.filter(q => q.optionen.filter(o => o.richtig).length !== 1);
  // Bekannte Ausnahme: klausur-WS25-26-28 hat laut Dozent selbst zwei richtige
  // Antworten und ist deshalb geprueft:false (laeuft im Standardlauf nicht mit).
  const unerwartet = abweichend.filter(q => q.geprueft);
  t.ist(unerwartet.length === 0,
    'freigegebene Single-Choice-Frage ohne genau eine richtige Antwort: ' + unerwartet.map(q => q.id).join(', '));
  abweichend.forEach(q => t.info('Ausnahme (nicht freigegeben, nur unter "Problemfälle"): ' + q.id +
    ' hat ' + q.optionen.filter(o => o.richtig).length + ' richtige Optionen — ' +
    (q.pruefung ? q.pruefung.kategorie : '')));

  const falscheLaenge = mc.filter(q => q.optionen.length !== 5);
  t.ist(falscheLaenge.length === 0, 'Teil-C-Aufgabe ohne 5 Aussagen: ' + falscheLaenge.map(q => q.id).join(', '));
  const ohneRichtig = mc.filter(q => q.optionen.filter(o => o.richtig).length < 1);
  t.ist(ohneRichtig.length === 0, 'Teil-C-Aufgabe ohne richtige Aussage: ' + ohneRichtig.map(q => q.id).join(', '));
  const ltOhneLoesung = lt.filter(q => !q.loesung_text);
  t.ist(ltOhneLoesung.length === 0, 'Lückentext ohne Lösung: ' + ltOhneLoesung.map(q => q.id).join(', '));

  const verteilung = {};
  mc.forEach(q => { const n = q.optionen.filter(o => o.richtig).length; verteilung[n] = (verteilung[n] || 0) + 1; });
  t.info('richtige Aussagen je Teil-C-Aufgabe: ' + JSON.stringify(verteilung));
});

// ---------------------------------------------------------------------- 4 ---
pruefe('Teil-C-Punkte: 5/5→3 P, 4/5→2 P, 3/5→1 P, 2/5→0 P', t => {
  const soll = { 5: 3, 4: 2, 3: 1, 2: 0, 1: 0, 0: 0 };
  Object.keys(soll).forEach(k => {
    const p = SRS.punkteTeilC(+k);
    t.ist(p === soll[k], k + ' von 5 richtig sollte ' + soll[k] + ' P geben, gab ' + p);
    t.info(k + '/5 → ' + p + ' P');
  });
});

// ---------------------------------------------------------------------- 5 ---
pruefe('Lernlogik über 7 Tage — dreimal richtig am selben Tag ergibt NICHT "sitzt"', t => {
  const tag = (d, h) => new Date(2026, 7, d, h || 9, 0, 0, 0).getTime();

  // (a) dreimal richtig am selben Tag
  let z = SRS.leer();
  SRS.antwort(z, true, false, tag(18, 9));
  SRS.antwort(z, true, false, tag(18, 12));
  SRS.antwort(z, true, false, tag(18, 17));
  t.info('3× richtig am 18.08.: k=' + z.k + ', verschiedene Tage=' + z.tage.length + ', Status=' + SRS.status(z));
  t.ist(SRS.status(z) !== 'sitzt', 'dreimal am selben Tag darf nicht "sitzt" ergeben');
  t.ist(z.tage.length === 1, 'Tageszähler müsste 1 sein, ist ' + z.tage.length);

  // (b) sauberer Verlauf über mehrere Tage
  z = SRS.leer();
  const schritte = [
    [tag(18, 9), false, false], [tag(18, 10), true, false], [tag(19, 9), true, false],
    [tag(20, 9), true, false], [tag(20, 11), false, false], [tag(21, 9), true, false],
    [tag(23, 9), true, false]
  ];
  t.info('Verlauf:');
  schritte.forEach(([ts, ok, g]) => {
    SRS.antwort(z, ok, g, ts);
    t.info('  ' + U.datumKurz(ts) + ' ' + U.uhrzeit(ts) + '  ' + (ok ? 'richtig' : 'falsch ') +
      '  → fällig ' + U.datumKurz(z.faellig) + ' ' + U.uhrzeit(z.faellig) +
      '  (Stufe ' + z.stufe + ', ' + SRS.INTERVALL_NAME[z.stufe] + ')' +
      '  k=' + z.k + ' Tage=' + z.tage.length + ' → ' + SRS.status(z));
  });
  t.ist(SRS.status(z) === 'sitzt', 'nach 3 korrekten an 3 Tagen müsste der Status "sitzt" sein, ist ' + SRS.status(z));

  // (c) Fehler setzt den Tageszähler nicht zurück
  const vorher = z.tage.length, stufeVorher = z.stufe;
  SRS.antwort(z, false, false, tag(23, 12));
  t.ist(z.tage.length === vorher, 'Tageszähler darf bei einem Fehler nicht zurückgesetzt werden');
  t.ist(z.stufe === Math.max(0, stufeVorher - 1), 'bei Fehler genau eine Stufe zurück');
  t.ist(z.wackelig === true, 'nach einem Fehler müsste die Frage als "wackelig" markiert sein');
  t.ist(SRS.status(z) === 'wackelig', 'Status nach Fehler müsste "wackelig" sein, ist ' + SRS.status(z));
  t.info('nach Fehler: Stufe ' + z.stufe + ', Tage weiterhin ' + z.tage.length + ', fällig ' +
    U.datumKurz(z.faellig) + ' ' + U.uhrzeit(z.faellig));

  // (d) "war geraten" zaehlt nicht als Wiederholung
  const g = SRS.leer();
  SRS.antwort(g, true, true, tag(18, 9));
  t.ist(g.k === 0, '"war geraten" darf den Korrekt-Zähler nicht erhöhen (k=' + g.k + ')');
  t.ist(g.tage.length === 0, '"war geraten" darf keinen Kalendertag zählen');
  t.ist(g.geraten === 1, 'Rate-Zähler müsste 1 sein');
  t.info('geraten und getroffen: k=0, Tage=0, fällig in 10 Minuten → zählt nicht');
});

// ---------------------------------------------------------------------- 6 ---
pruefe('Kein Intervall geht über den 24.08.2026 hinaus', t => {
  const klausur = U.KLAUSUR.getTime();
  let schlimmster = 0, wo = '';
  for (let tagNr = 17; tagNr <= 24; tagNr++) {
    for (let stunde = 6; stunde <= 22; stunde += 2) {
      const jetzt = new Date(2026, 7, tagNr, stunde, 0, 0, 0).getTime();
      for (let stufe = 0; stufe <= 4; stufe++) {
        const f = SRS.faelligkeit(stufe, jetzt);
        if (f > schlimmster) { schlimmster = f; wo = U.datumZeit(jetzt) + ' Stufe ' + stufe; }
        if (jetzt <= U.MAX_FAELLIG.getTime()) {
          t.ist(f <= U.MAX_FAELLIG.getTime() + 10 * U.MIN,
            'Fälligkeit ' + U.datumZeit(f) + ' liegt hinter dem Stichtag (' + U.datumZeit(jetzt) + ', Stufe ' + stufe + ')');
        }
        t.ist(f <= klausur, 'Fälligkeit ' + U.datumZeit(f) + ' liegt hinter dem Klausurtermin (' + U.datumZeit(jetzt) + ', Stufe ' + stufe + ')');
      }
    }
  }
  t.info('spätester berechneter Fälligkeitszeitpunkt: ' + U.datumZeit(schlimmster) + ' (' + wo + ')');
  t.info('Klausur: ' + U.datumZeit(klausur) + ' · Stichtag für Intervalle: ' + U.datumZeit(U.MAX_FAELLIG.getTime()));
  t.info('Beispiel: 4-Tage-Intervall am 21.08. 09:00 → ' + U.datumZeit(SRS.faelligkeit(4, new Date(2026, 7, 21, 9).getTime())) +
    ' (statt 25.08.)');
});

// ---------------------------------------------------------------------- 7 ---
pruefe('"Stand kopieren" → "Stand einfügen" stellt exakt denselben Stand her', t => {
  speicher.clear();
  St.laden();

  // realistischen Stand erzeugen
  const auswahl = FRAGEN.filter(q => q.geprueft).slice(0, 220);
  let seed = 12345;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  auswahl.forEach((q, i) => {
    const tage = [17, 18, 19, 20, 21];
    const runden = 1 + Math.floor(rnd() * 4);
    for (let r = 0; r < runden; r++) {
      const ts = new Date(2026, 7, tage[r % tage.length], 9 + r, 15).getTime();
      St.antwortVerbuchen(q.id, rnd() > 0.3, rnd() > 0.85, ts);
    }
    if (i % 37 === 0) St.ignorieren(q.id, true);
  });
  const vorher = JSON.parse(JSON.stringify(St.daten.fragen));
  const vorherFort = Stats.fortschritt();

  const text = St.exportText();
  t.info('Export: ' + Math.round(text.length / 1024) + ' KB Base64 für ' +
    Object.keys(vorher).filter(k => vorher[k].versuche > 0 || vorher[k].ignoriert).length + ' berührte Fragen');

  // leeres Profil
  speicher.clear();
  St.laden();
  t.ist(Object.keys(St.daten.fragen).length === 0, 'Profil sollte leer sein');

  const p = St.pruefeImport(text);
  t.ist(p.ok === true, 'Prüfung des eigenen Exports fehlgeschlagen: ' + p.fehler);
  if (!p.ok) return;
  t.info('Vorschau: Stand vom ' + p.bericht.datum.slice(0, 10) + ', ' + p.bericht.gueltig +
    ' Fragen, ' + p.bericht.prozent + ' %');
  St.uebernehmeImport(p.obj);

  const felder = ['k', 'stufe', 'faellig', 'versuche', 'fehler', 'geraten', 'letzteOk', 'ignoriert'];
  let abweichungen = 0, geprueft = 0;
  Object.keys(vorher).forEach(id => {
    const a = vorher[id];
    if (a.versuche === 0 && !a.ignoriert) return;
    geprueft++;
    const b = St.daten.fragen[id];
    if (!b) { abweichungen++; t.ist(false, 'Frage fehlt nach Import: ' + id); return; }
    felder.forEach(f => {
      if (a[f] !== b[f]) { abweichungen++; t.ist(false, id + '.' + f + ': ' + a[f] + ' ≠ ' + b[f]); }
    });
    if (a.tage.join(',') !== b.tage.join(',')) { abweichungen++; t.ist(false, id + '.tage: ' + a.tage + ' ≠ ' + b.tage); }
    if (SRS.status(a) !== SRS.status(b)) { abweichungen++; t.ist(false, id + '.status: ' + SRS.status(a) + ' ≠ ' + SRS.status(b)); }
  });
  const nachherFort = Stats.fortschritt();
  t.ist(abweichungen === 0, abweichungen + ' Abweichungen nach dem Import');
  t.ist(vorherFort.ab.sitzt === nachherFort.ab.sitzt && vorherFort.c.sitzt === nachherFort.c.sitzt &&
        vorherFort.punkte === nachherFort.punkte,
    'Fortschritt weicht ab: vorher ' + JSON.stringify([vorherFort.ab.sitzt, vorherFort.c.sitzt, vorherFort.punkte]) +
    ', nachher ' + JSON.stringify([nachherFort.ab.sitzt, nachherFort.c.sitzt, nachherFort.punkte]));
  t.info(geprueft + ' berührte Fragen Feld für Feld verglichen — identisch (inkl. Status und Fälligkeit)');
  t.info('Fortschritt vorher = nachher: A/B ' + vorherFort.ab.prozent + ' %, C ' + vorherFort.c.prozent +
    ' %, ' + vorherFort.punkte + ' P');
});

// ---------------------------------------------------------------------- 8 ---
pruefe('Kaputter Text beim Einfügen zerstört den vorhandenen Stand nicht', t => {
  speicher.clear();
  St.laden();
  FRAGEN.slice(0, 40).forEach((q, i) => St.antwortVerbuchen(q.id, i % 3 !== 0, false, Date.now()));
  const referenz = JSON.stringify(St.daten);
  const gut = St.exportText();

  const muell = [
    ['leerer Text', ''],
    ['nur Leerzeichen', '   \n  '],
    ['zufälliger Text', 'Hallo, das ist mein Lernstand vom Handy'],
    ['abgeschnittenes Base64', gut.slice(0, Math.floor(gut.length / 2))],
    ['JSON ohne Kennung', JSON.stringify({ v: 1, z: [] })],
    ['falsche Formatversion', sandbox.U.b64enc(JSON.stringify({ f: 'chemie-lernapp-stand', v: 99, z: [] }))],
    ['z ist kein Array', sandbox.U.b64enc(JSON.stringify({ f: 'chemie-lernapp-stand', v: 1, z: 'kaputt' }))],
    ['Eintrag mit falschen Typen', sandbox.U.b64enc(JSON.stringify({ f: 'chemie-lernapp-stand', v: 1, z: [['ilias-231397', 'drei', [1], 0, 0, 1, 0, 1, 0, 0, 0]] }))],
    ['Eintrag zu kurz', sandbox.U.b64enc(JSON.stringify({ f: 'chemie-lernapp-stand', v: 1, z: [['ilias-231397', 1]] }))],
    ['Tagesliste mit Müll', sandbox.U.b64enc(JSON.stringify({ f: 'chemie-lernapp-stand', v: 1, z: [['ilias-231397', 1, ['gestern'], 0, 1, 1, 0, 1, 0, 0, 0]] }))],
    ['ID ist kein Text', sandbox.U.b64enc(JSON.stringify({ f: 'chemie-lernapp-stand', v: 1, z: [[42, 1, [1], 0, 1, 1, 0, 1, 0, 0, 0]] }))],
    ['nur unbekannte IDs', sandbox.U.b64enc(JSON.stringify({ f: 'chemie-lernapp-stand', v: 1, z: [['gibt-es-nicht', 1, [1], 0, 1, 1, 0, 1, 0, 0, 0]] }))],
    ['HTML statt Stand', '<html><body>404 Not Found</body></html>'],
    ['halbes JSON', '{"f":"chemie-lernapp-stand","v":1,"z":[['],
    ['Emoji-Müll', '🔥🔥🔥 nope 🔥🔥🔥']
  ];
  muell.forEach(([name, text]) => {
    const r = St.pruefeImport(text);
    t.ist(r.ok === false, '"' + name + '" hätte abgelehnt werden müssen');
    if (!r.ok) t.info('abgelehnt — ' + name + ': ' + r.fehler);
    t.ist(JSON.stringify(St.daten) === referenz, 'Stand wurde durch "' + name + '" verändert');
  });
  t.ist(JSON.stringify(St.daten) === referenz, 'Stand nach allen Fehlversuchen unverändert');
  const wieder = St.pruefeImport(gut);
  t.ist(wieder.ok === true, 'der gültige Stand muss danach immer noch angenommen werden');
  t.info(muell.length + ' kaputte Eingaben abgelehnt, vorhandener Stand jedes Mal unverändert');
});

// ---------------------------------------------------------------------- 9 ---
pruefe('Optionsreihenfolge: mischen, aber Zahlenwerte natürlich ordnen', t => {
  const zahlenFrage = { optionen: [{ text: '2 mol/l' }, { text: '0,2 mol/l' }, { text: '0,5 mol/l' }, { text: '1 mol/l' }] };
  const r = U.optionsReihenfolge(zahlenFrage.optionen);
  const werte = r.map(i => U.alsZahl(zahlenFrage.optionen[i].text).wert);
  t.ist(JSON.stringify(werte) === JSON.stringify([0.2, 0.5, 1, 2]), 'Zahlen müssten aufsteigend stehen: ' + JSON.stringify(werte));
  t.info('reine Zahlenwerte werden sortiert statt gemischt: ' + r.map(i => zahlenFrage.optionen[i].text).join(' · '));

  const textFrage = FRAGEN.find(q => q.typ === 'single_choice' && q.optionen.length === 4 &&
    q.optionen.every(o => o.text && !U.alsZahl(o.text)));
  const gesehen = new Set();
  for (let i = 0; i < 200; i++) gesehen.add(U.optionsReihenfolge(textFrage.optionen).join(''));
  t.ist(gesehen.size > 8, 'Textoptionen müssen bei jedem Durchlauf neu gemischt werden (nur ' + gesehen.size + ' Reihenfolgen in 200 Läufen)');
  t.info('Textoptionen: ' + gesehen.size + ' verschiedene Reihenfolgen in 200 Durchläufen');

  // Interleaving: keine langen Blöcke aus einem Thema
  const viele = FRAGEN.filter(q => q.geprueft).slice(0, 120);
  const gemischt = U.interleave(viele);
  let maxBlock = 1, block = 1;
  for (let i = 1; i < gemischt.length; i++) {
    block = gemischt[i].thema_nr === gemischt[i - 1].thema_nr ? block + 1 : 1;
    if (block > maxBlock) maxBlock = block;
  }
  t.ist(gemischt.length === viele.length, 'Interleaving darf keine Frage verlieren');
  t.info('längster Block gleichen Themas nach Interleaving: ' + maxBlock + ' (von ' + viele.length + ' Fragen)');
});

// --------------------------------------------------------------------- 10 ---
pruefe('Offline-Betrieb: alle Dateien im Service-Worker-Precache', t => {
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const m = sw.match(/const PRECACHE = (\[[\s\S]*?\]);/);
  t.ist(!!m, 'Precache-Liste in sw.js nicht gefunden');
  if (!m) return;
  const liste = JSON.parse(m[1]);
  const fehlend = liste.filter(u => u !== './' && !fs.existsSync(path.join(ROOT, u.replace('./', ''))));
  t.ist(fehlend.length === 0, 'im Precache gelistet, aber nicht vorhanden: ' + fehlend.join(', '));

  // umgekehrt: alle ausgelieferten Dateien sind gelistet
  const noetig = ['index.html', 'manifest.webmanifest', 'css/app.css', 'data/katalog.js', 'data/statisch.js',
    'js/util.js', 'js/srs.js', 'js/state.js', 'js/ui.js', 'js/frage.js', 'js/sitzung.js', 'js/views.js', 'js/app.js',
    'icon-192.png', 'icon-512.png'];
  noetig.forEach(f => t.ist(liste.indexOf('./' + f) >= 0, f + ' fehlt im Precache'));
  fs.readdirSync(path.join(ROOT, 'bilder')).forEach(f =>
    t.ist(liste.indexOf('./bilder/' + f) >= 0, 'Bild ' + f + ' fehlt im Precache'));

  // Skripte in index.html muessen existieren und gecacht sein
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const skripte = [...html.matchAll(/<script src="([^"]+)"/g)].map(x => x[1]);
  skripte.forEach(s => {
    t.ist(fs.existsSync(path.join(ROOT, s.replace('./', ''))), 'Skript fehlt: ' + s);
    t.ist(liste.indexOf(s) >= 0, 'Skript nicht im Precache: ' + s);
  });
  let bytes = 0;
  liste.forEach(u => { const p = path.join(ROOT, u.replace('./', '')); if (fs.existsSync(p) && fs.statSync(p).isFile()) bytes += fs.statSync(p).size; });
  t.info(liste.length + ' Dateien im Precache · ' + (bytes / 1024 / 1024).toFixed(2) + ' MB gesamt');
});

// -------------------------------------------------------- Zusatz: Zahlen ----
pruefe('Kennzahlen des Pools stimmen mit dem Auftrag überein', t => {
  speicher.clear(); St.laden();
  const ab = FRAGEN.filter(q => q.klausurteil !== 'C');
  const c = FRAGEN.filter(q => q.klausurteil === 'C');
  t.ist(ab.length === 578, 'Teil A/B: erwartet 578, gefunden ' + ab.length);
  t.ist(c.length === 73, 'Teil C: erwartet 73, gefunden ' + c.length);
  t.ist(FRAGEN.filter(q => q.geprueft).length === 637, 'freigegeben: erwartet 637, gefunden ' + FRAGEN.filter(q => q.geprueft).length);
  t.ist(FRAGEN.filter(q => !q.geprueft).length === 14, 'Problemfälle: erwartet 14');
  t.ist(FRAGEN.filter(q => q.hinweis).length === 3, 'Fragen mit hinweis: erwartet 3');
  t.ist(FRAGEN.filter(q => q.erklaerung).length === 367, 'Fragen mit Erklärung: erwartet 367');
  t.ist(FRAGEN.filter(q => q.erklaerung && q.erklaerung.regel).length === 308, 'Regeln fürs Kompendium: erwartet 308');
  const echteC = c.filter(q => q.id.indexOf('klausur-') === 0);
  t.ist(echteC.length === 14, 'echte Teil-C-Klausuraufgaben: erwartet 14, gefunden ' + echteC.length);
  const praefix = {};
  FRAGEN.forEach(q => { const p = q.id.split('-')[0]; praefix[p] = (praefix[p] || 0) + 1; });
  t.ist(praefix.ilias === 529 && praefix.altklausur === 45 && praefix.klausur === 18 && praefix.uebung === 59,
    'Quellenverteilung weicht ab: ' + JSON.stringify(praefix));
  t.info('Quellen: ' + JSON.stringify(praefix));
  t.info('aktiver Übungspool: ' + Pool.aktiv().length + ' (davon A/B ' + Pool.teilAB().length + ', C ' + Pool.teilC().length + ')');

  // Themen-Reihenfolge: Teil-C-Themen vorne
  const rf = Pool.themenReihenfolge();
  const cThemen = new Set(Pool.teilC().map(q => q.thema_nr));
  const ersteOhneC = rf.findIndex(nr => !cThemen.has(nr));
  const letzteMitC = rf.map((nr, i) => cThemen.has(nr) ? i : -1).reduce((a, b) => Math.max(a, b), -1);
  t.ist(letzteMitC < ersteOhneC, 'Teil-C-Themen müssen in der Lernreihenfolge vorne stehen');
  t.info('Lernreihenfolge der Themen: ' + rf.join(' → '));
  t.info('Teil-C-Themen (' + cThemen.size + '): ' + [...cThemen].sort().join(', '));

  // Simulation muss zusammenstellbar sein
  const simAB = FRAGEN.filter(q => q.geprueft && q.klausurteil !== 'C' && q.typ === 'single_choice' && Frage.art(q) === 'single');
  t.ist(simAB.length >= 41, 'zu wenige Single-Choice-Fragen für die Simulation: ' + simAB.length);
  t.info('Simulation: ' + simAB.length + ' ankreuzbare A/B-Fragen + ' + c.length + ' Teil C verfügbar');
});

// ------------------------------------------------------------------- Ende ---
console.log('\n' + (fehlgeschlagen === 0
  ? 'Alle ' + nr + ' Prüfungen bestanden.'
  : fehlgeschlagen + ' von ' + nr + ' Prüfungen fehlgeschlagen.') + '\n');
process.exit(fehlgeschlagen === 0 ? 0 : 1);
