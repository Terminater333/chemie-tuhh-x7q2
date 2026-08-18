/**
 * Fragenpool, Statistik, Tagesplan und der Sitzungslauf.
 */
(function (global) {
  'use strict';

  var U = global.U, SRS = global.SRS, St = global.St;

  // =========================================================== Fragenpool ===
  var Pool = {};

  Pool.alle = function () { return global.KATALOG.fragen; };

  /** Standardpool: fachlich freigegeben und nicht vom Nutzer ignoriert. */
  Pool.aktiv = function () {
    return Pool.alle().filter(function (q) {
      if (!q.geprueft) return false;
      var z = St.zustandLesen(q.id);
      return !(z && z.ignoriert);
    });
  };

  Pool.teilAB = function () { return Pool.aktiv().filter(function (q) { return q.klausurteil !== 'C'; }); };
  Pool.teilC = function () { return Pool.aktiv().filter(function (q) { return q.klausurteil === 'C'; }); };
  Pool.problemfaelle = function () { return Pool.alle().filter(function (q) { return !q.geprueft; }); };

  Pool.themen = function () {
    var m = {};
    Pool.alle().forEach(function (q) {
      if (!m[q.thema_nr]) m[q.thema_nr] = { nr: q.thema_nr, name: q.thema, fragen: [] };
      m[q.thema_nr].fragen.push(q);
    });
    return Object.keys(m).sort().map(function (k) { return m[k]; });
  };

  /** Themen in Lernreihenfolge: Teil-C-Themen zuerst, dann nach Leitfaden-Stufe. */
  Pool.themenReihenfolge = function () {
    var prio = global.STATISCH.themenPrio;
    var hatC = {};
    Pool.teilC().forEach(function (q) { hatC[q.thema_nr] = 1; });
    var nrs = Pool.themen().map(function (t) { return t.nr; });
    return nrs.slice().sort(function (a, b) {
      var ca = hatC[a] ? 0 : 1, cb = hatC[b] ? 0 : 1;
      if (ca !== cb) return ca - cb;
      var ia = prio.indexOf(a), ib = prio.indexOf(b);
      if (ia < 0) ia = 999; if (ib < 0) ib = 999;
      if (ia !== ib) return ia - ib;
      return a < b ? -1 : 1;
    });
  };

  Pool.nachId = function (id) {
    if (!Pool._idx) {
      Pool._idx = {};
      Pool.alle().forEach(function (q) { Pool._idx[q.id] = q; });
    }
    return Pool._idx[id];
  };

  /** Freies Ueben: Filter frei kombinierbar. */
  Pool.filtern = function (f) {
    f = f || {};
    return Pool.alle().filter(function (q) {
      if (!f.problemfaelle && !q.geprueft) return false;
      if (f.problemfaelle && q.geprueft) return false;
      var z = St.zustandLesen(q.id);
      if (!f.mitIgnorierten && z && z.ignoriert) return false;
      if (f.teil === 'AB' && q.klausurteil === 'C') return false;
      if (f.teil === 'C' && q.klausurteil !== 'C') return false;
      if (f.thema && q.thema_nr !== f.thema) return false;
      if (f.bereich && q.bereich !== f.bereich) return false;
      if (f.quelle && String(q.id).split('-')[0] !== f.quelle) return false;
      if (f.status && f.status !== 'alle') {
        var s = SRS.status(z);
        if (f.status === 'offen') { if (s === 'sitzt') return false; }
        else if (s !== f.status) return false;
      }
      if (f.suche) {
        var n = f.suche.toLowerCase();
        var heu = (q.frage + ' ' + q.optionen.map(function (o) { return o.text || ''; }).join(' ') +
          ' ' + (q.loesung_text || '') + ' ' + q.thema + ' ' + q.id).toLowerCase();
        if (heu.indexOf(n) === -1) return false;
      }
      return true;
    });
  };

  // ============================================================ Statistik ===
  var Stats = {};

  Stats.zaehle = function (fragen) {
    var r = { gesamt: fragen.length, sitzt: 0, wackelig: 0, neu: 0, lernend: 0 };
    fragen.forEach(function (q) {
      var s = SRS.status(St.zustandLesen(q.id));
      r[s]++;
    });
    r.prozent = U.prozent(r.sitzt, r.gesamt);
    return r;
  };

  Stats.fortschritt = function () {
    var ab = Stats.zaehle(Pool.teilAB());
    var c = Stats.zaehle(Pool.teilC());
    // Erwartete Punktzahl: Anteil A/B x 24 P + Anteil A/B x 34 P
    //                    + Anteil C x 42 P x 0,7 (Teil C gibt Teilpunkte)
    var pA = ab.prozent / 100 * 24;
    var pB = ab.prozent / 100 * 34;
    var pC = c.prozent / 100 * 42 * 0.7;
    return {
      ab: ab, c: c,
      punkteA: pA, punkteB: pB, punkteC: pC,
      punkte: Math.round(pA + pB + pC)
    };
  };

  Stats.themen = function () {
    return Pool.themen().map(function (t) {
      var aktiv = t.fragen.filter(function (q) {
        if (!q.geprueft) return false;
        var z = St.zustandLesen(q.id);
        return !(z && z.ignoriert);
      });
      var z = Stats.zaehle(aktiv);
      z.nr = t.nr; z.name = t.name;
      z.stufe = global.STATISCH.themenStufe[t.nr] || 4;
      z.hatC = aktiv.some(function (q) { return q.klausurteil === 'C'; });
      return z;
    });
  };

  /** Faellige Wiederholungen im aktiven Pool. */
  Stats.faellige = function (jetzt) {
    jetzt = jetzt == null ? Date.now() : jetzt;
    return Pool.aktiv().filter(function (q) { return SRS.istFaellig(St.zustandLesen(q.id), jetzt); });
  };

  Stats.ungesehene = function () {
    return Pool.aktiv().filter(function (q) { return SRS.istNeu(St.zustandLesen(q.id)); });
  };

  // ============================================================ Tagesplan ===
  var Plan = {};

  Plan.heute = function (jetzt) {
    jetzt = jetzt == null ? Date.now() : jetzt;
    var tageBis = U.tageZwischen(jetzt, U.KLAUSUR.getTime());
    var faellig = Stats.faellige(jetzt);
    var neuPool = Stats.ungesehene();

    // Neue Fragen pro Tag = verbleibende ungesehene / verbleibende Lerntage.
    // Die letzten 1,5 Tage keine neuen Fragen mehr.
    var keineNeuenAb = U.KEINE_NEUEN_AB.getTime();
    var lerntage = Math.max(0, U.tageZwischen(jetzt, keineNeuenAb) + 1);
    if (jetzt >= keineNeuenAb) lerntage = 0;
    var neuSoll = lerntage > 0 ? Math.ceil(neuPool.length / lerntage) : 0;
    var schonHeute = St.neueHeute();
    var neuOffen = Math.max(0, Math.min(neuSoll - schonHeute, neuPool.length));

    // Themen, aus denen die naechsten neuen Fragen kommen
    var reihenfolge = Pool.themenReihenfolge();
    var naechste = Plan.neueFragen(neuOffen, jetzt);
    var themen = [];
    naechste.forEach(function (q) { if (themen.indexOf(q.thema_nr) === -1) themen.push(q.thema_nr); });
    themen.sort(function (a, b) { return reihenfolge.indexOf(a) - reihenfolge.indexOf(b); });

    var minuten = Math.round((faellig.length * 22 + neuOffen * 48) / 60);

    return {
      jetzt: jetzt,
      tageBis: tageBis,
      faellig: faellig,
      neuOffen: neuOffen,
      neuSoll: neuSoll,
      neuGesamtOffen: neuPool.length,
      neuThemen: themen,
      lerntage: lerntage,
      minuten: minuten,
      keineNeuenMehr: jetzt >= keineNeuenAb
    };
  };

  /** Die naechsten n ungesehenen Fragen in Themen-Prioritaetsreihenfolge. */
  Plan.neueFragen = function (n, jetzt) {
    if (n <= 0) return [];
    var reihenfolge = Pool.themenReihenfolge();
    var offen = Stats.ungesehene();
    var proThema = {};
    offen.forEach(function (q) {
      (proThema[q.thema_nr] = proThema[q.thema_nr] || []).push(q);
    });
    var raus = [];
    for (var i = 0; i < reihenfolge.length && raus.length < n; i++) {
      var t = proThema[reihenfolge[i]];
      if (!t) continue;
      // Teil-C-Fragen eines Themas zuerst - dort liegen 42 der 100 Punkte
      t.sort(function (a, b) {
        var ca = a.klausurteil === 'C' ? 0 : 1, cb = b.klausurteil === 'C' ? 0 : 1;
        return ca - cb;
      });
      for (var j = 0; j < t.length && raus.length < n; j++) raus.push(t[j]);
    }
    return raus;
  };

  /** Warteschlange fuer den Tagesplan: faellige zuerst, dann neue, durchmischt. */
  Plan.warteschlange = function (opts) {
    opts = opts || {};
    var jetzt = Date.now();
    var p = Plan.heute(jetzt);
    var liste = [];
    if (opts.nurNeu !== true) {
      var f = p.faellig.slice().sort(function (a, b) {
        return SRS.dringlichkeit(St.zustandLesen(b.id), jetzt) - SRS.dringlichkeit(St.zustandLesen(a.id), jetzt);
      });
      liste = liste.concat(U.interleave(f));
    }
    if (opts.nurFaellig !== true) {
      liste = liste.concat(Plan.neueFragen(p.neuOffen, jetzt));
    }
    return liste;
  };

  // ============================================================== Sitzung ===
  /**
   * Ein Lauf ueber eine Fragenliste. Merkt sich Position und Ergebnisse in
   * localStorage, damit die Sitzung nach dem Schliessen weitergeht.
   */
  var Sitzung = {};
  Sitzung.aktuell = null;

  Sitzung.starten = function (cfg) {
    // cfg: {typ, titel, ids, modus, zeitLimit, teilPunkte, neuGezaehlt}
    var s = {
      typ: cfg.typ,
      titel: cfg.titel,
      ids: cfg.ids,
      modus: cfg.modus || 'lernen',
      pos: 0,
      ergebnisse: {},
      start: Date.now(),
      zeitLimit: cfg.zeitLimit || 0,
      abgabe: cfg.zeitLimit ? Date.now() + cfg.zeitLimit : 0,
      fertig: false
    };
    Sitzung.aktuell = s;
    if (cfg.neuGezaehlt) St.neueHeuteZaehlen(cfg.neuGezaehlt);
    St.sitzungSpeichern(s);
    return s;
  };

  Sitzung.fortsetzen = function () {
    var s = St.sitzungLesen();
    if (!s || !s.ids || !s.ids.length || s.fertig) return null;
    // Fragen, die es nicht mehr gibt, rauswerfen
    s.ids = s.ids.filter(function (id) { return !!Pool.nachId(id); });
    if (!s.ids.length) return null;
    if (s.pos >= s.ids.length) return null;
    Sitzung.aktuell = s;
    return s;
  };

  Sitzung.speichern = function () { if (Sitzung.aktuell) St.sitzungSpeichern(Sitzung.aktuell); };

  Sitzung.beenden = function () {
    if (Sitzung.aktuell) Sitzung.aktuell.fertig = true;
    Sitzung.aktuell = null;
    St.sitzungLoeschen();
  };

  global.Pool = Pool;
  global.Stats = Stats;
  global.Plan = Plan;
  global.Sitzung = Sitzung;
})(window);
