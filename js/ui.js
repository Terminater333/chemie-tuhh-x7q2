/** App-Huelle: Navigation, Kopfzeile, Dialoge, Meldungen, Bild-Vollbild. */
(function (global) {
  'use strict';

  var U = global.U;
  var UI = {};

  UI.routen = {};
  UI.aktuell = null;
  UI.tastenZiel = null;      // Element mit .taste(e) - z.B. eine Fragenkarte

  UI.registriere = function (name, fn) { UI.routen[name] = fn; };

  UI.gehe = function (name, param, ohneHistory) {
    var fn = UI.routen[name];
    if (!fn) { console.warn('Route unbekannt:', name); name = 'start'; fn = UI.routen.start; param = null; }
    UI.aktuell = { name: name, param: param };
    UI.tastenZiel = null;
    var haupt = document.getElementById('haupt');
    haupt.innerHTML = '';
    haupt.scrollTop = 0;
    window.scrollTo(0, 0);
    try {
      fn(haupt, param);
    } catch (e) {
      console.error(e);
      haupt.innerHTML = '<div class="karte"><h2>Fehler</h2><pre class="fehlertext">' +
        U.esc(e && e.stack || e) + '</pre>' +
        '<button class="knopf knopf-haupt" onclick="UI.gehe(\'start\')">Zurück zum Hauptmenü</button></div>';
    }
    if (!ohneHistory) {
      try { history.replaceState(null, '', '#' + name); } catch (e) { }
    }
    UI.kopf(name);
  };

  UI.neuZeichnen = function () {
    if (UI.aktuell) UI.gehe(UI.aktuell.name, UI.aktuell.param);
  };

  UI.kopf = function (name) {
    var k = document.getElementById('kopf');
    var zuHause = name === 'start';
    k.innerHTML =
      (zuHause
        ? '<span class="kopf-titel">Chemie TUHH</span>'
        : '<button class="kopf-zurueck" id="kzurueck" aria-label="Zurück">‹ Menü</button>') +
      '<span class="kopf-rest"></span>' +
      '<button class="kopf-icon" id="ktheme" aria-label="Hell/Dunkel umschalten" title="Hell/Dunkel">◐</button>';
    var b = document.getElementById('kzurueck');
    if (b) b.onclick = function () { UI.gehe('start'); };
    document.getElementById('ktheme').onclick = UI.themeUmschalten;
  };

  UI.themeUmschalten = function () {
    var hell = !global.St.einstellung('hell');
    global.St.einstellung('hell', hell);
    document.documentElement.setAttribute('data-theme', hell ? 'hell' : 'dunkel');
  };

  UI.themeAnwenden = function () {
    var hell = !!global.St.einstellung('hell');
    document.documentElement.setAttribute('data-theme', hell ? 'hell' : 'dunkel');
  };

  // ------------------------------------------------------------- Meldungen --
  UI.meldung = function (text, art) {
    var t = document.getElementById('toast');
    t.className = 'toast toast-' + (art || 'info') + ' toast-an';
    t.textContent = text;
    clearTimeout(UI._toastT);
    UI._toastT = setTimeout(function () { t.className = 'toast'; }, art === 'fehler' ? 6000 : 3000);
  };

  // --------------------------------------------------------------- Dialoge --
  /** dialog({titel, inhaltHTML, knoepfe:[{text, art, fn}]}) -> schliessen() */
  UI.dialog = function (cfg) {
    var alt = document.getElementById('dialog');
    if (alt) alt.remove();
    var d = U.el('div', 'dialog-hg');
    d.id = 'dialog';
    var knoepfe = (cfg.knoepfe || []).map(function (k, i) {
      return '<button class="knopf ' + (k.art || 'knopf-leise') + '" data-i="' + i + '">' + U.esc(k.text) + '</button>';
    }).join('');
    d.innerHTML = '<div class="dialog" role="dialog" aria-modal="true">' +
      '<h3>' + U.esc(cfg.titel || '') + '</h3>' +
      '<div class="dialog-inhalt">' + (cfg.inhaltHTML || '') + '</div>' +
      '<div class="dialog-knoepfe">' + knoepfe + '</div></div>';
    document.body.appendChild(d);
    function schliessen() { d.remove(); }
    d.querySelectorAll('.dialog-knoepfe .knopf').forEach(function (b) {
      b.onclick = function () {
        var k = cfg.knoepfe[parseInt(b.getAttribute('data-i'), 10)];
        if (!k.fn || k.fn(d) !== false) schliessen();
      };
    });
    d.onclick = function (e) { if (e.target === d && cfg.schliessbar !== false) schliessen(); };
    if (cfg.nachAufbau) cfg.nachAufbau(d);
    return schliessen;
  };

  UI.bestaetigen = function (titel, text, jaText, fn) {
    UI.dialog({
      titel: titel,
      inhaltHTML: '<p>' + U.esc(text) + '</p>',
      knoepfe: [
        { text: 'Abbrechen', art: 'knopf-leise' },
        { text: jaText, art: 'knopf-rot', fn: fn }
      ]
    });
  };

  // ---------------------------------------------------------- Bild-Vollbild --
  UI.bildVollbild = function (src) {
    var v = U.el('div', 'vollbild');
    v.innerHTML = '<img src="' + U.esc(src) + '" alt="Vergrößerte Ansicht">' +
      '<button class="vollbild-zu" aria-label="Schließen">✕</button>';
    v.onclick = function () { v.remove(); };
    document.body.appendChild(v);
  };

  // ---------------------------------------------------------- Bausteine ------
  UI.balken = function (prozent, klasse) {
    return '<div class="bar ' + (klasse || '') + '"><div class="bar-fuell bar-' + U.ampel(prozent) +
      '" style="width:' + Math.max(0, Math.min(100, prozent)) + '%"></div></div>';
  };

  UI.kachel = function (cfg) {
    return '<button class="kachel ' + (cfg.klasse || '') + '" data-ziel="' + U.esc(cfg.ziel || '') + '"' +
      (cfg.param ? ' data-param="' + U.esc(cfg.param) + '"' : '') + '>' +
      '<span class="kachel-icon">' + (cfg.icon || '') + '</span>' +
      '<span class="kachel-body"><span class="kachel-titel">' + U.esc(cfg.titel) + '</span>' +
      '<span class="kachel-text">' + U.esc(cfg.text || '') + '</span></span>' +
      (cfg.zahl != null ? '<span class="kachel-zahl">' + U.esc(cfg.zahl) + '</span>' : '') +
      '</button>';
  };

  UI.kachelnVerdrahten = function (wurzel) {
    wurzel.querySelectorAll('.kachel[data-ziel]').forEach(function (b) {
      b.onclick = function () {
        var p = b.getAttribute('data-param');
        UI.gehe(b.getAttribute('data-ziel'), p || null);
      };
    });
  };

  // -------------------------------------------------------------- Wischen ---
  /** Wisch nach links = weiter. Nur horizontal, nur wenn deutlich. */
  UI.wischen = function (el, nachLinks) {
    var x0 = null, y0 = null;
    el.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) { x0 = null; return; }
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
    }, { passive: true });
    el.addEventListener('touchend', function (e) {
      if (x0 === null || !e.changedTouches.length) return;
      var dx = e.changedTouches[0].clientX - x0;
      var dy = e.changedTouches[0].clientY - y0;
      if (dx < -70 && Math.abs(dy) < 60) nachLinks();
      x0 = null;
    }, { passive: true });
  };

  global.UI = UI;
})(window);
