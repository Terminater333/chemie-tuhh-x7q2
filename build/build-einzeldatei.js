/**
 * Baut die komplette App in EINE HTML-Datei: CSS, Skripte, Fragenkatalog und
 * alle 24 Bilder als Data-URL eingebettet.
 *
 *   node build/build-einzeldatei.js
 *
 * Ergebnis: chemie-lernapp.html — laesst sich per Messenger/Mail verschicken
 * und auf dem Handy direkt oeffnen. Kein Server, keine URL, kein Netz noetig.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const lies = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');

// ------------------------------------------------------- Bilder einbetten ---
const bilder = {};
for (const f of fs.readdirSync(path.join(ROOT, 'bilder'))) {
  if (!f.toLowerCase().endsWith('.png')) continue;
  bilder['bilder/' + f] = 'data:image/png;base64,' +
    fs.readFileSync(path.join(ROOT, 'bilder', f)).toString('base64');
}
console.log('Bilder eingebettet:', Object.keys(bilder).length);

// ----------------------------------------------------------- Skripte holen ---
const SKRIPTE = ['data/katalog.js', 'data/statisch.js', 'js/util.js', 'js/srs.js',
  'js/state.js', 'js/ui.js', 'js/frage.js', 'js/sitzung.js', 'js/views.js', 'js/app.js'];

let js = '';
for (const s of SKRIPTE) js += '\n/* ===== ' + s + ' ===== */\n' + lies(s) + '\n';

// Bild-Tabelle davorsetzen; frage.js liest sie ueber U.bildQuelle().
const bildTabelle = 'window.BILDER = ' + JSON.stringify(bilder) + ';\n';

// In der Einzeldatei gibt es keine Dateien daneben -> Service Worker abschalten
// und Bildpfade auf die Data-URLs umbiegen.
js = bildTabelle + js.replace(
  "if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {",
  "if (false) {"
);

// ------------------------------------------------------------ HTML bauen ---
let html = lies('index.html');
html = html
  .replace('<link rel="stylesheet" href="./css/app.css">', '<style>\n' + lies('css/app.css') + '\n</style>')
  .replace(/<link rel="manifest"[^>]*>\s*/, '')
  .replace(/<link rel="icon"[^>]*>\s*/, '')
  .replace(/<link rel="apple-touch-icon"[^>]*>\s*/, '')
  .replace(/\n\s*<script src="[^"]+"><\/script>/g, '')
  .replace('</body>', '<script>\n' + js + '\n</script>\n</body>');

// Icon als Data-URL, damit auch die Einzeldatei ein Symbol hat
const icon = fs.readFileSync(path.join(ROOT, 'icon-192.png')).toString('base64');
html = html.replace('</head>',
  '<link rel="icon" href="data:image/png;base64,' + icon + '">\n</head>');

const ziel = path.join(ROOT, 'chemie-lernapp.html');
fs.writeFileSync(ziel, html, 'utf8');
console.log('geschrieben: chemie-lernapp.html  ' + (Buffer.byteLength(html) / 1024 / 1024).toFixed(2) + ' MB');
