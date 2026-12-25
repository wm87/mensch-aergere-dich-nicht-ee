# Architektur

Vier Schichten, jede kennt nur die unter ihr. `main.js` ist die einzige Stelle, an der alles zusammenkommt.

| Schicht | Aufgabe | Kennt nicht |
|---|---|---|
| `core/` | Brett, Regeln, Spielstand, Computergegner | DOM, Uhr, Zufall (wird übergeben) |
| `app/` | Ablauf einer Partie, Speicher, Klang | Aussehen |
| `scene/` | 3D-Bühne | Regeln, Ablauf |
| `ui/` | Startbild, Anzeigen, Dialoge | 3D |

## Der Spielstand

Ein Spielstand ist ein einfaches Objekt, das sich direkt als JSON speichern lässt. Jede Funktion in `state.js` gibt einen neuen Stand zurück und lässt den alten unberührt. Undo heißt deshalb: den vorigen Stand wieder hervorholen.

Eine Figur kennt nur ihren Fortschritt: `-1` steht in der Ecke, `0` bis `39` auf der Laufbahn (ab dem eigenen Startfeld gezählt), `40` bis `43` im Ziel. Wo das auf dem Brett liegt, rechnet `layout.js` aus.

```mermaid
stateDiagram-v2
    [*] --> opening
    opening --> opening: nächster würfelt
    opening --> roll: höchste Zahl beginnt
    roll --> move: Zug möglich
    roll --> roll: noch ein Wurf frei oder 6 ohne Zug
    roll --> pass: kein Zug möglich
    pass --> roll: nächster Spieler
    move --> roll: nach einer 6 noch einmal, sonst nächster
    move --> over: vier Figuren im Ziel
```

`rules.js` trennt zwei Fragen: `legalMoves` sagt, was der Wurf hergibt. `allowedMoves` wendet die Pflichten an (erst doppelte Pflicht, dann Schlagen, dann Startfeld) und nennt die Regel, die gerade gilt. Diese Nummer zeigt die Oberfläche als Knopf an.

## Der Ablauf

`Match` spielt eine Partie als eine einzige `async`-Schleife: warten, würfeln, ziehen, weiter. Wer zusehen will, bekommt Ereignisse:

| Ereignis | Wann |
|---|---|
| `turn` | neuer Schritt, Stand ist gültig (hier wird gesichert) |
| `waiting` | ein Mensch ist gefragt: würfeln oder Figur wählen |
| `throw`, `thrown` | Würfel fliegt, Würfel liegt |
| `walk`, `arrive` | Figur läuft los, Figur steht (und hat vielleicht geschlagen) |
| `over` | gewonnen |

Die Zeiten kommen aus Zeitgebern, nicht aus der Grafik. Liegt der Tab im Hintergrund oder fällt die Bühne aus, geht die Partie trotzdem richtig weiter. Nach Undo, Laden oder Neustart läuft die alte Schleife ins Leere, weil jede ihre eigene Nummer trägt.

## Die Bühne

`scene.js` führt Regie: Zu jedem Zeitpunkt lässt sich ausrechnen, wo Figuren, Würfel und Kamera sind. Das Ergebnis ist eine Bildbeschreibung, die entweder `renderer.js` (WebGL 2) oder `flat.js` (Canvas 2D) zeichnet. Gezeichnet wird nur, wenn sich etwas bewegt.

**Kamera.** Das CSS legt fest, wo das Brett stehen soll (`.slot`). `camera.js` setzt die Kamera so weit zurück, dass das Brett genau dort hineinpasst, und verschiebt das Bild wie ein Shift-Objektiv. Ein neues Layout braucht deshalb nie eine Änderung an der 3D-Szene.

**Reihenfolge der Zeichenschritte**

1. Schatten: alles aus Sicht der Sonne in eine Tiefenkarte
2. Boden mit dem Farbwechsel, dann die Brettkante aus Birkensperrholz
3. Brettfläche; sie merkt sich im Stencil, wo sie sichtbar ist
4. Spiegelbilder der Figuren, nur innerhalb dieser Fläche
5. Figuren und Würfel, zuletzt Konfetti

**Bedienung.** Ein Klick trifft immer die nächstgelegene spielbare Figur, das hilft auf kleinen Handys. Zusätzlich liegen echte, unsichtbare Knöpfe über den spielbaren Figuren. Sie machen das Spiel mit Tastatur und Screenreader bedienbar.

## Offline und Veröffentlichung

`tools/build_site.py` kopiert die Dateien nach `_site`, trägt sie samt Version in `sw.js` ein und ergänzt `modulepreload`, damit der Browser alle Module gleichzeitig lädt. Es bricht ab, wenn ein Import, ein Symbol oder ein Bild fehlt oder ein Modul nirgends benutzt wird. Beim Entwickeln bleibt die Liste in `sw.js` leer, dann kommt jede Datei frisch vom Server.

## Gespeicherte Daten

Alles liegt im `localStorage` des Browsers, nichts verlässt das Gerät.

| Schlüssel | Inhalt |
|---|---|
| `madn.settings` | Plätze, Namen, Ton |
| `madn.autosave` | laufende Partie |
| `madn.slots` | fünf Speicherplätze |
| `mensch_aergere_global_stats` | Bestenliste, seit der ersten Version unverändert |
