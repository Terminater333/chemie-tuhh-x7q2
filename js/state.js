/**
 * Lernstand: laden, speichern, exportieren, importieren.
 *
 * Grundsatz: Ein unbekanntes oder kaputtes Format darf NIEMALS den
 * vorhandenen Stand zerstoeren. Import laeuft deshalb immer ueber
 * pruefeImport() -> Vorschau -> uebernehmeImport().
 */
(function (global) {
  'use strict';

  var U = global.U, SRS = global.SRS;
  var St = {};

  var KEY = 'chemie_lernapp_stand_v1';
  var KEY_BACKUP = 'chemie_lernapp_backup_v1';
  var BACKUP_ALLE = 50;                 // alle 50 Antworten ein Backup
  var BASIS = new Date(2026, 0, 1, 0, 0, 0, 0).getTime();  // Nullpunkt fuer kompakte Datumswerte
  var FORMAT = 'chemie-lernapp-stand';
  var FORMAT_V = 1;

  St.daten = null;

  function frisch() {
    return {
      v: 1,
      erstellt: Date.now(),
      katalog: (global.KATALOG && global.KATALOG.version) || '?',
      antwortenGesamt: 0,
      einstellungen: { hell: false, nurIlias: false },
      fragen: {},          // id -> Zustand
      sitzung: null,       // laufende Sitzung, damit sie fortgesetzt werden kann
      tagesplan: {}        // 'YYYY-MM-DD' -> {neu: n} (wie viele neue schon gezogen)
    };
  }

  // ------------------------------------------------------------ Laden/Speichern
  St.laden = function () {
    var roh = null;
    try { roh = localStorage.getItem(KEY); } catch (e) { /* privater Modus */ }
    if (roh) {
      try {
        var d = JSON.parse(roh);
        if (d && typeof d === 'object' && d.fragen) { St.daten = ergaenze(d); return St.daten; }
      } catch (e) {
        console.error('Stand nicht lesbar:', e);
        St.defektBeimLaden = true;
      }
    }
    St.daten = frisch();
    return St.daten;
  };

  function ergaenze(d) {
    var leer = frisch();
    for (var k in leer) if (d[k] === undefined) d[k] = leer[k];
    if (!d.einstellungen) d.einstellungen = leer.einstellungen;
    if (!d.tagesplan) d.tagesplan = {};
    return d;
  }

  St.speichern = function () {
    if (!St.daten) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(St.daten));
    } catch (e) {
      console.error('Speichern fehlgeschlagen:', e);
      St.speicherFehler = true;
    }
  };

  St.backupSchreiben = function () {
    try { localStorage.setItem(KEY_BACKUP, JSON.stringify(St.daten)); } catch (e) { /* egal */ }
  };

  St.backupVorhanden = function () {
    try {
      var b = localStorage.getItem(KEY_BACKUP);
      if (!b) return null;
      var d = JSON.parse(b);
      if (!d || !d.fragen) return null;
      return { erstellt: d.erstellt, fragen: Object.keys(d.fragen).length, daten: d };
    } catch (e) { return null; }
  };

  St.backupZurueckspielen = function () {
    var b = St.backupVorhanden();
    if (!b) return false;
    St.daten = ergaenze(b.daten);
    St.speichern();
    return true;
  };

  // ------------------------------------------------------------------ Zugriff
  St.zustand = function (id) {
    var z = St.daten.fragen[id];
    if (!z) { z = SRS.leer(); St.daten.fragen[id] = z; }
    if (!z.verlauf) z.verlauf = [];
    if (!z.tage) z.tage = [];
    return z;
  };

  /** Nur lesen - legt nichts an (fuer Statistik ueber 651 Fragen). */
  St.zustandLesen = function (id) {
    return St.daten.fragen[id] || null;
  };

  St.antwortVerbuchen = function (id, ok, geraten, jetzt) {
    var z = St.zustand(id);
    SRS.antwort(z, ok, geraten, jetzt);
    St.daten.antwortenGesamt = (St.daten.antwortenGesamt || 0) + 1;
    St.speichern();
    if (St.daten.antwortenGesamt % BACKUP_ALLE === 0) St.backupSchreiben();
    return z;
  };

  St.zuruecksetzen = function (id) {
    St.daten.fragen[id] = SRS.leer();
    St.speichern();
  };

  St.ignorieren = function (id, an) {
    var z = St.zustand(id);
    z.ignoriert = !!an;
    St.speichern();
  };

  St.allesZuruecksetzen = function () {
    St.backupSchreiben();
    var e = St.daten.einstellungen;
    St.daten = frisch();
    St.daten.einstellungen = e;
    St.speichern();
  };

  // ------------------------------------------------------------------ Export
  // Kompaktes Array je Frage:
  // [id, k, [tag-offsets], faellig-in-Minuten, stufe, letzteOk, fehler, versuche, geraten, ignoriert]
  function tagOffset(tagKey) {
    var t = tagKey.split('-');
    var d = new Date(+t[0], +t[1] - 1, +t[2], 0, 0, 0, 0).getTime();
    return Math.round((d - BASIS) / U.TAG);
  }
  function offsetTag(off) {
    var d = new Date(BASIS + off * U.TAG);
    return U.tagKey(d.getTime());
  }

  St.exportObjekt = function () {
    var z = [];
    var ids = Object.keys(St.daten.fragen);
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i], s = St.daten.fragen[id];
      if (!s) continue;
      if (s.versuche === 0 && !s.ignoriert) continue;   // unberuehrt -> weglassen
      z.push([
        id,
        s.k | 0,
        (s.tage || []).map(tagOffset),
        Math.round(((s.faellig || 0) - BASIS) / U.MIN),
        s.stufe | 0,
        s.letzteOk === null ? -1 : (s.letzteOk ? 1 : 0),
        s.fehler | 0,
        s.versuche | 0,
        s.geraten | 0,
        s.ignoriert ? 1 : 0,
        s.wackelig ? 1 : 0,
        Math.round(((s.erst || 0) - BASIS) / U.MIN)
      ]);
    }
    return {
      f: FORMAT,
      v: FORMAT_V,
      erstellt: new Date().toISOString(),
      katalog: (global.KATALOG && global.KATALOG.version) || '?',
      basis: '2026-01-01',
      antworten: St.daten.antwortenGesamt || 0,
      n: z.length,
      z: z
    };
  };

  St.exportText = function () {
    return U.b64enc(JSON.stringify(St.exportObjekt()));
  };

  // ------------------------------------------------------------------ Import
  /**
   * Prueft einen eingefuegten Text, ohne irgendetwas zu veraendern.
   * Rueckgabe: {ok:true, obj, bericht:{...}} oder {ok:false, fehler:'...'}
   */
  St.pruefeImport = function (text) {
    var roh = String(text == null ? '' : text).trim();
    if (!roh) return { ok: false, fehler: 'Das Feld ist leer.' };

    var json = null;
    // Erst Base64, sonst direkt als JSON (falls jemand das Klartext-JSON einfuegt).
    try {
      json = U.b64dec(roh);
    } catch (e) {
      json = null;
    }
    var obj = null;
    if (json) { try { obj = JSON.parse(json); } catch (e) { obj = null; } }
    if (!obj) { try { obj = JSON.parse(roh); } catch (e) { obj = null; } }
    if (!obj || typeof obj !== 'object') {
      return { ok: false, fehler: 'Der Text ist weder gültiges Base64 noch gültiges JSON. Vermutlich beim Kopieren abgeschnitten.' };
    }
    if (obj.f !== FORMAT) {
      return { ok: false, fehler: 'Kein Lernstand dieser App (Kennung fehlt oder falsch).' };
    }
    if (obj.v !== FORMAT_V) {
      return { ok: false, fehler: 'Unbekannte Formatversion ' + obj.v + '. Diese App kennt Version ' + FORMAT_V + '.' };
    }
    if (!Array.isArray(obj.z)) {
      return { ok: false, fehler: 'Die Fragenliste fehlt oder ist beschädigt.' };
    }

    var bekannt = {};
    (global.KATALOG.fragen || []).forEach(function (q) { bekannt[q.id] = 1; });

    var sitzt = 0, unbekannt = 0, gueltig = 0, kaputt = 0;
    for (var i = 0; i < obj.z.length; i++) {
      var r = obj.z[i];
      if (!Array.isArray(r) || r.length < 11 || typeof r[0] !== 'string' || !Array.isArray(r[2])) { kaputt++; continue; }
      for (var j = 1; j < 11; j++) {
        if (j === 2) continue;
        if (typeof r[j] !== 'number' || !isFinite(r[j])) { kaputt++; r = null; break; }
      }
      if (!r) continue;
      if (r[2].some(function (x) { return typeof x !== 'number' || !isFinite(x); })) { kaputt++; continue; }
      if (!bekannt[r[0]]) { unbekannt++; continue; }
      gueltig++;
      if (r[1] >= 3 && r[2].length >= 3 && !r[10]) sitzt++;
    }
    if (kaputt > 0) {
      return { ok: false, fehler: kaputt + ' Einträge sind beschädigt. Import abgebrochen, dein Stand bleibt unverändert.' };
    }
    if (gueltig === 0) {
      return { ok: false, fehler: 'Kein einziger Eintrag passt zu diesem Fragenkatalog. Import abgebrochen.' };
    }

    var gesamt = (global.KATALOG.fragen || []).filter(function (q) { return q.geprueft; }).length;
    return {
      ok: true,
      obj: obj,
      bericht: {
        datum: obj.erstellt,
        gueltig: gueltig,
        unbekannt: unbekannt,
        sitzt: sitzt,
        prozent: U.prozent(sitzt, gesamt),
        katalogPasst: obj.katalog === ((global.KATALOG && global.KATALOG.version) || '?')
      }
    };
  };

  /** Erst nach bestaetigter Vorschau aufrufen. Legt vorher ein Backup an. */
  St.uebernehmeImport = function (obj) {
    St.backupSchreiben();
    var neu = frisch();
    neu.einstellungen = St.daten.einstellungen;
    neu.antwortenGesamt = obj.antworten || 0;
    neu.erstellt = Date.parse(obj.erstellt) || Date.now();

    var bekannt = {};
    (global.KATALOG.fragen || []).forEach(function (q) { bekannt[q.id] = 1; });

    for (var i = 0; i < obj.z.length; i++) {
      var r = obj.z[i];
      if (!bekannt[r[0]]) continue;
      var z = SRS.leer();
      z.k = r[1] | 0;
      z.tage = r[2].map(offsetTag);
      z.faellig = BASIS + r[3] * U.MIN;
      z.stufe = r[4] | 0;
      z.letzteOk = r[5] === -1 ? null : (r[5] === 1);
      z.fehler = r[6] | 0;
      z.versuche = r[7] | 0;
      z.geraten = r[8] | 0;
      z.ignoriert = !!r[9];
      z.wackelig = !!r[10];
      z.erst = (typeof r[11] === 'number' && isFinite(r[11])) ? BASIS + r[11] * U.MIN : 0;
      neu.fragen[r[0]] = z;
    }
    St.daten = neu;
    St.speichern();
    return true;
  };

  // -------------------------------------------------------------- Einstellungen
  St.einstellung = function (name, wert) {
    if (wert === undefined) return St.daten.einstellungen[name];
    St.daten.einstellungen[name] = wert;
    St.speichern();
  };

  // ------------------------------------------------------------ Sitzung merken
  St.sitzungSpeichern = function (s) { St.daten.sitzung = s; St.speichern(); };
  St.sitzungLesen = function () { return St.daten.sitzung; };
  St.sitzungLoeschen = function () { St.daten.sitzung = null; St.speichern(); };

  /**
   * Wie viele bis dahin ungesehene Fragen heute schon dran waren.
   * Wird aus den Daten abgeleitet, nicht mitgezaehlt - eine abgebrochene
   * Sitzung darf das Tagessoll nicht aufbrauchen.
   */
  St.neueHeute = function () {
    var heute = U.tagKey();
    var n = 0;
    for (var id in St.daten.fragen) {
      var z = St.daten.fragen[id];
      if (!z || !z.versuche) continue;
      var erst = z.erst || (z.verlauf && z.verlauf.length ? z.verlauf[0].t : 0);
      if (erst && U.tagKey(erst) === heute) n++;
    }
    return n;
  };

  global.St = St;
})(typeof window !== 'undefined' ? window : global);
