/**
 * Die Fragenkarte. Rendert eine Frage, nimmt die Antwort entgegen, zeigt die
 * Loesung. Wird von allen Modi benutzt (Fahrschule, Teil C, freies Ueben,
 * Simulation, Fragen-Detail).
 *
 * Nichts am Katalog wird umgeschrieben: Formeln kommen 1:1 als Unicode-Text
 * ins DOM, Bilder 1:1 aus bilder/.
 */
(function (global) {
  'use strict';

  var U = global.U, SRS = global.SRS;
  var F = {};

  // --------------------------------------------------------------- Quellen --
  var QUELLEN = {
    'ilias': { label: 'offiziell', klasse: 'q-ilias', titel: 'ILIAS-Musterlösung (angekreuzte Checkbox)' },
    'klausur': { label: 'echte Klausur', klasse: 'q-klausur', titel: 'Klausur WS25-26, offizielle Musterlösung' },
    'altklausur': { label: 'Altklausur', klasse: 'q-alt', titel: 'Altklausur, Lösung von zwei unabhängigen Prüfern bestimmt' },
    'uebung': { label: 'Übung Teil C · keine echte Klausuraufgabe', klasse: 'q-uebung', titel: 'Generiert, Stoff aus Repetitorium/Skript. Format der echten Teil-C-Aufgaben.' }
  };

  F.quelle = function (q) {
    var p = String(q.id).split('-')[0];
    return QUELLEN[p] || { label: 'unbekannt', klasse: 'q-ilias', titel: '' };
  };

  /** 'single' | 'bild' | 'lueckentext' | 'teilc' */
  F.art = function (q) {
    if (q.typ === 'multiple_choice') return 'teilc';
    if (q.typ === 'lueckentext') return 'lueckentext';
    if (q.bild && q.optionen.length && q.optionen.every(function (o) { return o.ist_bild; })) return 'bild';
    return 'single';
  };

  F.teilLabel = function (q) {
    return q.klausurteil === 'C' ? 'Teil C' : 'Teil A/B';
  };

  // ------------------------------------------------ Erklaerung je Aussage ---
  /**
   * Bei den generierten Teil-C-Aufgaben steht die Begruendung fuer alle fuenf
   * Aussagen als ein Text in erklaerung.warum, mit "a) ... · b) ..." gegliedert.
   * Wir zerlegen das, damit die Begruendung an der richtigen Aussage steht -
   * die Reihenfolge wird ja gemischt.
   */
  F.warumJeAussage = function (q) {
    if (!q.erklaerung || !q.erklaerung.warum) return null;
    var t = String(q.erklaerung.warum);
    var re = /(?:^|[·•]\s*)([a-e])\)\s*/g;
    var treffer = [], m;
    while ((m = re.exec(t)) !== null) treffer.push({ b: m[1], start: m.index, ende: re.lastIndex });
    if (treffer.length !== 5) return null;
    var soll = ['a', 'b', 'c', 'd', 'e'];
    for (var i = 0; i < 5; i++) if (treffer[i].b !== soll[i]) return null;
    var teile = [];
    for (var j = 0; j < 5; j++) {
      var bis = j < 4 ? treffer[j + 1].start : t.length;
      teile.push(t.slice(treffer[j].ende, bis).replace(/\s*[·•]\s*$/, '').trim());
    }
    return teile;
  };

  // ------------------------------------------------------------- Bausteine --
  function box(klasse, titel, text) {
    return '<div class="box ' + klasse + '">' +
      (titel ? '<div class="box-titel">' + U.esc(titel) + '</div>' : '') +
      '<div class="box-text">' + U.esc(text) + '</div></div>';
  }

  function metaZeile(q) {
    var qu = F.quelle(q);
    var h = '<div class="fmeta">';
    h += '<span class="chip ' + qu.klasse + '" title="' + U.esc(qu.titel) + '">' + U.esc(qu.label) + '</span>';
    h += '<span class="chip chip-teil">' + U.esc(F.teilLabel(q)) + '</span>';
    h += '<span class="chip chip-thema">' + U.esc(q.thema_nr + ' ' + q.thema) + '</span>';
    if (!q.geprueft) h += '<span class="chip chip-warn">nicht freigegeben</span>';
    h += '</div>';
    return h;
  }

  function zusatzInfos(q, phase) {
    var h = '';
    // hinweis: immer sichtbar, gelb, nicht ausblendbar
    if (q.hinweis) h += box('box-gelb', 'Hinweis — offizielle Lösung fachlich strittig', q.hinweis);
    if (phase === 'loesung') {
      if (q.anmerkung && q.anmerkung.length) {
        h += box('box-orange', 'Anmerkung aus der Fachprüfung', [].concat(q.anmerkung).join('\n\n'));
      }
      if (q.notiz && String(q.notiz).trim()) {
        h += box('box-grau', 'Notiz zur Erfassung', [].concat(q.notiz).join('\n'));
      }
      if (!q.geprueft && q.pruefung) {
        h += box('box-rot', 'Problemfall: ' + (q.pruefung.kategorie || ''), q.pruefung.hinweis +
          (q.pruefung.korrekt_waere ? '\n\nKorrekt wäre: ' + q.pruefung.korrekt_waere : ''));
      }
    }
    return h;
  }

  function erklaerungBlock(q) {
    if (!q.erklaerung) return '';
    var e = q.erklaerung, h = '';
    if (e.warum) h += box('box-blau', 'Warum', e.warum);
    if (e.regel) h += box('box-gruen', 'Regel — die überträgst du auf Teil C', e.regel);
    if (e.falle) h += box('box-lila', 'Falle', e.falle);
    return h;
  }

  // ------------------------------------------------------------ Karte bauen --
  /**
   * opts:
   *   modus:    'lernen' (Feedback sofort) | 'pruefung' (kein Feedback) | 'ansicht' (alles offen)
   *   nummer:   optionale Anzeige "12 / 47"
   *   vorbelegt: Antwort aus einer frueheren Runde (Simulation: zurueckblaettern)
   *   onAntwort(ergebnis): wird gerufen, sobald bewertet wurde
   *   onWeiter(ergebnis):  wird gerufen, wenn der Nutzer weitergeht
   */
  F.karte = function (q, opts) {
    opts = opts || {};
    var art = F.art(q);
    var wurzel = U.el('div', 'karte');
    var phase = opts.modus === 'ansicht' ? 'loesung' : 'frage';
    var reihenfolge = null;      // Anzeige-Index -> Katalog-Index
    var auswahl = null;          // single: Katalog-Index
    var cAuswahl = null;         // teilc: Katalog-Index -> 'r'|'f'|'u'
    var geraten = false;
    var ergebnis = null;
    var eingabe = '';

    // Reihenfolge festlegen (bei JEDEM Durchlauf neu)
    if (art === 'single' || art === 'bild') reihenfolge = U.optionsReihenfolge(q.optionen);
    if (art === 'teilc') reihenfolge = U.mischen(q.optionen.map(function (_, i) { return i; }));
    if (art === 'teilc') { cAuswahl = {}; }

    if (opts.vorbelegt) {
      if (opts.vorbelegt.reihenfolge) reihenfolge = opts.vorbelegt.reihenfolge;
      if (opts.vorbelegt.auswahl !== undefined) auswahl = opts.vorbelegt.auswahl;
      if (opts.vorbelegt.cAuswahl) cAuswahl = opts.vorbelegt.cAuswahl;
      if (opts.vorbelegt.eingabe) eingabe = opts.vorbelegt.eingabe;
      if (opts.vorbelegt.geraten) geraten = opts.vorbelegt.geraten;
    }

    function richtigeIndizes() {
      var r = [];
      q.optionen.forEach(function (o, i) { if (o.richtig) r.push(i); });
      return r;
    }

    // ------------------------------------------------------------- Zeichnen --
    function zeichne() {
      var h = '';
      if (opts.nummer) h += '<div class="fnummer">' + U.esc(opts.nummer) + '</div>';
      h += metaZeile(q);
      h += '<div class="ftext">' + U.esc(q.frage) + '</div>';
      h += zusatzInfos(q, phase);

      if (art === 'single') h += singleHTML();
      else if (art === 'bild') h += bildHTML();
      else if (art === 'lueckentext') h += lueckeHTML();
      else if (art === 'teilc') h += teilcHTML();

      h += '<div class="faktion"></div>';
      wurzel.innerHTML = h;
      verdrahte();
      aktionen();
    }

    // ---------------------------------------------------------- Single Choice
    function singleHTML() {
      var h = '<div class="optionen" role="radiogroup">';
      reihenfolge.forEach(function (ki, pos) {
        var o = q.optionen[ki];
        var kl = 'opt';
        if (phase !== 'frage') {
          if (o.richtig) kl += ' opt-richtig';
          else if (auswahl === ki) kl += ' opt-falsch';
        } else if (auswahl === ki) kl += ' opt-gewaehlt';
        h += '<button type="button" class="' + kl + '" data-ki="' + ki + '"' +
          (phase !== 'frage' ? ' disabled' : '') + '>' +
          '<span class="opt-nr">' + (pos + 1) + '</span>' +
          '<span class="opt-text">' + U.esc(o.text) + '</span>' +
          (phase !== 'frage' && o.richtig ? '<span class="opt-marke">richtig</span>' : '') +
          (phase !== 'frage' && !o.richtig && auswahl === ki ? '<span class="opt-marke">deine Antwort</span>' : '') +
          '</button>';
      });
      h += '</div>';
      // Die 4 Fragen mit Text-Optionen UND Grafik: die Grafik zeigt auch die
      // markierte Loesung, deshalb vor dem Antworten nur auf Wunsch.
      if (q.bild) {
        if (phase === 'frage') {
          h += '<button type="button" class="knopf knopf-leise" id="bildZeigen">Strukturformel einblenden (zeigt auch die Lösung)</button>';
        } else {
          h += bildAnzeige();
        }
      }
      if (phase !== 'frage') h += erklaerungBlock(q);
      return h;
    }

    // ------------------------------------------------ Frage mit Bild-Optionen
    function bildAnzeige() {
      return '<figure class="fbild">' +
        '<img src="' + U.esc(U.bildQuelle(q.bild)) + '" alt="Original-Ausschnitt zu Frage ' + U.esc(q.id) + '" loading="lazy">' +
        '<figcaption>Original-Ausschnitt · die richtige Antwort ist angekreuzt · zum Vergrößern tippen</figcaption>' +
        '</figure>';
    }

    function bildHTML() {
      if (phase === 'frage') {
        return '<div class="hinweiszeile">Alle vier Antwortmöglichkeiten sind Strukturformeln. ' +
          'Überleg dir die Antwort, dann Lösung aufdecken.</div>';
      }
      return bildAnzeige() + erklaerungBlock(q);
    }

    // ---------------------------------------------------------- Lückentext --
    function lueckeHTML() {
      var h = '<div class="lueckenfeld">' +
        '<input type="text" id="lueckeInput" inputmode="text" autocomplete="off" autocapitalize="off" ' +
        'spellcheck="false" placeholder="Antwort eingeben" value="' + U.esc(eingabe) + '"' +
        (phase !== 'frage' ? ' disabled' : '') + '></div>';
      if (phase !== 'frage') {
        var ok = U.textStimmt(eingabe, q.loesung_text);
        h += '<div class="loesungszeile ' + (ok ? 'ok' : 'nok') + '">' +
          '<span class="ll-label">Richtige Antwort</span>' +
          '<span class="ll-wert">' + U.esc(q.loesung_text) + '</span></div>';
        if (!ok) h += '<div class="loesungszeile nok"><span class="ll-label">Deine Eingabe</span>' +
          '<span class="ll-wert">' + U.esc(eingabe || '—') + '</span></div>';
        h += erklaerungBlock(q);
      }
      return h;
    }

    // -------------------------------------------------------------- Teil C --
    function teilcHTML() {
      var je = F.warumJeAussage(q);
      var h = '<div class="cinfo">5 Aussagen · jede einzeln beurteilen · ' +
        '5 richtig = 3 P · 4 = 2 P · 3 = 1 P · darunter 0 P</div>';
      h += '<div class="aussagen">';
      reihenfolge.forEach(function (ki, pos) {
        var o = q.optionen[ki];
        var w = cAuswahl[ki] || null;
        var richtig = !!o.richtig;
        var stimmt = (w === 'r') === richtig && (w === 'r' || w === 'f');
        var kl = 'aussage';
        if (phase !== 'frage') kl += stimmt ? ' aus-ok' : ' aus-nok';
        h += '<div class="' + kl + '" data-ki="' + ki + '">';
        h += '<div class="aus-kopf"><span class="aus-nr">' + (pos + 1) + '</span>' +
          '<span class="aus-text">' + U.esc(o.text) + '</span></div>';
        if (phase === 'frage') {
          h += '<div class="aus-wahl">' +
            btn('r', 'richtig', w) + btn('f', 'falsch', w) + btn('u', 'unsicher', w) +
            '</div>';
        } else {
          h += '<div class="aus-ergebnis">' +
            '<span class="aus-soll ' + (richtig ? 'soll-r' : 'soll-f') + '">tatsächlich ' + (richtig ? 'richtig' : 'falsch') + '</span>' +
            '<span class="aus-deine">deine Beurteilung: ' + (w === 'r' ? 'richtig' : w === 'f' ? 'falsch' : w === 'u' ? 'unsicher' : 'nichts') + '</span>' +
            '<span class="aus-urteil">' + (stimmt ? '✓' : '✗') + '</span></div>';
          if (je) h += '<div class="aus-warum">' + U.esc(je[ki]) + '</div>';
        }
        h += '</div>';
        function btn(wert, text, aktiv) {
          return '<button type="button" class="wbtn' + (aktiv === wert ? ' wbtn-an w-' + wert : '') +
            '" data-w="' + wert + '" data-ki="' + ki + '">' + text + '</button>';
        }
      });
      h += '</div>';
      if (phase !== 'frage') {
        var res = bewerteTeilC();
        h += '<div class="cpunkte cp-' + res.punkte + '">' +
          '<span class="cp-zahl">' + res.punkte + ' von 3 Punkten</span>' +
          '<span class="cp-text">' + res.treffer + ' von 5 Aussagen richtig beurteilt</span></div>';
        if (!je) h += erklaerungBlock(q);
        else {
          if (q.erklaerung && q.erklaerung.regel) h += box('box-gruen', 'Regel — die überträgst du auf Teil C', q.erklaerung.regel);
          if (q.erklaerung && q.erklaerung.falle) h += box('box-lila', 'Falle', q.erklaerung.falle);
        }
      }
      return h;
    }

    function bewerteTeilC() {
      var treffer = 0;
      q.optionen.forEach(function (o, i) {
        var w = cAuswahl[i];
        if ((w === 'r' && o.richtig) || (w === 'f' && !o.richtig)) treffer++;
      });
      return { treffer: treffer, punkte: SRS.punkteTeilC(treffer) };
    }

    // ------------------------------------------------------------ Aktionen --
    function aktionen() {
      var leiste = wurzel.querySelector('.faktion');
      if (!leiste) return;
      var h = '';
      if (opts.modus === 'ansicht') { leiste.innerHTML = ''; return; }

      if (phase === 'frage') {
        if (art === 'bild') {
          h += '<button type="button" class="knopf knopf-haupt" id="aufdecken">Lösung aufdecken</button>';
        } else if (art === 'teilc') {
          var offen = 5 - Object.keys(cAuswahl).length;
          h += '<button type="button" class="knopf knopf-haupt" id="auswerten">' +
            (opts.modus === 'pruefung' ? 'Antwort merken &amp; weiter' : 'Auswerten') +
            (offen > 0 ? ' <span class="knopf-sub">' + offen + ' offen</span>' : '') + '</button>';
        } else if (art === 'lueckentext') {
          h += '<button type="button" class="knopf knopf-haupt" id="pruefen">' +
            (opts.modus === 'pruefung' ? 'Weiter' : 'Prüfen') + '</button>';
        } else {
          h += '<button type="button" class="knopf knopf-haupt" id="pruefen"' +
            (auswahl === null ? ' disabled' : '') + '>' +
            (opts.modus === 'pruefung' ? 'Weiter' : 'Antwort prüfen') + '</button>';
        }
        if (opts.modus === 'lernen' && art !== 'bild') {
          h += '<button type="button" class="knopf knopf-leise' + (geraten ? ' knopf-an' : '') +
            '" id="geraten" title="Taste G">' + (geraten ? '✓ war geraten' : 'war geraten') + '</button>';
        }
      } else {
        if (art === 'bild') {
          h += '<button type="button" class="knopf knopf-gruen" id="verstanden">verstanden</button>';
          h += '<button type="button" class="knopf knopf-rot" id="nichtverstanden">nicht verstanden</button>';
        } else {
          h += '<button type="button" class="knopf knopf-haupt" id="weiter">Weiter</button>';
        }
      }
      leiste.innerHTML = h;

      var g = leiste.querySelector('#geraten');
      if (g) g.onclick = function () { geraten = !geraten; aktionen(); };
      var p = leiste.querySelector('#pruefen');
      if (p) p.onclick = pruefen;
      var a = leiste.querySelector('#auswerten');
      if (a) a.onclick = pruefen;
      var af = leiste.querySelector('#aufdecken');
      if (af) af.onclick = function () { phase = 'loesung'; zeichne(); };
      var w = leiste.querySelector('#weiter');
      if (w) w.onclick = weiter;
      var v = leiste.querySelector('#verstanden');
      if (v) v.onclick = function () { bildErgebnis(true); };
      var nv = leiste.querySelector('#nichtverstanden');
      if (nv) nv.onclick = function () { bildErgebnis(false); };
    }

    function verdrahte() {
      wurzel.querySelectorAll('.opt').forEach(function (b) {
        b.onclick = function () {
          if (phase !== 'frage') return;
          auswahl = parseInt(b.getAttribute('data-ki'), 10);
          wurzel.querySelectorAll('.opt').forEach(function (x) { x.classList.remove('opt-gewaehlt'); });
          b.classList.add('opt-gewaehlt');
          aktionen();
        };
      });
      wurzel.querySelectorAll('.wbtn').forEach(function (b) {
        b.onclick = function () {
          if (phase !== 'frage') return;
          var ki = parseInt(b.getAttribute('data-ki'), 10);
          var wert = b.getAttribute('data-w');
          cAuswahl[ki] = (cAuswahl[ki] === wert) ? undefined : wert;
          if (cAuswahl[ki] === undefined) delete cAuswahl[ki];
          zeichneAussagen();
          aktionen();
        };
      });
      var bz = wurzel.querySelector('#bildZeigen');
      if (bz) bz.onclick = function () {
        var f = U.el('div', '', bildAnzeige());
        bz.parentNode.replaceChild(f.firstChild, bz);
        bildZoomVerdrahten();
      };
      var li = wurzel.querySelector('#lueckeInput');
      if (li) {
        li.oninput = function () { eingabe = li.value; };
        li.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); pruefen(); } };
      }
      bildZoomVerdrahten();
    }

    function bildZoomVerdrahten() {
      wurzel.querySelectorAll('.fbild img').forEach(function (img) {
        img.onclick = function () { global.UI.bildVollbild(img.src); };
      });
    }

    function zeichneAussagen() {
      wurzel.querySelectorAll('.aussage').forEach(function (el) {
        var ki = parseInt(el.getAttribute('data-ki'), 10);
        el.querySelectorAll('.wbtn').forEach(function (b) {
          var an = cAuswahl[ki] === b.getAttribute('data-w');
          b.className = 'wbtn' + (an ? ' wbtn-an w-' + b.getAttribute('data-w') : '');
        });
      });
    }

    // ---------------------------------------------------------- Auswertung --
    function pruefen() {
      if (art === 'single' && auswahl === null) return;
      if (art === 'lueckentext') {
        var li = wurzel.querySelector('#lueckeInput');
        if (li) eingabe = li.value;
      }
      ergebnis = baueErgebnis();
      if (opts.modus === 'pruefung') { weiter(); return; }
      phase = 'loesung';
      zeichne();
      if (opts.onAntwort) opts.onAntwort(ergebnis);
      wurzel.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }

    function bildErgebnis(verstanden) {
      ergebnis = {
        id: q.id, art: art, ok: verstanden, geraten: false,
        punkte: verstanden ? 1 : 0, maxPunkte: 1,
        reihenfolge: reihenfolge
      };
      if (opts.onAntwort) opts.onAntwort(ergebnis);
      weiter();
    }

    function baueErgebnis() {
      var e = { id: q.id, art: art, geraten: geraten, reihenfolge: reihenfolge };
      if (art === 'teilc') {
        var r = bewerteTeilC();
        e.treffer = r.treffer;
        e.punkte = r.punkte;
        e.maxPunkte = 3;
        e.ok = r.treffer === 5;      // "sitzt" nur bei 5 von 5
        e.cAuswahl = cAuswahl;
      } else if (art === 'lueckentext') {
        e.ok = U.textStimmt(eingabe, q.loesung_text);
        e.eingabe = eingabe;
        e.punkte = e.ok ? 1 : 0; e.maxPunkte = 1;
      } else {
        e.ok = auswahl !== null && !!q.optionen[auswahl] && !!q.optionen[auswahl].richtig;
        e.auswahl = auswahl;
        e.punkte = e.ok ? 1 : 0; e.maxPunkte = 1;
      }
      return e;
    }

    function weiter() {
      if (!ergebnis) ergebnis = baueErgebnis();
      if (opts.onWeiter) opts.onWeiter(ergebnis);
    }

    // ------------------------------------------------------------ Tastatur --
    wurzel.taste = function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return false;
      var ziel = e.target && e.target.tagName;
      var imFeld = ziel === 'INPUT' || ziel === 'TEXTAREA';
      var k = e.key;

      if (phase === 'frage') {
        if (/^[1-5]$/.test(k) && !imFeld) {
          var pos = parseInt(k, 10) - 1;
          if (art === 'teilc') {
            if (pos >= reihenfolge.length) return false;
            var ki = reihenfolge[pos];
            var folge = { undefined: 'r', 'r': 'f', 'f': 'u', 'u': undefined };
            var neu = folge[cAuswahl[ki]];
            if (neu === undefined) delete cAuswahl[ki]; else cAuswahl[ki] = neu;
            zeichneAussagen(); aktionen();
            return true;
          }
          if ((art === 'single') && pos < reihenfolge.length) {
            auswahl = reihenfolge[pos];
            wurzel.querySelectorAll('.opt').forEach(function (x, i) {
              x.classList.toggle('opt-gewaehlt', i === pos);
            });
            aktionen();
            return true;
          }
        }
        if ((k === 'g' || k === 'G') && !imFeld && opts.modus === 'lernen' && art !== 'bild') {
          geraten = !geraten; aktionen(); return true;
        }
        if (k === ' ' && !imFeld) { pruefen(); return true; }
        if (k === 'Enter') { pruefen(); return true; }
      } else {
        if (art === 'bild') {
          if (k === 'Enter' || k === '1') { bildErgebnis(true); return true; }
          if (k === '2') { bildErgebnis(false); return true; }
        } else if (k === 'Enter' || k === ' ') { weiter(); return true; }
      }
      return false;
    };

    wurzel.holeErgebnis = function () { return ergebnis || baueErgebnis(); };
    wurzel.holeZustand = function () {
      return { reihenfolge: reihenfolge, auswahl: auswahl, cAuswahl: cAuswahl, eingabe: eingabe, geraten: geraten };
    };

    zeichne();
    return wurzel;
  };

  global.Frage = F;
})(window);
