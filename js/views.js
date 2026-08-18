/** Alle Bildschirme der App. */
(function (global) {
  'use strict';

  var U = global.U, SRS = global.SRS, St = global.St, UI = global.UI, Frage = global.Frage;
  var Pool = global.Pool, Stats = global.Stats, Plan = global.Plan, Sitzung = global.Sitzung;
  var S = global.STATISCH;

  // ==================================================== START / TAGESPLAN ===
  UI.registriere('start', function (haupt) {
    var p = Plan.heute();
    var fo = Stats.fortschritt();
    var h = '';

    // ---- Tagesplan
    h += '<section class="karte plan">';
    h += '<div class="plan-kopf"><span class="plan-heute">HEUTE, ' + U.esc(U.datumLang(p.jetzt)) + '</span>' +
      '<span class="plan-rest">' + (p.tageBis > 0 ? 'noch ' + p.tageBis + ' Tag' + (p.tageBis === 1 ? '' : 'e') : 'Klausurtag') + '</span></div>';

    if (p.faellig.length) {
      h += '<button class="plan-zeile" id="startFaellig"><span class="pz-pfeil">▸</span>' +
        '<span class="pz-text"><b>' + p.faellig.length + '</b> fällige Wiederholung' + (p.faellig.length === 1 ? '' : 'en') + '</span>' +
        '<span class="pz-knopf">Start</span></button>';
    }
    if (p.neuOffen > 0) {
      var tn = p.neuThemen.slice(0, 4).map(function (t) { return 'Thema ' + t; }).join(', ');
      h += '<button class="plan-zeile" id="startNeu"><span class="pz-pfeil">▸</span>' +
        '<span class="pz-text"><b>' + p.neuOffen + '</b> neue Fragen' + (tn ? ' <span class="pz-klein">(' + U.esc(tn) + ')</span>' : '') + '</span>' +
        '<span class="pz-knopf">Start</span></button>';
    }
    if (!p.faellig.length && !p.neuOffen) {
      h += '<div class="plan-leer">' + (p.keineNeuenMehr
        ? 'Endspurt: keine neuen Fragen mehr. Nichts fällig gerade — mach eine Klausursimulation oder geh die Fallen durch.'
        : 'Nichts fällig gerade. Freies Üben oder Klausursimulation.') + '</div>';
    }
    if (p.faellig.length || p.neuOffen) {
      h += '<div class="plan-zeit">geschätzte Zeit: ' + p.minuten + ' Minuten</div>';
      if (p.faellig.length && p.neuOffen) {
        h += '<button class="knopf knopf-haupt breit" id="startAlles">Tagesplan starten (' +
          (p.faellig.length + p.neuOffen) + ' Fragen)</button>';
      }
    }
    if (p.keineNeuenMehr && p.neuGesamtOffen > 0) {
      h += '<div class="plan-note">Letzte 1,5 Tage: keine neuen Fragen mehr (' + p.neuGesamtOffen +
        ' ungesehen). Jetzt zählt nur noch Wiederholen und Simulieren.</div>';
    }
    h += '</section>';

    // ---- laufende Sitzung
    var offen = Sitzung.fortsetzen();
    if (offen) {
      h += '<section class="karte fortsetzen"><div class="fs-text">Unterbrochene Sitzung: <b>' +
        U.esc(offen.titel) + '</b> — Frage ' + (offen.pos + 1) + ' von ' + offen.ids.length + '</div>' +
        '<div class="fs-knoepfe"><button class="knopf knopf-haupt" id="fsWeiter">Weitermachen</button>' +
        '<button class="knopf knopf-leise" id="fsVerwerfen">Verwerfen</button></div></section>';
    }

    // ---- Fortschritt
    h += '<section class="karte fortschritt"><h2>Fortschritt</h2>';
    h += fortschrittZeile('TEIL A + B', fo.ab);
    h += fortschrittZeile('TEIL C', fo.c);
    h += '<div class="trenner"></div>';
    h += '<div class="punkte"><span class="pk-label">erwartete Punktzahl</span>' +
      '<span class="pk-wert">' + fo.punkte + '</span><span class="pk-max">von 100</span></div>';
    h += '<div class="punkte-rechnung">' +
      fo.ab.prozent + '% × 24 P (A) + ' + fo.ab.prozent + '% × 34 P (B) + ' +
      fo.c.prozent + '% × 42 P × 0,7 (C) = ' +
      fo.punkteA.toFixed(1) + ' + ' + fo.punkteB.toFixed(1) + ' + ' + fo.punkteC.toFixed(1) +
      ' = ' + fo.punkte + ' P</div>';
    h += '<div class="punkte-note">Bestehensgrenze relativ, zwischen 40 und 60 Punkten. ' +
      'Prozent = Anteil der Fragen mit Status „sitzt" (3× richtig an 3 verschiedenen Tagen).</div>';
    h += '<button class="knopf knopf-leise breit" data-ziel="themen">Themenübersicht ansehen</button>';
    h += '</section>';

    // ---- Modi
    h += '<h2 class="abschnitt">Üben</h2><div class="kacheln">';
    h += UI.kachel({ titel: 'Fahrschul-Modus', text: 'Teil A + B, Frage für Frage', icon: '🚦', ziel: 'frei', param: 'AB', zahl: fo.ab.gesamt });
    h += UI.kachel({ titel: 'Teil-C-Modus', text: '5 Aussagen, Teilpunkte 0–3', icon: '🅲', ziel: 'teilc', zahl: fo.c.gesamt });
    h += UI.kachel({ titel: 'Regel-Kompendium', text: 'Alle Regeln je Thema — dein Spickzettel', icon: '📐', ziel: 'kompendium' });
    h += UI.kachel({ titel: 'Freies Üben', text: 'Filter frei kombinierbar', icon: '🎛', ziel: 'frei' });
    h += UI.kachel({ titel: 'Klausursimulation', text: '24 + 17 + 14 Aufgaben, 120 Minuten', icon: '⏱', ziel: 'simulation' });
    h += UI.kachel({ titel: 'Alle Fragen', text: 'Durchsuchen, nachschlagen, zurücksetzen', icon: '🔎', ziel: 'suche', zahl: Pool.alle().length });
    h += UI.kachel({ titel: 'Fallen', text: 'Zwei Minuten. Am Klausurmorgen nochmal.', icon: '⚠', ziel: 'fallen', klasse: 'kachel-warn' });
    h += UI.kachel({ titel: 'Problemfälle', text: Pool.problemfaelle().length + ' nicht freigegebene Fragen', icon: '🚧', ziel: 'problem' });
    h += '</div>';

    // ---- Stand
    h += '<h2 class="abschnitt">Lernstand</h2><div class="kacheln kacheln-2">';
    h += '<button class="kachel" id="standKopieren"><span class="kachel-icon">📋</span>' +
      '<span class="kachel-body"><span class="kachel-titel">Stand kopieren</span>' +
      '<span class="kachel-text">in die Zwischenablage</span></span></button>';
    h += '<button class="kachel" data-ziel="stand"><span class="kachel-icon">📥</span>' +
      '<span class="kachel-body"><span class="kachel-titel">Stand einfügen</span>' +
      '<span class="kachel-text">von Handy oder PC übernehmen</span></span></button>';
    h += '</div>';

    h += '<div class="fusszeile">' + Pool.alle().length + ' Fragen · Katalog ' +
      U.esc(global.KATALOG.version) + ' · Klausur ' + U.esc(U.datumKurz(U.KLAUSUR.getTime())) + ' 14:00' +
      ' · <a href="#" id="hilfeLink">Tastatur &amp; Hilfe</a></div>';

    haupt.innerHTML = h;
    UI.kachelnVerdrahten(haupt);
    haupt.querySelectorAll('[data-ziel]').forEach(function (b) {
      if (b.classList.contains('kachel')) return;
      b.onclick = function () { UI.gehe(b.getAttribute('data-ziel'), b.getAttribute('data-param')); };
    });

    var bF = document.getElementById('startFaellig');
    if (bF) bF.onclick = function () { starteTagesplan({ nurFaellig: true }); };
    var bN = document.getElementById('startNeu');
    if (bN) bN.onclick = function () { starteTagesplan({ nurNeu: true }); };
    var bA = document.getElementById('startAlles');
    if (bA) bA.onclick = function () { starteTagesplan({}); };

    var fw = document.getElementById('fsWeiter');
    if (fw) fw.onclick = function () { UI.gehe('lauf'); };
    var fv = document.getElementById('fsVerwerfen');
    if (fv) fv.onclick = function () { Sitzung.beenden(); UI.neuZeichnen(); };

    document.getElementById('standKopieren').onclick = standKopieren;
    document.getElementById('hilfeLink').onclick = function (e) { e.preventDefault(); hilfeDialog(); };
  });

  function fortschrittZeile(name, z) {
    return '<div class="fz"><div class="fz-kopf"><span class="fz-name">' + name + '</span>' +
      '<span class="fz-prozent">' + z.prozent + ' %</span>' +
      '<span class="fz-zahl">(' + z.sitzt + ' / ' + z.gesamt + ' sitzen)</span></div>' +
      UI.balken(z.prozent) + '</div>';
  }

  function starteTagesplan(opts) {
    var liste = Plan.warteschlange(opts);
    if (!liste.length) { UI.meldung('Nichts zu tun gerade.', 'info'); return; }
    var neuAnzahl = liste.filter(function (q) { return SRS.istNeu(St.zustandLesen(q.id)); }).length;
    Sitzung.starten({
      typ: 'tagesplan',
      titel: opts.nurFaellig ? 'Fällige Wiederholungen' : (opts.nurNeu ? 'Neue Fragen' : 'Tagesplan'),
      ids: liste.map(function (q) { return q.id; }),
      modus: 'lernen',
      neuGezaehlt: neuAnzahl
    });
    UI.gehe('lauf');
  }

  // ============================================================= SITZUNG ====
  UI.registriere('lauf', function (haupt) {
    var s = Sitzung.aktuell || Sitzung.fortsetzen();
    if (!s) { UI.gehe('start'); return; }
    if (s.pos >= s.ids.length) { UI.gehe('ergebnis'); return; }

    var id = s.ids[s.pos];
    var q = Pool.nachId(id);
    if (!q) { s.pos++; Sitzung.speichern(); UI.gehe('lauf'); return; }

    var kopf = U.el('div', 'laufkopf');
    var richtig = 0, gesamt = 0;
    Object.keys(s.ergebnisse).forEach(function (k) { gesamt++; if (s.ergebnisse[k].ok) richtig++; });
    kopf.innerHTML = '<div class="lk-oben"><span class="lk-titel">' + U.esc(s.titel) + '</span>' +
      '<button class="lk-stop" id="lkStop">beenden</button></div>' +
      '<div class="lk-bar"><div class="lk-fuell" style="width:' + (s.pos / s.ids.length * 100) + '%"></div></div>' +
      '<div class="lk-unten"><span>' + (s.pos + 1) + ' / ' + s.ids.length + '</span>' +
      '<span>' + (gesamt ? richtig + ' richtig · ' + (gesamt - richtig) + ' falsch' : '') + '</span>' +
      '<span class="lk-status">' + statusChip(id) + '</span></div>';
    haupt.appendChild(kopf);
    kopf.querySelector('#lkStop').onclick = function () {
      UI.bestaetigen('Sitzung beenden?', 'Der Lernstand der beantworteten Fragen bleibt gespeichert.',
        'Beenden', function () { UI.gehe('ergebnis'); });
    };

    var karte = Frage.karte(q, {
      modus: 'lernen',
      onAntwort: function (e) {
        St.antwortVerbuchen(q.id, e.ok, e.geraten);
        s.ergebnisse[q.id] = { ok: e.ok, geraten: e.geraten, punkte: e.punkte, maxPunkte: e.maxPunkte };
        Sitzung.speichern();
      },
      onWeiter: function (e) {
        // Falsch oder geraten -> in derselben Sitzung nochmal (10-Minuten-Regel),
        // hoechstens zweimal nachgereicht.
        if ((!e.ok || e.geraten) && zaehleImRest(s, q.id) < 2 && s.ids.length < 400) {
          s.ids.push(q.id);
        }
        s.pos++;
        Sitzung.speichern();
        if (s.pos >= s.ids.length) UI.gehe('ergebnis'); else UI.gehe('lauf');
      }
    });
    haupt.appendChild(karte);
    UI.tastenZiel = karte;
    UI.wischen(karte, function () {
      var b = karte.querySelector('#weiter') || karte.querySelector('.knopf-haupt');
      if (b && !b.disabled) b.click();
    });
  });

  function zaehleImRest(s, id) {
    var n = 0;
    for (var i = s.pos + 1; i < s.ids.length; i++) if (s.ids[i] === id) n++;
    return n;
  }

  function statusChip(id) {
    var z = St.zustandLesen(id);
    var st = SRS.status(z);
    var txt = { neu: 'neu', lernend: 'lernend', wackelig: 'wackelig', sitzt: 'sitzt' }[st];
    var extra = z && z.versuche ? ' · ' + z.k + '× richtig an ' + z.tage.length + ' Tag' + (z.tage.length === 1 ? '' : 'en') : '';
    return '<span class="chip st-' + st + '">' + txt + extra + '</span>';
  }

  // ============================================================ ERGEBNIS ====
  UI.registriere('ergebnis', function (haupt) {
    var s = Sitzung.aktuell || St.sitzungLesen();
    if (!s) { UI.gehe('start'); return; }
    var ids = Object.keys(s.ergebnisse);
    var richtig = 0, falsch = [], geraten = [];
    ids.forEach(function (id) {
      var e = s.ergebnisse[id];
      if (e.ok) richtig++; else falsch.push(id);
      if (e.geraten) geraten.push(id);
    });
    var dauer = Date.now() - s.start;

    var h = '<section class="karte"><h2>' + U.esc(s.titel) + ' — fertig</h2>';
    h += '<div class="erg-zahlen">' +
      '<div class="ez"><b>' + ids.length + '</b><span>beantwortet</span></div>' +
      '<div class="ez ez-gruen"><b>' + richtig + '</b><span>richtig</span></div>' +
      '<div class="ez ez-rot"><b>' + falsch.length + '</b><span>falsch</span></div>' +
      '<div class="ez"><b>' + U.dauerMMSS(dauer) + '</b><span>Zeit</span></div></div>';
    if (geraten.length) h += '<p class="erg-note">' + geraten.length + '× „war geraten" — zählt nicht als Wiederholung, kommt wieder.</p>';

    if (falsch.length) {
      h += '<h3>Falsch beantwortet</h3><div class="liste">';
      falsch.forEach(function (id) {
        var q = Pool.nachId(id);
        h += '<button class="listenzeile" data-id="' + U.esc(id) + '">' +
          '<span class="lz-thema">' + U.esc(q.thema_nr) + '</span>' +
          '<span class="lz-text">' + U.esc(q.frage.slice(0, 120)) + '</span></button>';
      });
      h += '</div>';
    }
    h += '<div class="knopfreihe">' +
      (falsch.length ? '<button class="knopf knopf-haupt" id="nochmalFalsch">Die ' + falsch.length + ' falschen nochmal</button>' : '') +
      '<button class="knopf knopf-leise" id="zumStart">Zum Hauptmenü</button></div>';
    h += '</section>';
    haupt.innerHTML = h;

    Sitzung.beenden();

    haupt.querySelectorAll('.listenzeile').forEach(function (b) {
      b.onclick = function () { UI.gehe('detail', b.getAttribute('data-id')); };
    });
    var nf = document.getElementById('nochmalFalsch');
    if (nf) nf.onclick = function () {
      Sitzung.starten({ typ: 'nachlese', titel: 'Nachlese', ids: U.mischen(falsch), modus: 'lernen' });
      UI.gehe('lauf');
    };
    document.getElementById('zumStart').onclick = function () { UI.gehe('start'); };
  });

  // ============================================================== THEMEN ====
  var themenSort = 'schwach';
  UI.registriere('themen', function (haupt) {
    var t = Stats.themen();
    if (themenSort === 'schwach') t.sort(function (a, b) { return a.prozent - b.prozent || a.nr.localeCompare(b.nr); });
    else if (themenSort === 'prio') {
      var r = Pool.themenReihenfolge();
      t.sort(function (a, b) { return r.indexOf(a.nr) - r.indexOf(b.nr); });
    } else t.sort(function (a, b) { return a.nr.localeCompare(b.nr); });

    var h = '<section class="karte"><h2>Themenübersicht</h2>' +
      '<div class="sortleiste">' +
      sortKnopf('schwach', 'schwächstes zuerst') + sortKnopf('prio', 'Klausur-Priorität') + sortKnopf('nr', 'Nummer') +
      '</div><div class="themenliste">';
    t.forEach(function (x) {
      h += '<button class="themenzeile" data-thema="' + U.esc(x.nr) + '">' +
        '<div class="tz-kopf"><span class="tz-nr">' + U.esc(x.nr) + '</span>' +
        '<span class="tz-name">' + U.esc(x.name) + '</span>' +
        (x.hatC ? '<span class="chip chip-c">C</span>' : '') +
        '<span class="chip chip-stufe s' + x.stufe + '">' + U.esc(S.stufenName[x.stufe]) + '</span>' +
        '<span class="tz-prozent ' + U.ampel(x.prozent) + '">' + x.prozent + ' %</span></div>' +
        UI.balken(x.prozent) +
        '<div class="tz-zahlen">' + x.sitzt + ' / ' + x.gesamt + ' sitzen · ' +
        x.wackelig + ' wackelig · ' + x.neu + ' neu</div></button>';
    });
    h += '</div></section>';
    haupt.innerHTML = h;
    haupt.querySelectorAll('.sortleiste .knopf').forEach(function (b) {
      b.onclick = function () { themenSort = b.getAttribute('data-s'); UI.neuZeichnen(); };
    });
    haupt.querySelectorAll('.themenzeile').forEach(function (b) {
      b.onclick = function () { UI.gehe('frei', 'thema:' + b.getAttribute('data-thema')); };
    });
  });

  function sortKnopf(wert, text) {
    return '<button class="knopf knopf-klein' + (themenSort === wert ? ' knopf-an' : '') +
      '" data-s="' + wert + '">' + U.esc(text) + '</button>';
  }

  // ============================================================== TEIL C ====
  UI.registriere('teilc', function (haupt) {
    var alle = Pool.teilC();
    var echte = alle.filter(function (q) { return q.id.indexOf('klausur-') === 0; });
    var uebung = alle.filter(function (q) { return q.id.indexOf('uebung-') === 0; });
    var z = Stats.zaehle(alle);

    var h = '<section class="karte"><h2>Teil C</h2>' +
      '<p class="lead">5 Aussagen, jede einzeln beurteilen. 5 richtig = 3 P · 4 = 2 P · 3 = 1 P · darunter 0 P. ' +
      'Hier liegen <b>42 der 100 Punkte</b>. Auswendiglernen hilft nicht — die Regel zählt.</p>' +
      '<div class="fz"><div class="fz-kopf"><span class="fz-name">Fortschritt Teil C</span>' +
      '<span class="fz-prozent">' + z.prozent + ' %</span><span class="fz-zahl">(' + z.sitzt + ' / ' + z.gesamt + ' sitzen)</span></div>' +
      UI.balken(z.prozent) + '</div></section>';

    h += '<div class="kacheln">';
    h += UI.kachel({ titel: 'Alle Teil-C-Aufgaben', text: 'gemischt, nach Lernlogik', icon: '🅲', zahl: alle.length, klasse: 'k-teilc-alle' });
    h += UI.kachel({ titel: 'Echte Klausuraufgaben', text: 'Klausur WS25-26 — die einzigen echten', icon: '★', zahl: echte.length, klasse: 'k-teilc-echt' });
    h += UI.kachel({ titel: 'Übungsaufgaben', text: 'generiert, keine echten Klausuraufgaben', icon: '✎', zahl: uebung.length, klasse: 'k-teilc-uebung' });
    h += UI.kachel({ titel: 'Regel-Kompendium', text: 'alle Regeln je Thema durchblättern', icon: '📐', ziel: 'kompendium' });
    h += '</div>';

    // nach Thema
    var proThema = {};
    alle.forEach(function (q) { (proThema[q.thema_nr] = proThema[q.thema_nr] || []).push(q); });
    h += '<section class="karte"><h3>Nach Thema</h3><div class="themenliste">';
    Pool.themenReihenfolge().forEach(function (nr) {
      var fs = proThema[nr];
      if (!fs) return;
      var zz = Stats.zaehle(fs);
      h += '<button class="themenzeile" data-thema="' + U.esc(nr) + '">' +
        '<div class="tz-kopf"><span class="tz-nr">' + U.esc(nr) + '</span>' +
        '<span class="tz-name">' + U.esc(fs[0].thema) + '</span>' +
        '<span class="tz-prozent ' + U.ampel(zz.prozent) + '">' + zz.prozent + ' %</span></div>' +
        UI.balken(zz.prozent) +
        '<div class="tz-zahlen">' + fs.length + ' Aufgaben · ' + zz.sitzt + ' sitzen</div></button>';
    });
    h += '</div></section>';

    haupt.innerHTML = h;
    UI.kachelnVerdrahten(haupt);
    haupt.querySelector('.k-teilc-alle').onclick = function () { starteListe('Teil C', alle); };
    haupt.querySelector('.k-teilc-echt').onclick = function () { starteListe('Teil C · echte Klausuraufgaben', echte); };
    haupt.querySelector('.k-teilc-uebung').onclick = function () { starteListe('Teil C · Übungsaufgaben', uebung); };
    haupt.querySelectorAll('.themenzeile').forEach(function (b) {
      b.onclick = function () {
        var nr = b.getAttribute('data-thema');
        starteListe('Teil C · Thema ' + nr, proThema[nr]);
      };
    });
  });

  /** Startet eine Uebungssitzung aus einer Fragenliste (Lernlogik-sortiert). */
  function starteListe(titel, fragen, ohneInterleave) {
    if (!fragen || !fragen.length) { UI.meldung('Keine Fragen für diese Auswahl.', 'info'); return; }
    var jetzt = Date.now();
    var faellig = [], neu = [], rest = [];
    fragen.forEach(function (q) {
      var z = St.zustandLesen(q.id);
      if (SRS.istNeu(z)) neu.push(q);
      else if (SRS.istFaellig(z, jetzt)) faellig.push(q);
      else rest.push(q);
    });
    faellig.sort(function (a, b) {
      return SRS.dringlichkeit(St.zustandLesen(b.id), jetzt) - SRS.dringlichkeit(St.zustandLesen(a.id), jetzt);
    });
    var liste = faellig.concat(neu).concat(U.mischen(rest));
    if (!ohneInterleave) {
      liste = U.interleave(faellig).concat(U.interleave(neu)).concat(U.mischen(rest));
    }
    var neuAnzahl = neu.length;
    Sitzung.starten({
      typ: 'uebung', titel: titel,
      ids: liste.map(function (q) { return q.id; }),
      modus: 'lernen',
      neuGezaehlt: neuAnzahl
    });
    UI.gehe('lauf');
  }

  // ========================================================= KOMPENDIUM ====
  UI.registriere('kompendium', function (haupt, param) {
    var mitRegel = Pool.alle().filter(function (q) { return q.erklaerung && q.erklaerung.regel; });
    var proThema = {};
    mitRegel.forEach(function (q) { (proThema[q.thema_nr] = proThema[q.thema_nr] || []).push(q); });

    if (!param) {
      var h = '<section class="karte"><h2>Regel-Kompendium</h2>' +
        '<p class="lead">Alle übertragbaren Regeln eines Themas hintereinander — ohne Frage-Antwort-Schleife. ' +
        'Das ist dein Spickzettel für Teil C.</p><div class="themenliste">';
      Pool.themenReihenfolge().forEach(function (nr) {
        var fs = proThema[nr];
        if (!fs) return;
        var regeln = eindeutigeRegeln(fs);
        h += '<button class="themenzeile schmal" data-thema="' + U.esc(nr) + '">' +
          '<div class="tz-kopf"><span class="tz-nr">' + U.esc(nr) + '</span>' +
          '<span class="tz-name">' + U.esc(fs[0].thema) + '</span>' +
          '<span class="tz-prozent">' + regeln.length + ' Regeln</span></div></button>';
      });
      h += '</div></section>';
      haupt.innerHTML = h;
      haupt.querySelectorAll('.themenzeile').forEach(function (b) {
        b.onclick = function () { UI.gehe('kompendium', b.getAttribute('data-thema')); };
      });
      return;
    }

    var fs = proThema[param] || [];
    var regeln = eindeutigeRegeln(fs);
    var i = 0;
    var wurzel = U.el('div', '');
    haupt.appendChild(wurzel);

    function zeichne() {
      var r = regeln[i];
      var hh = '<section class="karte kompendium">' +
        '<div class="komp-kopf"><span class="komp-thema">' + U.esc(param + ' ' + (fs[0] ? fs[0].thema : '')) + '</span>' +
        '<span class="komp-zaehler">' + (i + 1) + ' / ' + regeln.length + '</span></div>';
      hh += '<div class="komp-regel">' + U.esc(r.regel) + '</div>';
      if (r.falle) hh += '<div class="box box-lila"><div class="box-titel">Falle</div><div class="box-text">' + U.esc(r.falle) + '</div></div>';
      hh += '<div class="komp-nav">' +
        '<button class="knopf knopf-leise" id="kZurueck"' + (i === 0 ? ' disabled' : '') + '>‹ zurück</button>' +
        '<button class="knopf knopf-leise" id="kFrage">Beispielfrage</button>' +
        '<button class="knopf knopf-haupt" id="kVor"' + (i === regeln.length - 1 ? ' disabled' : '') + '>weiter ›</button>' +
        '</div></section>';
      hh += '<button class="knopf knopf-leise breit" id="kUeben">Fragen zu Thema ' + U.esc(param) + ' üben</button>';
      wurzel.innerHTML = hh;
      var zz = document.getElementById('kZurueck'); if (zz) zz.onclick = function () { if (i > 0) { i--; zeichne(); } };
      var vv = document.getElementById('kVor'); if (vv) vv.onclick = function () { if (i < regeln.length - 1) { i++; zeichne(); } };
      document.getElementById('kFrage').onclick = function () { UI.gehe('detail', r.id); };
      document.getElementById('kUeben').onclick = function () {
        starteListe('Thema ' + param, Pool.aktiv().filter(function (q) { return q.thema_nr === param; }));
      };
      UI.tastenZiel = { taste: function (e) {
        if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') { if (i < regeln.length - 1) { i++; zeichne(); } return true; }
        if (e.key === 'ArrowLeft') { if (i > 0) { i--; zeichne(); } return true; }
        return false;
      }};
      UI.wischen(wurzel, function () { if (i < regeln.length - 1) { i++; zeichne(); } });
    }
    if (!regeln.length) { wurzel.innerHTML = '<section class="karte"><p>Für dieses Thema sind keine Regeln hinterlegt.</p></section>'; return; }
    zeichne();
  });

  function eindeutigeRegeln(fragen) {
    var gesehen = {}, raus = [];
    fragen.forEach(function (q) {
      var r = q.erklaerung.regel;
      var k = U.normText(r).slice(0, 120);
      if (gesehen[k]) return;
      gesehen[k] = 1;
      raus.push({ regel: r, falle: q.erklaerung.falle, id: q.id, thema: q.thema_nr });
    });
    return raus;
  }

  // ========================================================= FREIES ÜBEN ====
  var filter = { teil: '', thema: '', bereich: '', status: 'alle', quelle: '', suche: '' };
  UI.registriere('frei', function (haupt, param) {
    if (param === 'AB') filter = { teil: 'AB', thema: '', bereich: '', status: 'alle', quelle: '', suche: '' };
    else if (param === 'C') filter.teil = 'C';
    else if (param && param.indexOf('thema:') === 0) { filter.thema = param.slice(6); filter.teil = ''; }

    var treffer = Pool.filtern(filter);
    var z = Stats.zaehle(treffer);

    var h = '<section class="karte"><h2>Freies Üben</h2>';
    h += filterHTML();
    h += '<div class="trefferzeile"><b>' + treffer.length + '</b> Fragen · ' + z.sitzt + ' sitzen · ' +
      z.wackelig + ' wackelig · ' + z.neu + ' neu</div>';
    h += '<button class="knopf knopf-haupt breit" id="losUeben"' + (treffer.length ? '' : ' disabled') + '>Üben starten</button>';
    h += '<button class="knopf knopf-leise breit" id="alsListe">Als Liste ansehen</button>';
    h += '</section>';
    haupt.innerHTML = h;
    filterVerdrahten(haupt);
    document.getElementById('losUeben').onclick = function () {
      starteListe(filterTitel(), treffer);
    };
    document.getElementById('alsListe').onclick = function () { UI.gehe('suche'); };
  });

  function filterTitel() {
    var t = [];
    if (filter.teil === 'AB') t.push('Teil A/B'); else if (filter.teil === 'C') t.push('Teil C');
    if (filter.thema) t.push('Thema ' + filter.thema);
    if (filter.status !== 'alle') t.push(filter.status);
    return t.length ? t.join(' · ') : 'Freies Üben';
  }

  function filterHTML() {
    var themen = Pool.themen();
    var h = '<div class="filter">';
    h += fGruppe('Klausurteil', 'teil', [['', 'alle'], ['AB', 'Teil A/B'], ['C', 'Teil C']]);
    h += fGruppe('Status', 'status', [['alle', 'alle'], ['neu', 'neu'], ['lernend', 'lernend'], ['wackelig', 'wackelig'], ['sitzt', 'sitzt'], ['offen', 'alles außer sitzt']]);
    h += fGruppe('Bereich', 'bereich', [['', 'beide'], ['Allgemeine/Anorganische Chemie', 'Anorganik'], ['Organische Chemie', 'Organik']]);
    h += fGruppe('Quelle', 'quelle', [['', 'alle'], ['ilias', 'offiziell'], ['klausur', 'echte Klausur'], ['altklausur', 'Altklausur'], ['uebung', 'Übung Teil C']]);
    h += '<div class="fgruppe"><span class="fg-label">Thema</span><select class="fselect" data-f="thema">' +
      '<option value="">alle Themen</option>' +
      themen.map(function (t) {
        return '<option value="' + U.esc(t.nr) + '"' + (filter.thema === t.nr ? ' selected' : '') + '>' +
          U.esc(t.nr + ' ' + t.name) + '</option>';
      }).join('') + '</select></div>';
    h += '</div>';
    return h;
  }

  function fGruppe(label, feld, werte) {
    return '<div class="fgruppe"><span class="fg-label">' + U.esc(label) + '</span><div class="fg-knoepfe">' +
      werte.map(function (w) {
        return '<button class="fbtn' + (String(filter[feld]) === String(w[0]) ? ' fbtn-an' : '') +
          '" data-f="' + feld + '" data-w="' + U.esc(w[0]) + '">' + U.esc(w[1]) + '</button>';
      }).join('') + '</div></div>';
  }

  function filterVerdrahten(wurzel) {
    wurzel.querySelectorAll('.fbtn').forEach(function (b) {
      b.onclick = function () {
        filter[b.getAttribute('data-f')] = b.getAttribute('data-w');
        UI.neuZeichnen();
      };
    });
    wurzel.querySelectorAll('.fselect').forEach(function (s) {
      s.onchange = function () { filter[s.getAttribute('data-f')] = s.value; UI.neuZeichnen(); };
    });
  }

  // ============================================================== SUCHE ====
  var suchText = '';
  UI.registriere('suche', function (haupt) {
    var f = {};
    for (var k in filter) f[k] = filter[k];
    f.suche = suchText;
    f.mitIgnorierten = true;
    var treffer = Pool.filtern(f);
    var problem = Pool.filtern({ problemfaelle: true, suche: suchText, mitIgnorierten: true });

    var h = '<section class="karte"><h2>Alle Fragen</h2>' +
      '<input type="search" class="suchfeld" id="suchfeld" placeholder="Volltextsuche über Frage und Optionen…" ' +
      'value="' + U.esc(suchText) + '" autocomplete="off">';
    h += filterHTML();
    h += '<div class="trefferzeile"><b>' + treffer.length + '</b> Treffer' +
      (problem.length ? ' · ' + problem.length + ' davon in den Problemfällen' : '') + '</div>';
    h += '</section><div class="liste liste-gross">';
    treffer.slice(0, 300).forEach(function (q) {
      var z = St.zustandLesen(q.id);
      var st = SRS.status(z);
      h += '<button class="listenzeile" data-id="' + U.esc(q.id) + '">' +
        '<span class="lz-oben"><span class="lz-thema">' + U.esc(q.thema_nr) + '</span>' +
        '<span class="chip chip-mini ' + Frage.quelle(q).klasse + '">' + U.esc(Frage.quelle(q).label.split(' ·')[0]) + '</span>' +
        (q.klausurteil === 'C' ? '<span class="chip chip-mini chip-c">C</span>' : '') +
        (z && z.ignoriert ? '<span class="chip chip-mini chip-warn">ignoriert</span>' : '') +
        '<span class="chip chip-mini st-' + st + '">' + st + '</span></span>' +
        '<span class="lz-text">' + U.esc(q.frage.slice(0, 160)) + '</span></button>';
    });
    h += '</div>';
    if (treffer.length > 300) h += '<div class="hinweiszeile">Nur die ersten 300 angezeigt — Suche verfeinern.</div>';
    haupt.innerHTML = h;
    filterVerdrahten(haupt);
    var sf = document.getElementById('suchfeld');
    var t = null;
    sf.oninput = function () {
      clearTimeout(t);
      t = setTimeout(function () {
        suchText = sf.value;
        var pos = sf.selectionStart;
        UI.neuZeichnen();
        var neu = document.getElementById('suchfeld');
        if (neu) { neu.focus(); try { neu.setSelectionRange(pos, pos); } catch (e) { } }
      }, 220);
    };
    haupt.querySelectorAll('.listenzeile').forEach(function (b) {
      b.onclick = function () { UI.gehe('detail', b.getAttribute('data-id')); };
    });
  });

  // ============================================================= DETAIL ====
  UI.registriere('detail', function (haupt, id) {
    var q = Pool.nachId(id);
    if (!q) { UI.meldung('Frage nicht gefunden.', 'fehler'); UI.gehe('suche'); return; }
    var z = St.zustand(id);

    var karte = Frage.karte(q, { modus: 'ansicht' });
    haupt.appendChild(karte);

    var st = SRS.status(z);
    var h = '<section class="karte"><h3>Stand dieser Frage</h3>';
    h += '<div class="detailgrid">' +
      dz('Status', st) +
      dz('korrekt gezählt', z.k + '×') +
      dz('verschiedene Tage', z.tage.length + ' (' + (z.tage.join(', ') || '—') + ')') +
      dz('Versuche', z.versuche + ' · ' + z.fehler + ' Fehler') +
      dz('„war geraten"', z.geraten + '×') +
      dz('nächste Fälligkeit', z.versuche ? U.datumZeit(z.faellig) + ' (' + U.relativ(z.faellig) + ')' : '—') +
      dz('Stufe', z.stufe + ' → ' + SRS.INTERVALL_NAME[z.stufe]) +
      dz('Quelle', q.quelle + (q.loesung_quelle ? ' · Lösung: ' + q.loesung_quelle : '')) +
      dz('ID', q.id) +
      '</div>';
    if (z.verlauf && z.verlauf.length) {
      h += '<h3>Wiederholungsverlauf</h3><div class="verlauf">';
      z.verlauf.slice().reverse().forEach(function (v) {
        h += '<div class="vz"><span class="vz-marke ' + (v.ok ? 'ok' : 'nok') + '">' + (v.ok ? '✓' : '✗') + '</span>' +
          '<span class="vz-zeit">' + U.datumZeit(v.t) + '</span>' +
          (v.g ? '<span class="chip chip-mini chip-warn">geraten</span>' : '') + '</div>';
      });
      h += '</div>';
    }
    h += '<div class="knopfreihe">' +
      '<button class="knopf knopf-haupt" id="dUeben">Diese Frage üben</button>' +
      '<button class="knopf knopf-leise" id="dReset">zurücksetzen</button>' +
      '<button class="knopf knopf-leise' + (z.ignoriert ? ' knopf-an' : '') + '" id="dIgnore">' +
      (z.ignoriert ? '✓ ignoriert' : 'ignorieren') + '</button></div>';
    h += '</section>';
    var box = U.el('div', '', h);
    haupt.appendChild(box);

    document.getElementById('dUeben').onclick = function () {
      Sitzung.starten({ typ: 'einzel', titel: 'Einzelne Frage', ids: [id], modus: 'lernen' });
      UI.gehe('lauf');
    };
    document.getElementById('dReset').onclick = function () {
      UI.bestaetigen('Frage zurücksetzen?', 'Zähler, Tage und Fälligkeit dieser Frage werden gelöscht.',
        'Zurücksetzen', function () { St.zuruecksetzen(id); UI.meldung('Zurückgesetzt.'); UI.neuZeichnen(); });
    };
    document.getElementById('dIgnore').onclick = function () {
      St.ignorieren(id, !z.ignoriert);
      UI.meldung(z.ignoriert ? 'Frage läuft wieder mit.' : 'Frage wird ignoriert.');
      UI.neuZeichnen();
    };
  });

  function dz(label, wert) {
    return '<div class="dg-zeile"><span class="dg-label">' + U.esc(label) + '</span>' +
      '<span class="dg-wert">' + U.esc(wert) + '</span></div>';
  }

  // ======================================================= PROBLEMFÄLLE ====
  UI.registriere('problem', function (haupt) {
    var fs = Pool.problemfaelle();
    var h = '<section class="karte"><h2>Problemfälle</h2>' +
      '<p class="lead">' + fs.length + ' Fragen sind fachlich <b>nicht freigegeben</b>. Sie laufen im normalen ' +
      'Übungslauf nicht mit. Grund steht jeweils dabei. Der Katalog wurde bewusst nicht stillschweigend umgeschrieben.</p>' +
      '</section><div class="liste liste-gross">';
    fs.forEach(function (q) {
      h += '<button class="listenzeile" data-id="' + U.esc(q.id) + '">' +
        '<span class="lz-oben"><span class="lz-thema">' + U.esc(q.thema_nr) + '</span>' +
        '<span class="chip chip-mini chip-warn">' + U.esc((q.pruefung && q.pruefung.kategorie) || 'markiert') + '</span></span>' +
        '<span class="lz-text">' + U.esc(q.frage.slice(0, 140)) + '</span>' +
        '<span class="lz-note">' + U.esc(((q.pruefung && q.pruefung.hinweis) || '').slice(0, 180)) + '</span></button>';
    });
    h += '</div>';
    haupt.innerHTML = h;
    haupt.querySelectorAll('.listenzeile').forEach(function (b) {
      b.onclick = function () { UI.gehe('detail', b.getAttribute('data-id')); };
    });
  });

  // ============================================================= FALLEN ====
  UI.registriere('fallen', function (haupt) {
    var f = S.fallen;
    var h = '<article class="fallen"><h1>' + U.esc(f.titel) + '</h1><p class="lead">' + U.esc(f.vorspann) + '</p>';

    f.abschnitte.forEach(function (a) {
      h += '<section class="fa"><h2><span class="fa-nr">' + a.nr + '</span>' + U.esc(a.titel) + '</h2>';
      a.bloecke.forEach(function (b) {
        if (b.typ === 'text') h += '<p>' + U.md(b.text) + '</p>';
        else if (b.typ === 'unter') h += '<h3>' + U.md(b.titel) + '</h3>';
        else if (b.typ === 'merke') h += '<p class="merke">Merke: ' + U.md(b.text) + '</p>';
        else if (b.typ === 'liste') {
          h += '<ul>' + b.punkte.map(function (p) { return '<li>' + U.md(p) + '</li>'; }).join('') + '</ul>';
        } else if (b.typ === 'paare') {
          // Statt Tabelle: Zeilenbloecke, damit es auf 375 px lesbar bleibt.
          h += '<div class="paare">' + b.zeilen.map(function (z) {
            return '<div class="paar"><div class="paar-links">' + U.md(z.links) + '</div>' +
              '<div class="paar-rechts">' + U.md(z.rechts) + '</div>' +
              '<div class="paar-zusatz">' + U.md(z.zusatz) + '</div></div>';
          }).join('') + '</div>';
        }
      });
      h += '</section>';
    });

    // ---- Abschnitt 3: dynamisch aus seinen eigenen Antworten
    h += '<section class="fa"><h2><span class="fa-nr">3</span>Deine persönlichen Fallen</h2>';
    h += persoenlicheFallen();
    h += '</section>';

    // ---- Abschnitt 4
    var st = f.strittig;
    h += '<section class="fa"><h2><span class="fa-nr">' + st.nr + '</span>' + U.esc(st.titel) + '</h2>' +
      '<p>' + U.md(st.vorspann) + '</p><ul>' +
      st.punkte.map(function (p) { return '<li>' + U.md(p) + '</li>'; }).join('') + '</ul></section>';

    h += '</article>';
    haupt.innerHTML = h;
    haupt.querySelectorAll('[data-id]').forEach(function (b) {
      b.onclick = function () { UI.gehe('detail', b.getAttribute('data-id')); };
    });
    haupt.querySelectorAll('[data-thema]').forEach(function (b) {
      b.onclick = function () { UI.gehe('frei', 'thema:' + b.getAttribute('data-thema')); };
    });
  });

  function persoenlicheFallen() {
    var alle = Pool.alle();
    var mitFehlern = alle.map(function (q) { return { q: q, z: St.zustandLesen(q.id) }; })
      .filter(function (x) { return x.z && x.z.fehler > 0; })
      .sort(function (a, b) { return b.z.fehler - a.z.fehler; });
    var geraten = alle.map(function (q) { return { q: q, z: St.zustandLesen(q.id) }; })
      .filter(function (x) { return x.z && x.z.geraten > 0; })
      .sort(function (a, b) { return b.z.geraten - a.z.geraten; });
    var themen = Stats.themen().filter(function (t) { return t.gesamt > 0; })
      .sort(function (a, b) { return a.prozent - b.prozent; }).slice(0, 5);
    var geuebt = St.daten.antwortenGesamt || 0;

    if (geuebt === 0) {
      return '<p class="leer">Noch nichts geübt — sobald du Fragen beantwortet hast, stehen hier deine häufigsten Fehler, deine schwächsten Themen und die Fragen, bei denen du geraten und trotzdem richtig lagst.</p>';
    }

    var h = '';
    if (mitFehlern.length) {
      h += '<h3>Deine 10 häufigsten Fehler</h3><ol class="fallenliste">';
      mitFehlern.slice(0, 10).forEach(function (x) {
        var r = richtigeAntwortText(x.q);
        h += '<li><button class="fl-zeile" data-id="' + U.esc(x.q.id) + '">' +
          '<span class="fl-frage">' + U.esc(x.q.frage) + '</span>' +
          '<span class="fl-antwort">richtig: ' + U.esc(r) + '</span>' +
          '<span class="fl-zahl">' + x.z.fehler + '× falsch</span></button></li>';
      });
      h += '</ol>';
    }
    if (themen.length) {
      h += '<h3>Deine 5 schwächsten Themen</h3><div class="fallenthemen">';
      themen.forEach(function (t) {
        h += '<button class="ft-zeile" data-thema="' + U.esc(t.nr) + '">' +
          '<span class="ft-name">' + U.esc(t.nr + ' ' + t.name) + '</span>' +
          '<span class="ft-prozent ' + U.ampel(t.prozent) + '">' + t.prozent + ' %</span>' +
          '<span class="ft-zahl">' + t.sitzt + '/' + t.gesamt + '</span></button>';
      });
      h += '</div>';
    }
    if (geraten.length) {
      h += '<h3>Geraten und trotzdem richtig</h3>' +
        '<p class="klein">Diese zählen nicht als Wiederholung — genau hier täuscht das Gefühl.</p><ol class="fallenliste">';
      geraten.slice(0, 10).forEach(function (x) {
        h += '<li><button class="fl-zeile" data-id="' + U.esc(x.q.id) + '">' +
          '<span class="fl-frage">' + U.esc(x.q.frage) + '</span>' +
          '<span class="fl-antwort">richtig: ' + U.esc(richtigeAntwortText(x.q)) + '</span>' +
          '<span class="fl-zahl">' + x.z.geraten + '× geraten</span></button></li>';
      });
      h += '</ol>';
    }
    return h || '<p class="leer">Noch keine Fehler und keine Rateklicks. Weiter so.</p>';
  }

  function richtigeAntwortText(q) {
    if (q.typ === 'lueckentext') return q.loesung_text || '—';
    var r = q.optionen.filter(function (o) { return o.richtig; });
    if (!r.length) return '—';
    if (r.some(function (o) { return o.ist_bild; })) return '(Strukturformel — siehe Bild)';
    return r.map(function (o) { return o.text; }).join(' · ');
  }

  // ======================================================== SIMULATION ====
  UI.registriere('simulation', function (haupt) {
    var pool = simPool();
    var h = '<section class="karte"><h2>Klausursimulation</h2>' +
      '<p class="lead">24 Aufgaben à 1 P (Teil A) + 17 à 2 P (Teil B) + 14 à max 3 P (Teil C) = 100 Punkte. ' +
      '120 Minuten, keine Lösungen zwischendurch, keine Minuspunkte — <b>lass kein Feld leer</b>.</p>' +
      '<div class="box box-grau"><div class="box-text">Die Simulation verändert deinen Lernstand nicht. ' +
      'Sie soll messen, nicht trainieren — sonst zählen geratene Treffer als „sitzt". ' +
      'Danach kannst du die falsch beantworteten Aufgaben in einer Übungssitzung nacharbeiten.</div></div>';
    h += '<div class="simopt"><label class="check"><input type="checkbox" id="simEcht"> ' +
      'Teil C nur aus den 14 echten Klausuraufgaben</label></div>';
    h += '<div class="trefferzeile">verfügbar: ' + pool.ab.length + ' Aufgaben Teil A/B · ' + pool.c.length + ' Teil C</div>';
    h += '<button class="knopf knopf-haupt breit" id="simStart">Simulation starten</button>';
    h += '<p class="klein">Lückentext-Aufgaben und die reinen Strukturformel-Bilder laufen hier nicht mit — ' +
      'sie sind im Klausurformat nicht als Single Choice ankreuzbar.</p>';
    h += '</section>';
    haupt.innerHTML = h;
    document.getElementById('simStart').onclick = function () {
      var nurEcht = document.getElementById('simEcht').checked;
      starteSimulation(nurEcht);
    };
  });

  function simPool() {
    var ab = Pool.teilAB().filter(function (q) {
      return q.typ === 'single_choice' && Frage.art(q) === 'single';
    });
    var c = Pool.teilC();
    return { ab: ab, c: c };
  }

  function starteSimulation(nurEcht) {
    var p = simPool();
    var c = nurEcht ? p.c.filter(function (q) { return q.id.indexOf('klausur-') === 0; }) : p.c;
    if (p.ab.length < 41 || c.length < 14) { UI.meldung('Zu wenige Fragen für eine volle Simulation.', 'fehler'); return; }
    var ab = U.mischen(p.ab).slice(0, 41);
    var cc = U.mischen(c).slice(0, 14);
    var ids = ab.concat(cc).map(function (q) { return q.id; });
    global.SIM = {
      ids: ids, pos: 0, antworten: {}, markiert: {},
      start: Date.now(), ende: Date.now() + 120 * 60 * 1000, fertig: false
    };
    try { sessionStorage.setItem('sim', JSON.stringify(global.SIM)); } catch (e) { }
    UI.gehe('simlauf');
  }

  UI.registriere('simlauf', function (haupt) {
    var sim = global.SIM;
    if (!sim) { UI.gehe('simulation'); return; }
    if (sim.pos >= sim.ids.length) { UI.gehe('simergebnis'); return; }
    var id = sim.ids[sim.pos];
    var q = Pool.nachId(id);
    var nr = sim.pos + 1;
    var teil = nr <= 24 ? 'A' : (nr <= 41 ? 'B' : 'C');
    var pkt = teil === 'A' ? 1 : (teil === 'B' ? 2 : 3);

    var kopf = U.el('div', 'laufkopf simkopf');
    kopf.innerHTML = '<div class="lk-oben"><span class="lk-titel">Aufgabe ' + nr + ' · Teil ' + teil + ' · ' + pkt + ' P</span>' +
      '<span class="simuhr" id="simuhr">--:--</span>' +
      '<button class="lk-stop" id="simStop">abgeben</button></div>' +
      '<div class="lk-bar"><div class="lk-fuell" style="width:' + (sim.pos / sim.ids.length * 100) + '%"></div></div>' +
      '<div class="simnav" id="simnav"></div>';
    haupt.appendChild(kopf);

    var karte = Frage.karte(q, {
      modus: 'pruefung',
      nummer: 'Aufgabe ' + nr + ' von 55',
      vorbelegt: sim.antworten[id] && sim.antworten[id].zustand,
      onWeiter: function (e) {
        sim.antworten[id] = { ergebnis: e, zustand: karte.holeZustand() };
        speichereSim();
        sim.pos++;
        if (sim.pos >= sim.ids.length) UI.gehe('simergebnis'); else UI.gehe('simlauf');
      }
    });
    haupt.appendChild(karte);
    UI.tastenZiel = karte;
    UI.wischen(karte, function () {
      var b = karte.querySelector('.knopf-haupt');
      if (b && !b.disabled) b.click();
    });

    // Navigationsleiste
    var nav = '';
    for (var i = 0; i < sim.ids.length; i++) {
      var beantwortet = !!sim.antworten[sim.ids[i]];
      nav += '<button class="simfeld' + (i === sim.pos ? ' sf-hier' : '') +
        (beantwortet ? ' sf-ok' : '') + (sim.markiert[sim.ids[i]] ? ' sf-mark' : '') +
        '" data-i="' + i + '">' + (i + 1) + '</button>';
    }
    document.getElementById('simnav').innerHTML = nav;
    haupt.querySelectorAll('.simfeld').forEach(function (b) {
      b.onclick = function () {
        sim.antworten[id] = { ergebnis: karte.holeErgebnis(), zustand: karte.holeZustand() };
        sim.pos = parseInt(b.getAttribute('data-i'), 10);
        speichereSim();
        UI.gehe('simlauf');
      };
    });

    document.getElementById('simStop').onclick = function () {
      sim.antworten[id] = { ergebnis: karte.holeErgebnis(), zustand: karte.holeZustand() };
      var offen = sim.ids.filter(function (x) { return !sim.antworten[x]; }).length;
      UI.bestaetigen('Abgeben?',
        offen ? offen + ' Aufgaben sind noch unbeantwortet. Keine Minuspunkte — leere Felder sind verschenkte Punkte.' : 'Alle Aufgaben bearbeitet.',
        'Abgeben', function () { UI.gehe('simergebnis'); });
    };

    // Uhr
    clearInterval(global._simT);
    global._simT = setInterval(function () {
      var el = document.getElementById('simuhr');
      if (!el) { clearInterval(global._simT); return; }
      var rest = sim.ende - Date.now();
      if (rest <= 0) { clearInterval(global._simT); UI.meldung('Zeit abgelaufen.', 'fehler'); UI.gehe('simergebnis'); return; }
      el.textContent = U.dauerMMSS(rest);
      el.className = 'simuhr' + (rest < 10 * 60 * 1000 ? ' simuhr-knapp' : '');
    }, 500);
  });

  function speichereSim() {
    try { sessionStorage.setItem('sim', JSON.stringify(global.SIM)); } catch (e) { }
  }

  UI.registriere('simergebnis', function (haupt) {
    clearInterval(global._simT);
    var sim = global.SIM;
    if (!sim) { UI.gehe('simulation'); return; }
    var teile = { A: { p: 0, max: 24, n: 0 }, B: { p: 0, max: 34, n: 0 }, C: { p: 0, max: 42, n: 0 } };
    var falsch = [];
    sim.ids.forEach(function (id, i) {
      var q = Pool.nachId(id);
      var teil = i < 24 ? 'A' : (i < 41 ? 'B' : 'C');
      var a = sim.antworten[id];
      var e = a && a.ergebnis;
      var p = 0;
      if (teil === 'C') p = e ? SRS.punkteTeilC(e.treffer || 0) : 0;
      else p = (e && e.ok) ? (teil === 'A' ? 1 : 2) : 0;
      teile[teil].p += p;
      teile[teil].n++;
      var voll = teil === 'C' ? 3 : (teil === 'A' ? 1 : 2);
      if (p < voll) falsch.push({ id: id, nr: i + 1, teil: teil, p: p, voll: voll });
    });
    var gesamt = teile.A.p + teile.B.p + teile.C.p;
    var dauer = Date.now() - sim.start;

    var h = '<section class="karte"><h2>Simulation — Ergebnis</h2>';
    h += '<div class="simgesamt"><span class="sg-zahl">' + gesamt + '</span><span class="sg-max">von 100 Punkten</span></div>';
    h += UI.balken(gesamt) ;
    h += '<div class="simbewertung">' + bewertung(gesamt) + '</div>';
    h += '<div class="simteile">' +
      simTeil('Teil A', teile.A.p, 24, '24 Aufgaben à 1 P') +
      simTeil('Teil B', teile.B.p, 34, '17 Aufgaben à 2 P') +
      simTeil('Teil C', teile.C.p, 42, '14 Aufgaben à max 3 P') +
      '</div>';
    h += '<div class="trefferzeile">Bearbeitungszeit ' + U.dauerMMSS(dauer) + ' von 120:00 · ' +
      'Bestehensgrenze relativ, zwischen 40 und 60 Punkten</div>';

    if (falsch.length) {
      h += '<h3>Nicht die volle Punktzahl (' + falsch.length + ')</h3><div class="liste">';
      falsch.forEach(function (x) {
        var q = Pool.nachId(x.id);
        h += '<button class="listenzeile" data-id="' + U.esc(x.id) + '">' +
          '<span class="lz-oben"><span class="lz-thema">Nr ' + x.nr + ' · Teil ' + x.teil + '</span>' +
          '<span class="chip chip-mini ' + (x.p ? 'chip-teil' : 'chip-warn') + '">' + x.p + ' / ' + x.voll + ' P</span></span>' +
          '<span class="lz-text">' + U.esc(q.frage.slice(0, 140)) + '</span></button>';
      });
      h += '</div>';
    }
    h += '<div class="knopfreihe">' +
      (falsch.length ? '<button class="knopf knopf-haupt" id="simUeben">Diese ' + falsch.length + ' Aufgaben üben</button>' : '') +
      '<button class="knopf knopf-leise" id="simNeu">Neue Simulation</button>' +
      '<button class="knopf knopf-leise" id="simHeim">Hauptmenü</button></div></section>';
    haupt.innerHTML = h;
    haupt.querySelectorAll('.listenzeile').forEach(function (b) {
      b.onclick = function () { UI.gehe('detail', b.getAttribute('data-id')); };
    });
    var su = document.getElementById('simUeben');
    if (su) su.onclick = function () {
      var fs = falsch.map(function (x) { return Pool.nachId(x.id); });
      global.SIM = null;
      starteListe('Nacharbeit Simulation', fs);
    };
    document.getElementById('simNeu').onclick = function () { global.SIM = null; UI.gehe('simulation'); };
    document.getElementById('simHeim').onclick = function () { global.SIM = null; UI.gehe('start'); };
  });

  function simTeil(name, p, max, sub) {
    var pr = U.prozent(p, max);
    return '<div class="st"><div class="st-kopf"><span>' + name + '</span>' +
      '<span class="st-p">' + p + ' / ' + max + ' P</span></div>' + UI.balken(pr) +
      '<div class="st-sub">' + U.esc(sub) + '</div></div>';
  }

  function bewertung(p) {
    if (p >= 60) return 'Über der oberen Bestehensgrenze. Das reicht sicher.';
    if (p >= 50) return 'Im Bereich der Bestehensgrenze — noch nicht sicher. Weiter.';
    if (p >= 40) return 'An der unteren Grenze. Das ist zu knapp, um sich darauf zu verlassen.';
    return 'Unter der Bestehensgrenze. Fällige Wiederholungen und Teil C haben jetzt Vorrang.';
  }

  // ========================================================== STAND ========
  UI.registriere('stand', function (haupt) {
    var fo = Stats.fortschritt();
    var beruehrt = Object.keys(St.daten.fragen).filter(function (k) {
      var z = St.daten.fragen[k]; return z && (z.versuche > 0 || z.ignoriert);
    }).length;

    var h = '<section class="karte"><h2>Lernstand übertragen</h2>' +
      '<p class="lead">Der Stand liegt auf jedem Gerät lokal. Zum Abgleich zwischen Handy und PC: ' +
      'hier kopieren, dort einfügen.</p>' +
      '<div class="trefferzeile">aktuell: ' + beruehrt + ' berührte Fragen · Teil A/B ' + fo.ab.prozent +
      ' % · Teil C ' + fo.c.prozent + ' %</div>' +
      '<button class="knopf knopf-haupt breit" id="sKopieren">Stand kopieren</button>' +
      '<textarea class="standfeld" id="sAnzeige" readonly rows="4" ' +
      'aria-label="Lernstand als Text"></textarea>' +
      '</section>';

    h += '<section class="karte"><h3>Stand einfügen</h3>' +
      '<p class="lead">Text hier einfügen. Es wird erst geprüft und eine Vorschau gezeigt — ' +
      'ein kaputter Text kann deinen vorhandenen Stand nicht zerstören.</p>' +
      '<textarea class="standfeld" id="sEingabe" rows="6" placeholder="Hier den kopierten Stand einfügen…"></textarea>' +
      '<button class="knopf knopf-haupt breit" id="sPruefen">Prüfen</button></section>';

    var bk = St.backupVorhanden();
    h += '<section class="karte"><h3>Sicherung &amp; Zurücksetzen</h3>';
    if (bk) {
      h += '<div class="trefferzeile">Automatische Sicherung vom ' + U.datumZeit(bk.erstellt) +
        ' mit ' + bk.fragen + ' Fragen.</div>' +
        '<button class="knopf knopf-leise breit" id="sBackup">Sicherung zurückspielen</button>';
    } else {
      h += '<div class="trefferzeile">Noch keine automatische Sicherung (wird alle 50 Antworten geschrieben).</div>';
    }
    h += '<button class="knopf knopf-rot breit" id="sReset">Kompletten Lernstand löschen</button></section>';

    haupt.innerHTML = h;
    document.getElementById('sKopieren').onclick = standKopieren;
    document.getElementById('sPruefen').onclick = function () {
      standPruefen(document.getElementById('sEingabe').value);
    };
    var bb = document.getElementById('sBackup');
    if (bb) bb.onclick = function () {
      UI.bestaetigen('Sicherung zurückspielen?', 'Der aktuelle Stand wird durch die Sicherung ersetzt.',
        'Zurückspielen', function () {
          if (St.backupZurueckspielen()) { UI.meldung('Sicherung übernommen.'); UI.gehe('start'); }
          else UI.meldung('Keine gültige Sicherung gefunden.', 'fehler');
        });
    };
    document.getElementById('sReset').onclick = function () {
      UI.bestaetigen('Alles löschen?', 'Der gesamte Lernstand wird gelöscht. Vorher wird eine Sicherung angelegt.',
        'Löschen', function () { St.allesZuruecksetzen(); UI.meldung('Lernstand gelöscht.'); UI.gehe('start'); });
    };
  });

  function standKopieren() {
    var text;
    try { text = St.exportText(); }
    catch (e) { UI.meldung('Export fehlgeschlagen: ' + e.message, 'fehler'); return; }
    var kb = Math.round(text.length / 1024);
    var feld = document.getElementById('sAnzeige');
    if (feld) feld.value = text;

    function fertig() {
      UI.dialog({
        titel: 'Stand kopiert',
        inhaltHTML: '<p>Der komplette Lernstand liegt jetzt in der Zwischenablage (' + kb + ' KB).</p>' +
          '<p class="klein">Auf dem anderen Gerät: Hauptmenü → „Stand einfügen" → einfügen → prüfen.</p>',
        knoepfe: [{ text: 'Gut', art: 'knopf-haupt' }]
      });
    }
    function fallback() {
      if (!feld) { UI.gehe('stand'); setTimeout(function () { standKopieren(); }, 50); return; }
      feld.focus(); feld.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { }
      if (ok) fertig();
      else UI.dialog({
        titel: 'Bitte von Hand kopieren',
        inhaltHTML: '<p>Das automatische Kopieren hat der Browser abgelehnt. Der Text ist im Feld markiert — ' +
          'mit Strg+C bzw. langem Tippen kopieren.</p>',
        knoepfe: [{ text: 'Verstanden', art: 'knopf-haupt' }]
      });
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(fertig, fallback);
    } else fallback();
  }

  function standPruefen(text) {
    var r = St.pruefeImport(text);
    if (!r.ok) {
      UI.dialog({
        titel: 'Import abgebrochen',
        inhaltHTML: '<p class="fehler">' + U.esc(r.fehler) + '</p>' +
          '<p class="klein">Dein vorhandener Lernstand wurde <b>nicht</b> verändert.</p>',
        knoepfe: [{ text: 'Verstanden', art: 'knopf-haupt' }]
      });
      return;
    }
    var b = r.bericht;
    var datum = b.datum ? U.datumZeit(Date.parse(b.datum)) : 'unbekannt';
    var warn = '';
    if (!b.katalogPasst) warn += '<p class="warnung">Der Stand wurde mit einer anderen Katalogversion erstellt. ' +
      'Fragen werden über ihre ID zugeordnet — das geht, aber prüfe die Zahlen.</p>';
    if (b.unbekannt) warn += '<p class="warnung">' + b.unbekannt + ' Einträge gehören zu Fragen, die dieser Katalog nicht kennt. Sie werden übersprungen.</p>';

    UI.dialog({
      titel: 'Vorschau',
      inhaltHTML: '<p><b>Stand vom ' + U.esc(datum) + '</b><br>' +
        b.gueltig + ' Fragen · ' + b.sitzt + ' davon „sitzt" · ' + b.prozent + ' % des freigegebenen Katalogs</p>' +
        warn + '<p>Dein aktueller Stand wird dabei <b>überschrieben</b> (eine Sicherung wird vorher angelegt).</p>',
      knoepfe: [
        { text: 'Abbrechen', art: 'knopf-leise' },
        {
          text: 'Übernehmen', art: 'knopf-haupt', fn: function () {
            try {
              St.uebernehmeImport(r.obj);
              UI.meldung('Stand übernommen.');
              UI.gehe('start');
            } catch (e) {
              UI.meldung('Übernahme fehlgeschlagen: ' + e.message, 'fehler');
            }
          }
        }
      ]
    });
  }

  // =========================================================== HILFE ========
  function hilfeDialog() {
    UI.dialog({
      titel: 'Tastatur & Hilfe',
      inhaltHTML:
        '<h4>Tastatur (PC)</h4><ul class="klein">' +
        '<li><b>1</b>–<b>5</b> — Antwort wählen · in Teil C die jeweilige Aussage umschalten (richtig → falsch → unsicher)</li>' +
        '<li><b>Leertaste</b> — Lösung zeigen</li>' +
        '<li><b>Enter</b> — prüfen bzw. weiter · in Teil C auswerten</li>' +
        '<li><b>G</b> — „war geraten"</li>' +
        '<li><b>Esc</b> — zurück zum Hauptmenü</li></ul>' +
        '<h4>Handy</h4><ul class="klein">' +
        '<li>Wischen nach links = weiter</li>' +
        '<li>Bild antippen = Vollbild</li>' +
        '<li>Zum Startbildschirm hinzufügen: im Browser-Menü „Zum Startbildschirm hinzufügen" (Android) bzw. Teilen → „Zum Home-Bildschirm" (iPhone). Danach öffnet sie sich wie eine App und läuft offline.</li></ul>' +
        '<h4>Lernlogik</h4><p class="klein">Eine Frage gilt als <b>sitzt</b>, wenn du sie <b>3× richtig an 3 verschiedenen Kalendertagen</b> hattest. ' +
        'Dreimal am selben Tag zählt als einmal. Nach einem Fehler kommt sie in 10 Minuten wieder, der Tageszähler bleibt aber stehen. ' +
        'Kein Intervall geht über den 23.08. hinaus.</p>',
      knoepfe: [{ text: 'Schließen', art: 'knopf-haupt' }]
    });
  }
  UI.hilfeDialog = hilfeDialog;

})(window);
