/**
 * Lernlogik nach Successive Relearning (Rawson & Dunlosky), zugeschnitten auf
 * 7 Tage bis zur Klausur. Reine Rechenlogik, kein DOM - deshalb auch im
 * Selbsttest (build/selbsttest.js) direkt ausfuehrbar.
 *
 * Kriterium "sitzt": 3 korrekte Antworten an 3 VERSCHIEDENEN Kalendertagen.
 * Dreimal am selben Tag zaehlt als eins.
 */
(function (global) {
  'use strict';

  var U = global.U;
  var SRS = {};

  // Stufe -> Intervall bis zur naechsten Faelligkeit
  SRS.INTERVALL = [
    10 * U.MIN,      // 0: neu oder falsch beantwortet -> gleiche Sitzung nochmal
    4 * U.STUNDE,    // 1: 1x korrekt -> spaeter am selben Tag
    1 * U.TAG,       // 2: 2x korrekt an 2 Tagen
    2 * U.TAG,       // 3: 3x korrekt an 3 Tagen -> sitzt
    4 * U.TAG        // 4: sitzt und danach nochmal bestaetigt
  ];

  SRS.INTERVALL_NAME = ['10 Minuten', '4 Stunden', '1 Tag', '2 Tage', '4 Tage'];

  SRS.leer = function () {
    return {
      k: 0,            // zaehlende korrekte Antworten (geratene zaehlen nicht)
      tage: [],        // Kalendertage mit korrekter Antwort, 'YYYY-MM-DD'
      stufe: 0,
      faellig: 0,      // 0 = sofort (nie gesehen)
      versuche: 0,
      fehler: 0,
      geraten: 0,      // "war geraten" und trotzdem richtig
      erst: 0,         // Zeitpunkt der allerersten Antwort (fuer das Tagesplan-Soll)
      letzteOk: null,  // true/false/null
      wackelig: false,
      ignoriert: false,
      verlauf: []      // [{t: ts, ok: bool, g: bool}], nur lokal, max 25
    };
  };

  /** neu | lernend | wackelig | sitzt */
  SRS.status = function (z) {
    if (!z || z.versuche === 0) return 'neu';
    if (z.wackelig) return 'wackelig';
    if (z.k >= 3 && z.tage.length >= 3) return 'sitzt';
    return 'lernend';
  };

  SRS.sitzt = function (z) { return SRS.status(z) === 'sitzt'; };

  /**
   * Faelligkeit berechnen. Kein Intervall geht ueber U.MAX_FAELLIG hinaus
   * (Sonntagabend vor der Klausur) - eine Frage, die erst nach der Klausur
   * wiederkaeme, wird davorgezogen.
   */
  SRS.faelligkeit = function (stufe, jetzt) {
    var iv = SRS.INTERVALL[Math.max(0, Math.min(SRS.INTERVALL.length - 1, stufe))];
    var ziel = jetzt + iv;
    var max = U.MAX_FAELLIG.getTime();
    if (ziel > max) ziel = max;
    // Am Klausurtag selbst bleibt die 10-Minuten-Regel gueltig, damit nichts
    // in der Vergangenheit haengen bleibt ...
    if (ziel < jetzt + 10 * U.MIN) ziel = jetzt + 10 * U.MIN;
    // ... aber nie hinter den Klausurtermin.
    if (ziel > U.KLAUSUR.getTime()) ziel = U.KLAUSUR.getTime();
    // auf volle Minute runden: so ist der Export verlustfrei
    return Math.round(ziel / U.MIN) * U.MIN;
  };

  /**
   * Eine Antwort verbuchen. Gibt den neuen Zustand zurueck (mutiert z).
   *   ok      - Antwort war richtig
   *   geraten - Nutzer hat "war geraten" gedrueckt
   */
  SRS.antwort = function (z, ok, geraten, jetzt) {
    jetzt = jetzt == null ? Date.now() : jetzt;
    var tag = U.tagKey(jetzt);

    if (!z.erst) z.erst = jetzt;
    z.versuche++;
    z.letzteOk = !!ok;
    z.verlauf.push({ t: jetzt, ok: !!ok, g: !!geraten });
    if (z.verlauf.length > 25) z.verlauf = z.verlauf.slice(-25);

    if (ok && geraten) {
      // Geraten und getroffen zaehlt NICHT als korrekte Wiederholung.
      // Ohne diese Regel beluegt die Statistik ihn.
      z.geraten++;
      z.wackelig = true;
      z.faellig = SRS.faelligkeit(0, jetzt);
      return z;
    }

    if (ok) {
      z.k++;
      if (z.tage.indexOf(tag) === -1) z.tage.push(tag);
      z.wackelig = false;
      var neueStufe;
      if (z.k >= 3 && z.tage.length >= 3) neueStufe = (z.stufe >= 3 ? 4 : 3);
      else if (z.tage.length >= 2) neueStufe = 2;
      else neueStufe = 1;
      z.stufe = neueStufe;
    } else {
      // Bei Fehler: zurueck auf 10 Minuten, aber der Tageszaehler bleibt.
      // Eine Stufe zurueck, kein Totalverlust.
      z.fehler++;
      z.wackelig = true;
      z.stufe = Math.max(0, z.stufe - 1);
    }

    z.faellig = ok ? SRS.faelligkeit(z.stufe, jetzt) : SRS.faelligkeit(0, jetzt);
    return z;
  };

  /** Faellig = noch nie gesehen oder Faelligkeit erreicht. */
  SRS.istFaellig = function (z, jetzt) {
    if (!z || z.ignoriert) return false;
    if (z.versuche === 0) return false;           // "neu" ist eine eigene Kategorie
    return (z.faellig || 0) <= (jetzt == null ? Date.now() : jetzt);
  };

  SRS.istNeu = function (z) { return !z || (z.versuche === 0 && !z.ignoriert); };

  /**
   * Sortierschluessel innerhalb der faelligen Fragen: wackelige zuerst,
   * dann die am laengsten ueberfaelligen.
   */
  SRS.dringlichkeit = function (z, jetzt) {
    jetzt = jetzt == null ? Date.now() : jetzt;
    var ueberfaellig = jetzt - (z.faellig || 0);
    return (z.wackelig ? 1e12 : 0) + ueberfaellig;
  };

  /** Punkte fuer eine Teil-C-Aufgabe: 5 richtige Entscheidungen = 3 P, 4 = 2, 3 = 1, sonst 0. */
  SRS.punkteTeilC = function (richtigeEntscheidungen) {
    if (richtigeEntscheidungen >= 5) return 3;
    if (richtigeEntscheidungen === 4) return 2;
    if (richtigeEntscheidungen === 3) return 1;
    return 0;
  };

  global.SRS = SRS;
})(typeof window !== 'undefined' ? window : global);
