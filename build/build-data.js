/**
 * Baut aus dem gelieferten Paket die eingebetteten Datendateien der App.
 * Nichts am Inhalt wird verändert - nur verpackt.
 *
 *   node build/build-data.js
 */
const fs = require('fs');
const path = require('path');

const SRC = path.resolve(__dirname, '..', '..', 'chemie_lernapp_paket_1');
const OUT = path.resolve(__dirname, '..');

function log(...a) { console.log(...a); }

// ---------------------------------------------------------------- Katalog ---
const katalog = JSON.parse(fs.readFileSync(path.join(SRC, 'fragenkatalog.json'), 'utf8'));
const fragen = katalog.fragen;
if (!Array.isArray(fragen)) throw new Error('fragenkatalog.json: Feld "fragen" fehlt');
log('Fragen gelesen:', fragen.length);

// Katalogversion = Fingerabdruck ueber IDs + Fragetexte. Wird beim Import geprueft.
const crypto = require('crypto');
const fingerprint = crypto.createHash('sha1')
  .update(fragen.map(q => q.id + '|' + q.frage).join('\n'), 'utf8')
  .digest('hex').slice(0, 12);
log('Katalog-Fingerabdruck:', fingerprint);

const katalogOut =
  '/* automatisch erzeugt aus fragenkatalog.json - nicht von Hand aendern */\n' +
  'window.KATALOG = ' + JSON.stringify({
    version: fingerprint,
    meta: katalog.meta,
    fragen: fragen
  }) + ';\n';

fs.mkdirSync(path.join(OUT, 'data'), { recursive: true });
fs.writeFileSync(path.join(OUT, 'data', 'katalog.js'), katalogOut, 'utf8');
log('geschrieben: data/katalog.js', (Buffer.byteLength(katalogOut) / 1024 / 1024).toFixed(2), 'MB');

// ---------------------------------------------------------------- Bilder ---
const bilderSrc = path.join(SRC, 'bilder');
const bilderOut = path.join(OUT, 'bilder');
fs.mkdirSync(bilderOut, { recursive: true });
const bildDateien = fs.readdirSync(bilderSrc).filter(f => f.toLowerCase().endsWith('.png'));
for (const f of bildDateien) fs.copyFileSync(path.join(bilderSrc, f), path.join(bilderOut, f));
log('Bilder kopiert:', bildDateien.length);

// Gegenprobe: jede Frage mit "bild" muss eine Datei haben
const bildFragen = fragen.filter(q => q.bild);
const fehlend = bildFragen.filter(q => !bildDateien.includes(path.basename(q.bild)));
if (fehlend.length) throw new Error('Bilddateien fehlen: ' + fehlend.map(q => q.bild).join(', '));
log('Bildzuordnung vollstaendig:', bildFragen.length, 'Fragen ->', bildDateien.length, 'Dateien');

// ------------------------------------------------- Dateiliste fuer den SW ---
// Wird in sw.js eingesetzt, damit wirklich alles offline vorliegt.
const precache = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/app.css',
  './data/katalog.js',
  './data/statisch.js',
  './js/util.js',
  './js/state.js',
  './js/srs.js',
  './js/ui.js',
  './js/frage.js',
  './js/sitzung.js',
  './js/views.js',
  './js/app.js',
  './icon-192.png',
  './icon-512.png'
].concat(bildDateien.map(f => './bilder/' + f));

// Cache-Version aus dem INHALT ALLER ausgelieferten Dateien.
// Wichtig: aendert sich irgendeine Datei, aendert sich der Cache-Name - sonst
// bekaeme ein Geraet, das die App schon offline hat, nie ein Update.
const hash = crypto.createHash('sha1');
for (const rel of precache.slice().sort()) {
  if (rel === './') continue;
  const datei = path.join(OUT, rel.replace('./', ''));
  if (!fs.existsSync(datei)) continue;
  hash.update(rel).update(fs.readFileSync(datei));
}
const cacheVersion = hash.digest('hex').slice(0, 12);
log('Cache-Version (alle Dateien):', cacheVersion);

const swSrc = fs.readFileSync(path.join(__dirname, 'sw.template.js'), 'utf8');
const sw = swSrc
  .replace('__VERSION__', cacheVersion)
  .replace('__PRECACHE__', JSON.stringify(precache, null, 2));
fs.writeFileSync(path.join(OUT, 'sw.js'), sw, 'utf8');
log('geschrieben: sw.js  (' + precache.length + ' Dateien im Precache)');

log('\nFertig.');
