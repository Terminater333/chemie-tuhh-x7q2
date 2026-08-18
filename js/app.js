/** Startpunkt: Zustand laden, Tastatur, Routing, Service Worker. */
(function (global) {
  'use strict';

  var U = global.U, St = global.St, UI = global.UI;

  function start() {
    if (!global.KATALOG || !global.KATALOG.fragen || !global.KATALOG.fragen.length) {
      document.getElementById('haupt').innerHTML =
        '<div class="karte"><h2>Katalog fehlt</h2><p>Die Datei <code>data/katalog.js</code> konnte nicht geladen werden. ' +
        'Bei geöffnetem Browser-Cache: Seite einmal neu laden.</p></div>';
      return;
    }

    St.laden();
    UI.themeAnwenden();

    if (St.defektBeimLaden) {
      var bk = St.backupVorhanden();
      UI.dialog({
        titel: 'Lernstand nicht lesbar',
        inhaltHTML: '<p>Der gespeicherte Lernstand war beschädigt.</p>' +
          (bk ? '<p>Es gibt eine Sicherung vom <b>' + U.esc(U.datumZeit(bk.erstellt)) + '</b> mit ' +
            bk.fragen + ' Fragen. Zurückspielen?</p>'
              : '<p>Es gibt keine Sicherung. Die App startet mit leerem Stand.</p>'),
        schliessbar: false,
        knoepfe: bk
          ? [{ text: 'Leer starten', art: 'knopf-leise' },
             { text: 'Sicherung zurückspielen', art: 'knopf-haupt', fn: function () { St.backupZurueckspielen(); UI.gehe('start'); } }]
          : [{ text: 'Verstanden', art: 'knopf-haupt' }]
      });
    }

    // laufende Simulation aus dieser Browsersitzung wiederherstellen
    try {
      var s = sessionStorage.getItem('sim');
      if (s) {
        var sim = JSON.parse(s);
        if (sim && sim.ids && Date.now() < sim.ende) global.SIM = sim;
        else sessionStorage.removeItem('sim');
      }
    } catch (e) { }

    // Tastatur
    document.addEventListener('keydown', function (e) {
      if (document.getElementById('dialog')) {
        if (e.key === 'Escape') document.getElementById('dialog').remove();
        return;
      }
      var vb = document.querySelector('.vollbild');
      if (vb) { if (e.key === 'Escape') vb.remove(); return; }
      if (e.key === 'Escape') {
        if (UI.aktuell && UI.aktuell.name !== 'start') { UI.gehe('start'); e.preventDefault(); }
        return;
      }
      if (UI.tastenZiel && typeof UI.tastenZiel.taste === 'function') {
        if (UI.tastenZiel.taste(e)) e.preventDefault();
      }
    });

    // Route aus dem Hash (nur die harmlosen Einstiege)
    var erlaubt = { start: 1, fallen: 1, themen: 1, teilc: 1, kompendium: 1, frei: 1, suche: 1, simulation: 1, stand: 1, problem: 1 };
    var h = (location.hash || '').replace('#', '');
    UI.gehe(erlaubt[h] ? h : 'start');

    // Vor dem Schliessen den Sitzungsstand sichern
    window.addEventListener('beforeunload', function () {
      if (global.Sitzung && global.Sitzung.aktuell) global.Sitzung.speichern();
      St.speichern();
    });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') St.speichern();
    });

    // Service Worker
    if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
      navigator.serviceWorker.register('./sw.js').then(function (reg) {
        // Neue Fassung da? Einmal automatisch neu laden, damit das Handy nicht
        // ewig auf einem alten Stand haengen bleibt.
        reg.addEventListener('updatefound', function () {
          var neu = reg.installing;
          if (!neu) return;
          neu.addEventListener('statechange', function () {
            if (neu.state === 'installed' && navigator.serviceWorker.controller) {
              UI.meldung('Neue Fassung geladen.');
              setTimeout(function () { location.reload(); }, 800);
            }
          });
        });
        reg.update();
      }).catch(function (e) {
        console.warn('Service Worker nicht registriert:', e);
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})(window);
