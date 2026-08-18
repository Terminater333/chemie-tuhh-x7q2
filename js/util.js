/* Kleinkram, den alles andere braucht. Keine Abhaengigkeiten. */
(function (global) {
  'use strict';

  var U = {};

  // ------------------------------------------------------------- Konstanten --
  // Klausur: Montag, 24.08.2026, 14:00 Ortszeit.
  U.KLAUSUR = new Date(2026, 7, 24, 14, 0, 0, 0);
  // Spaetester Faelligkeitszeitpunkt: Sonntagabend vor der Klausur.
  // Kein Intervall darf darueber hinausgehen (Auftrag Abschnitt 4).
  U.MAX_FAELLIG = new Date(2026, 7, 23, 20, 0, 0, 0);
  // Ab hier keine neuen Fragen mehr, nur noch Wiederholung + Simulation
  // (die letzten 1,5 Tage).
  U.KEINE_NEUEN_AB = new Date(U.KLAUSUR.getTime() - 1.5 * 24 * 3600 * 1000);

  U.MIN = 60 * 1000;
  U.STUNDE = 60 * U.MIN;
  U.TAG = 24 * U.STUNDE;

  // ------------------------------------------------------------------ Zeit --
  /** Kalendertag als 'YYYY-MM-DD' in Ortszeit. */
  U.tagKey = function (ts) {
    var d = ts == null ? new Date() : new Date(ts);
    return d.getFullYear() + '-' +
      String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0');
  };

  U.tagStart = function (ts) {
    var d = new Date(ts == null ? Date.now() : ts);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  };

  /** Ganze Kalendertage von a bis b (b - a), unabhaengig von der Uhrzeit. */
  U.tageZwischen = function (a, b) {
    return Math.round((U.tagStart(b) - U.tagStart(a)) / U.TAG);
  };

  U.WOCHENTAGE = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];

  U.datumLang = function (ts) {
    var d = new Date(ts);
    return U.WOCHENTAGE[d.getDay()] + ' ' +
      String(d.getDate()).padStart(2, '0') + '.' +
      String(d.getMonth() + 1).padStart(2, '0') + '.';
  };

  U.datumKurz = function (ts) {
    var d = new Date(ts);
    return String(d.getDate()).padStart(2, '0') + '.' +
      String(d.getMonth() + 1).padStart(2, '0') + '.';
  };

  U.uhrzeit = function (ts) {
    var d = new Date(ts);
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  };

  U.datumZeit = function (ts) {
    return U.datumKurz(ts) + ' ' + U.uhrzeit(ts);
  };

  /** '10 Min', '4 Std', '2 Tage' - relativ zu jetzt, fuer Faelligkeiten. */
  U.relativ = function (ts, jetzt) {
    jetzt = jetzt == null ? Date.now() : jetzt;
    var d = ts - jetzt;
    var vorbei = d < 0;
    d = Math.abs(d);
    var s;
    if (d < 90 * U.MIN) s = Math.max(1, Math.round(d / U.MIN)) + ' Min';
    else if (d < 36 * U.STUNDE) s = Math.round(d / U.STUNDE) + ' Std';
    else s = Math.round(d / U.TAG) + ' Tage';
    return vorbei ? 'seit ' + s : 'in ' + s;
  };

  U.dauerMMSS = function (ms) {
    var s = Math.max(0, Math.round(ms / 1000));
    var m = Math.floor(s / 60);
    return String(m).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  };

  // ------------------------------------------------------------- Zufall/Mix --
  U.mischen = function (arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  };

  /**
   * Interleaving: gleiche Themen auseinanderziehen.
   * Verteilt die Fragen reihum ueber die vorkommenden Themen, damit nicht
   * 30 Fragen zu einem Thema am Stueck kommen (Auftrag Abschnitt 4).
   */
  U.interleave = function (fragen) {
    var eimer = {};
    var reihenfolge = [];
    fragen.forEach(function (q) {
      var k = q.thema_nr || '??';
      if (!eimer[k]) { eimer[k] = []; reihenfolge.push(k); }
      eimer[k].push(q);
    });
    reihenfolge.forEach(function (k) { eimer[k] = U.mischen(eimer[k]); });
    reihenfolge = U.mischen(reihenfolge);

    var raus = [];
    var letztes = null;
    while (raus.length < fragen.length) {
      // Immer aus dem groessten Eimer ziehen, der nicht der zuletzt benutzte ist.
      var kandidaten = reihenfolge.filter(function (k) { return eimer[k].length > 0; });
      if (!kandidaten.length) break;
      kandidaten.sort(function (a, b) { return eimer[b].length - eimer[a].length; });
      var wahl = kandidaten[0];
      if (wahl === letztes && kandidaten.length > 1) wahl = kandidaten[1];
      raus.push(eimer[wahl].shift());
      letztes = wahl;
    }
    return raus;
  };

  // ------------------------------------------------- Antwortoptionen mischen --
  var ZAHL_RE = /^[+-]?\d{1,3}(?:[. ' ]\d{3})*(?:[.,]\d+)?$/;
  var EINHEITEN = ['mol/l', 'mol/L', 'g/mol', 'kJ/mol', 'J/mol', 'ml', 'mL', 'l', 'L',
    'mg', 'kg', 'g', 'mol', '%', '°C', 'K', 'u', 'pm', 'nm', 'bar', 'Pa', 'V', 'M', 'molar'];

  /** Versucht, einen Optionstext als reinen Zahlenwert zu lesen. */
  U.alsZahl = function (text) {
    var s = String(text == null ? '' : text).trim();
    if (!s) return null;
    // Zehnerpotenzen mit hochgestellten Ziffern: 10⁻⁴ , 1,5 · 10⁻³ mol/l
    var hoch = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-', '⁺': '+' };
    s = s.replace(/\s*[·×x*]\s*10\s*\^?\s*([⁻⁺]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, function (_, e) {
      var ex = e.split('').map(function (c) { return hoch[c] != null ? hoch[c] : c; }).join('');
      return 'e' + ex;
    });
    s = s.replace(/^10\s*\^?\s*([⁻⁺]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+)$/, function (_, e) {
      var ex = e.split('').map(function (c) { return hoch[c] != null ? hoch[c] : c; }).join('');
      return '1e' + ex;
    });
    // Einheit abschneiden
    var einheit = '';
    for (var i = 0; i < EINHEITEN.length; i++) {
      var u = EINHEITEN[i];
      if (s.length > u.length && s.slice(-u.length) === u) {
        var rest = s.slice(0, -u.length).trim();
        if (rest) { s = rest; einheit = u; break; }
      }
    }
    var m = s.match(/^([+-]?\d+(?:[.,]\d+)?)(?:e([+-]?\d+))?$/);
    if (!m) {
      if (!ZAHL_RE.test(s)) return null;
      m = [null, s.replace(/[ ' ]/g, ''), null];
    }
    var basis = parseFloat(String(m[1]).replace(',', '.'));
    if (!isFinite(basis)) return null;
    var wert = m[2] ? basis * Math.pow(10, parseInt(m[2], 10)) : basis;
    return { wert: wert, einheit: einheit };
  };

  /**
   * Optionsreihenfolge fuer einen Durchlauf.
   * Standard: mischen (sonst lernt man Positionen statt Inhalte).
   * Ausnahme: reine Zahlenwerte - die haben eine natuerliche Ordnung und
   * werden aufsteigend sortiert (Auftrag Abschnitt 4).
   */
  U.optionsReihenfolge = function (optionen) {
    var idx = optionen.map(function (_, i) { return i; });
    var zahlen = optionen.map(function (o) { return o.ist_bild ? null : U.alsZahl(o.text); });
    var alleZahlen = zahlen.length > 1 && zahlen.every(function (z) { return z !== null; });
    if (alleZahlen) {
      var einheiten = {};
      zahlen.forEach(function (z) { einheiten[z.einheit] = 1; });
      // nur sortieren, wenn alle dieselbe (oder keine) Einheit tragen
      if (Object.keys(einheiten).length === 1) {
        return idx.slice().sort(function (a, b) { return zahlen[a].wert - zahlen[b].wert; });
      }
    }
    return U.mischen(idx);
  };

  // --------------------------------------------------------------- Text/DOM --
  U.esc = function (s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };

  /** Sehr kleines Markdown: **fett**, *kursiv*, `code`. Alles andere escaped. */
  U.md = function (s) {
    return U.esc(s)
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/`([^`]+)`/g, '<code>$1</code>');
  };

  U.el = function (tag, klasse, inhalt) {
    var e = document.createElement(tag);
    if (klasse) e.className = klasse;
    if (inhalt != null) e.innerHTML = inhalt;
    return e;
  };

  /** Normalisierung fuer den Lueckentext-Abgleich. */
  U.normText = function (s) {
    return String(s == null ? '' : s)
      .toLowerCase()
      .replace(/[−–—]/g, '-')
      .replace(/\s+/g, ' ')
      .replace(/[.,;:!?]+$/, '')
      .trim();
  };

  U.textStimmt = function (eingabe, loesung) {
    var a = U.normText(eingabe), b = U.normText(loesung);
    if (!a) return false;
    if (a === b) return true;
    // Zahlen: 0,5 == 0.5 == .5
    var za = parseFloat(a.replace(',', '.'));
    var zb = parseFloat(b.replace(',', '.'));
    var aIstZahl = /^[+-]?[\d.,]+$/.test(a), bIstZahl = /^[+-]?[\d.,]+$/.test(b);
    if (aIstZahl && bIstZahl && isFinite(za) && isFinite(zb)) {
      return Math.abs(za - zb) < 1e-9;
    }
    // Leerzeichen/Bindestriche egal
    var sa = a.replace(/[\s-]/g, ''), sb = b.replace(/[\s-]/g, '');
    return sa === sb;
  };

  // ---------------------------------------------------------------- Base64 --
  U.b64enc = function (s) {
    var bytes = new TextEncoder().encode(s);
    var bin = '';
    var CH = 0x8000;
    for (var i = 0; i < bytes.length; i += CH) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
    }
    return btoa(bin);
  };

  U.b64dec = function (b64) {
    var bin = atob(String(b64).replace(/\s+/g, ''));
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  };

  /**
   * Bildpfad aufloesen. In der Einzeldatei-Fassung stehen die Bilder als
   * Data-URL in window.BILDER, sonst liegen sie als Dateien unter bilder/.
   */
  U.bildQuelle = function (pfad) {
    if (global.BILDER && global.BILDER[pfad]) return global.BILDER[pfad];
    return pfad;
  };

  U.prozent = function (a, b) { return b > 0 ? Math.round(a / b * 100) : 0; };

  U.balken = function (p, breite) {
    breite = breite || 20;
    var voll = Math.round(p / 100 * breite);
    return '▓'.repeat(Math.max(0, voll)) + '░'.repeat(Math.max(0, breite - voll));
  };

  U.ampel = function (p) { return p < 40 ? 'rot' : (p <= 75 ? 'gelb' : 'gruen'); };

  global.U = U;
})(window);
