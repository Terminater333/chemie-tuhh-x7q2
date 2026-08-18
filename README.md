# Chemie TUHH — Lern-App

Lern-App für die Chemie-Klausur der TUHH am **Montag, 24.08.2026, 14:00**.
Statische Web-App, kein Server, kein Login. Läuft offline, sobald sie einmal geladen wurde.

## Öffnen

Die veröffentlichte Seite auf Handy und PC mit derselben URL öffnen. Der Lernstand
liegt je Gerät lokal (`localStorage`); der Abgleich läuft über **„Stand kopieren"** /
**„Stand einfügen"** im Hauptmenü.

**Als App aufs Handy:** Seite im Browser öffnen, dann im Browser-Menü
„Zum Startbildschirm hinzufügen" (Android/Chrome) bzw. Teilen → „Zum Home-Bildschirm"
(iPhone/Safari). Danach startet sie ohne Adressleiste und funktioniert ohne Netz.

## Lernlogik

Successive Relearning (Rawson & Dunlosky), auf 7 Tage zugeschnitten.

Eine Frage gilt als **„sitzt"**, wenn sie **3× korrekt an 3 verschiedenen Kalendertagen**
beantwortet wurde. Dreimal am selben Tag zählt als einmal.

| Stufe | nächste Fälligkeit |
|---|---|
| neu / falsch beantwortet | 10 Minuten (in derselben Sitzung nochmal) |
| 1× korrekt | 4 Stunden |
| 2× korrekt an 2 Tagen | 1 Tag |
| 3× korrekt an 3 Tagen → *sitzt* | 2 Tage, danach 4 Tage |

Kein Intervall geht über den Klausurtermin hinaus — Fälligkeiten werden auf spätestens
**23.08.2026, 20:00** gezogen. Bei einem Fehler geht es eine Stufe zurück, der
Tageszähler bleibt aber stehen. „War geraten" zählt **nicht** als korrekte Wiederholung.

## Aufbau

```
index.html              App-Hülle, lädt alle Skripte in fester Reihenfolge
css/app.css             Dark Mode als Standard, hell umschaltbar
data/katalog.js         die 651 Fragen, fest eingebaut (aus fragenkatalog.json erzeugt)
data/statisch.js        Fallen-Seite und Themen-Prioritäten aus TEIL_C_LEITFADEN.md
bilder/*.png            24 Strukturformel-Ausschnitte
js/util.js              Zeit, Mischen, Base64, Zahlenerkennung
js/srs.js               Lernlogik (reine Rechenlogik, im Selbsttest direkt prüfbar)
js/state.js             Speichern, Sicherung, Export/Import des Lernstands
js/ui.js                Navigation, Dialoge, Meldungen
js/frage.js             die Fragenkarte (alle vier Fragetypen)
js/sitzung.js           Fragenpool, Statistik, Tagesplan, Sitzungslauf
js/views.js             alle Bildschirme
sw.js                   Service Worker (erzeugt), cacht alle 40 Dateien
```

## Bauen und prüfen

Nach einer Änderung am Katalog oder an der Dateiliste:

```bash
node build/build-data.js
```

Selbsttest (prüft die 11 Punkte aus dem Auftrag, Exit-Code 1 bei Fehlern):

```bash
node build/selbsttest.js
```

Lokal ausprobieren — auch vom Handy im selben WLAN über die angezeigte IP:

```bash
node build/server.js
```

## Datenquelle

`fragenkatalog.json` aus dem Paket `chemie_lernapp_paket_1`. **Am Inhalt wurde nichts
geändert** — keine Frage, keine Lösung, keine Erklärung. Fragen mit `geprueft: false`
laufen im normalen Übungsbetrieb nicht mit, sind aber unter „Problemfälle" vollständig
einsehbar. Fragen mit `hinweis` zeigen den Hinweis immer an (gelber Kasten, nicht
ausblendbar).
