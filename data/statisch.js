/* Statische Inhalte: Fallen-Seite (aus FALLEN.md, Wortlaut unveraendert)
   und die Themen-Prioritaeten aus TEIL_C_LEITFADEN.md. */

window.STATISCH = {

  // ---------------------------------------------------------------- FALLEN --
  // Abschnitt 3 ist dynamisch und wird von der App berechnet (siehe views.js).
  fallen: {
    titel: 'Fallen — was dich Punkte kostet',
    vorspann: 'Kurzliste. Zwei Minuten Lesezeit. Am Klausurmorgen nochmal durchgehen.',
    abschnitte: [
      {
        nr: 1,
        titel: 'Prüfungstechnik — kostet die meisten Punkte',
        bloecke: [
          { typ: 'liste', punkte: [
            '**Kein Feld leer lassen.** Es gibt keine Minuspunkte. Raten ist immer besser als nichts.',
            '**Teil C: immer alle 5 Aussagen ankreuzen.** Nichts angekreuzt = 0 P. Schon 3 von 5 richtig beurteilt gibt 1 P.',
            '**„Welche Aussage ist FALSCH?"** — die häufigste Frageform im Pool. Gesucht ist die falsche Aussage. Lies die Frage zu Ende, bevor du auf die erste plausible Antwort springst.',
            '**2,2 Minuten pro Aufgabe.** Hängen bleiben kostet dich Aufgaben am Ende. Markieren, weiter, am Schluss zurück.'
          ]}
        ]
      },
      {
        nr: 2,
        titel: 'Verwechslungspaare — fast gleiche Fragen, andere Antwort',
        bloecke: [
          { typ: 'text', text: 'Der Pool enthält gezielt Paare, die sich in **einem Wort** unterscheiden. Genau hier verliert man Punkte, ohne es zu merken.' },

          { typ: 'unter', titel: 'Organische Mechanismen (Thema 27) — die gefährlichste Gruppe' },
          { typ: 'paare', zeilen: [
            { links: 'Alk**a**ne', rechts: 'radikalische Substitution', zusatz: 'energiereiche Strahlung' },
            { links: 'Alk**e**ne', rechts: 'elektrophile **Addition**', zusatz: '—' },
            { links: 'Aromaten', rechts: 'elektrophile **Substitution**', zusatz: 'Katalysator (Lewis-Säure)' }
          ]},
          { typ: 'merke', text: '*a* wie **a**bgesättigt → Radikale. Doppelbindung → Addition. Ring bleibt Ring → Substitution.' },
          { typ: 'liste', punkte: [
            'Wasser addiert an Alken → **Alkohol** · Wasserstoff addiert an Alken → **Alkan**'
          ]},

          { typ: 'unter', titel: 'Anorganische Namen (Thema 09)' },
          { typ: 'liste', punkte: [
            '**Kaliumbromat** = KBrO₃ · **Kalium*per*bromat** = KBrO₄  („per" = ein O mehr)',
            '**Messing** = Cu/Zn · **Bronze** = Cu/Sn'
          ]},

          { typ: 'unter', titel: 'Verhältnisformeln (Thema 11)' },
          { typ: 'liste', punkte: [
            '**Ca²⁺ + O²⁻ → 1:1** (CaO) · **Mg²⁺ + F⁻ → 1:2** (MgF₂)',
            'Regel: Ladungen müssen sich aufheben, nicht die Ionenzahl.'
          ]},

          { typ: 'unter', titel: 'Strukturformel-Bilder (Thema 12) — 24 Fragen sehen fast gleich aus' },
          { typ: 'text', text: 'Wasser · Wasserstoffperoxid · Kohlendioxid · Schwefeldioxid · Ammoniak · Propenal. **Lies immer erst, welches Molekül gefragt ist**, bevor du auf die Bilder schaust.' },
          { typ: 'liste', punkte: [
            'CO₂ **linear**, O=C=O · SO₂ **gewinkelt** (freies Elektronenpaar am S)',
            'H₂O gewinkelt · H₂O₂ hat zwei O in der Kette (H–O–O–H)',
            'NH₃ **pyramidal**, nicht trigonal-planar — das freie Elektronenpaar braucht Platz'
          ]},

          { typ: 'unter', titel: 'Molare Massen (Thema 04)' },
          { typ: 'liste', punkte: [
            '**CaO = 56** g/mol · **AlF₃ = 84** g/mol',
            'Immer selbst nachrechnen, nie nach Gefühl. Ca 40 + O 16 = 56.'
          ]},

          { typ: 'unter', titel: 'Funktionelle Gruppen (Thema 26)' },
          { typ: 'liste', punkte: [
            '**-al** = Aldehyd · **-ol** = Alkohol · **-on** = Keton · **-en** = nur Doppelbindung',
            'Eselsbrücke: **A**ldehyd → -**al** · **O**H → -**ol**'
          ]},

          { typ: 'unter', titel: 'Oxidations- und Reduktionsmittel (Thema 21)' },
          { typ: 'liste', punkte: [
            'Frage genau lesen: „kein **Oxidations**mittel" vs. „kein **Reduktions**mittel" — zwei verschiedene Fragen im Pool, verschiedene Antworten.'
          ]},

          { typ: 'unter', titel: 'Ionen mit Edelgaskonfiguration (Thema 06)' },
          { typ: 'liste', punkte: [
            'Zwei fast gleiche Fragen mit unterschiedlichen Ionen. **Zähl die Elektronen selbst**, verlass dich nicht darauf, die Frage schon zu kennen.'
          ]}
        ]
      }
      // Abschnitt 3 (dynamisch) und 4 folgen im Code.
    ],
    strittig: {
      nr: 4,
      titel: 'Drei Fragen mit strittiger Musterlösung',
      vorspann: 'Diese tragen im Katalog das Feld `hinweis`. Die App zeigt ihn gelb — lies ihn.',
      punkte: [
        '**Klausur WS25-26, Aufgabe 47:** I₂ → I⁻ + IO₃⁻ ist eine **Dis**proportionierung (ein Stoff läuft in zwei Oxidationsstufen auseinander). Die offizielle Musterlösung sagt fälschlich „Komproportionierung". Hier ist fachlich richtig gewertet.',
        '**CO und die Oktettregel:** Nach der Bindigkeitsregel der Vorlesung erfüllt CO das Oktett nicht. Real erfüllt es das Oktett über eine Dreifachbindung. In der Klausur gilt die Vorlesungsregel.',
        '**H₂O₂ als Säure:** Streng genommen eine sehr schwache Säure (pKS ≈ 11,6). Im Kurs zählt sie als „keine Säure".'
      ]
    }
  },

  // ------------------------------------------------------- THEMEN-REIHENFOLGE
  // Aus TEIL_C_LEITFADEN.md, Stufe 1 -> 4. Themen 32/33 des Leitfadens haben im
  // Katalog keine eigene Nummer (sie stecken in 22 bzw. 13/17) und entfallen hier.
  // Teil-C-Themen werden zur Laufzeit zusaetzlich nach vorne sortiert.
  themenPrio: [
    // Stufe 1: Pflicht
    '31', '30', '19', '21', '12', '24',
    // Stufe 2: hoch
    '27', '29', '02', '28', '18', '25', '26', '13',
    // Stufe 3: mittel
    '10', '15', '05', '04', '22', '20', '01',
    // Stufe 4: niedrig
    '14', '08', '16', '17', '23', '03',
    // im Leitfaden nicht eigens gelistet
    '06', '07', '09', '11'
  ],

  themenStufe: {
    '31': 1, '30': 1, '19': 1, '21': 1, '12': 1, '24': 1,
    '27': 2, '29': 2, '02': 2, '28': 2, '18': 2, '25': 2, '26': 2, '13': 2,
    '10': 3, '15': 3, '05': 3, '04': 3, '22': 3, '20': 3, '01': 3,
    '14': 4, '08': 4, '16': 4, '17': 4, '23': 4, '03': 4,
    '06': 4, '07': 4, '09': 4, '11': 4
  },

  stufenName: {
    1: 'Pflicht',
    2: 'hoch',
    3: 'mittel',
    4: 'niedrig'
  }
};
