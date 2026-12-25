<div align="center">

<img src="assets/icon.svg" width="72" height="72" alt="">

# Mensch ärgere Dich nicht

**Der Brettspiel-Klassiker als echtes 3D-Brett im Browser. Für einen bis vier Menschen, der Computer füllt die freien Plätze.**

[![Testen und veröffentlichen](https://github.com/wm87/mensch-aergere-dich-nicht-ee/actions/workflows/deploy.yml/badge.svg?branch=main)](https://github.com/wm87/mensch-aergere-dich-nicht-ee/actions/workflows/deploy.yml)
[![JavaScript: ES-Module](https://img.shields.io/badge/JavaScript-ES--Module-F7DF1E?logo=javascript&logoColor=black)](src/main.js)
[![WebGL 2](https://img.shields.io/badge/WebGL-2-990000?logo=webgl&logoColor=white)](src/scene/renderer.js)
[![Abhängigkeiten: 0](https://img.shields.io/badge/Abh%C3%A4ngigkeiten-0-1F8A4C)](package.json)
[![Offline spielbar](https://img.shields.io/badge/PWA-offline_spielbar-5A0FC8?logo=pwa&logoColor=white)](sw.js)
[![Lizenz: MIT](https://img.shields.io/badge/Lizenz-MIT-1F5FD0)](LICENSE)

### [▶ Jetzt spielen](https://wm87.github.io/mensch-aergere-dich-nicht-ee/)

Kostenlos · ohne Anmeldung · ohne Werbung · auch auf dem Handy

[![Kamerafahrt vom Startbild auf das Brett, ein Wurf, eine geschlagene Figur fliegt nach Hause, am Ende regnet es Konfetti](docs/showcase/film.webp)](https://wm87.github.io/mensch-aergere-dich-nicht-ee/)

</div>

Lackierte Figuren spiegeln sich auf dem Brett, der Würfel fliegt aus der Ecke des Spielers herein und rollt aus, und wer geschlagen wird, segelt im hohen Bogen nach Hause. Das Spiel kennt alle 16 Turnierregeln und bietet nur erlaubte Züge an. Gebaut ist es ohne Framework, ohne 3D-Bibliothek und ohne Bauschritt: Der ganze Code ist komprimiert rund 50 KB groß.

> [!NOTE]
> „Mensch ärgere Dich nicht“ ist eine Marke der Schmidt Spiele GmbH. Dies ist ein nicht kommerzielles Hobbyprojekt und steht in **keiner Verbindung zu Schmidt Spiele**. Was das Spiel nicht kann, steht unter [Grenzen](#grenzen).

**Inhalt:** [Losspielen](#losspielen) · [Funktionen](#funktionen) · [Schnellstart](#schnellstart) · [Architektur](#architektur) · [Entwicklung](#entwicklung) · [Veröffentlichen](#veröffentlichen) · [Datenschutz](#datenschutz) · [Grenzen](#grenzen) · [Dank](#dank) · [Lizenz](#lizenz)

## Losspielen

**<https://wm87.github.io/mensch-aergere-dich-nicht-ee/>**

1. Für jeden der vier Plätze Mensch, Computer oder frei wählen und Namen eintragen.
2. „Spiel starten“ drücken. Die höchste Zahl beginnt.
3. Auf den Würfel tippen, dann auf eine der hüpfenden Figuren.

| Eingabe  | Würfeln                                | Figur ziehen                          | Zug zurück und wieder vor                        |
| -------- | -------------------------------------- | ------------------------------------- | ------------------------------------------------ |
| Finger   | auf den Würfel oder „Würfeln“ tippen   | auf die Figur tippen, ungefähr reicht | Pfeile in der Leiste                             |
| Maus     | klicken                                | klicken, Darüberfahren zeigt das Ziel | Pfeile in der Leiste                             |
| Tastatur | <kbd>Leertaste</kbd>                   | <kbd>Tab</kbd> und <kbd>Enter</kbd>   | <kbd>Strg</kbd>+<kbd>Z</kbd>, <kbd>Strg</kbd>+<kbd>Y</kbd> |

Im Browsermenü lässt sich das Spiel als App installieren. Nach dem ersten Besuch läuft es auch ohne Internet.

## Funktionen

**Der Tisch zeigt, wer dran ist**

Ist Rot an der Reihe, läuft die Farbe aus der roten Ecke über den ganzen Tisch. So sieht jeder auch vom anderen Ende des Sofas, wer würfeln muss.

[![Aus der roten Ecke läuft Rot über den blauen Tisch, oben steht: Computer Rot ist dran](docs/showcase/farbwechsel.webp)](https://wm87.github.io/mensch-aergere-dich-nicht-ee/)

**Rauswurf mit Wucht**

Eine Welle läuft über das Brett, die Figur überschlägt sich auf dem Weg in ihre Ecke. Dazu nennt das Spiel die Regel, die gerade gilt. Ein Tipp darauf öffnet sie.

[![Eine grüne Figur fliegt über das Brett zurück in ihre Ecke, oben steht: Rausgeworfen](docs/showcase/schlagen.webp)](https://wm87.github.io/mensch-aergere-dich-nicht-ee/)

<table>
<tr>
<td width="50%" valign="top">

**Alle 16 Turnierregeln**

Schlagpflicht, Startfeld räumen, augengenau einrücken. Jede Regel ist mit einem Tipp nachzulesen.

<img src="docs/showcase/regeln.webp" alt="Spielregeln mit den Nummern 1 bis 16, Regel 10 ist geöffnet">

</td>
<td width="50%" valign="top">

**Statistik und Erfolge**

Zwischenstand der Partie, Bestenliste, schnellster Sieg und fünf Auszeichnungen, mit Export und Import.

<img src="docs/showcase/statistik.webp" alt="Statistik mit dem Fortschritt aller vier Spieler als farbige Balken">

</td>
</tr>
</table>

**Auf dem Handy genauso zu Hause**

Von 320 × 480 bis 1920 × 1080 Pixeln passt alles ohne Scrollen auf den Schirm, hochkant wie quer.

|                                                Aufstellen                                                |                                                    Spielen                                                     |                                              Gewinnen                                              |
| :------------------------------------------------------------------------------------------------------: | :------------------------------------------------------------------------------------------------------------: | :------------------------------------------------------------------------------------------------: |
| <img src="docs/showcase/handy-start.webp" width="250" alt="Startbild auf dem Handy mit den vier Plätzen"> | <img src="docs/showcase/handy-spiel.webp" width="250" alt="Laufende Partie auf dem Handy, spielbare Figuren sind markiert"> | <img src="docs/showcase/handy-sieg.webp" width="250" alt="Siegbild auf dem Handy mit Rangliste und Konfetti"> |

- **Computergegner**, der jagt, flieht und Figuren rettet: Zu zweit gewinnt er rund 80 % der Partien gegen zufällige Züge
- **Automatische Sicherung** nach jedem Schritt, dazu fünf Speicherplätze
- **Undo und Redo** bis zu 20 Züge weit; der Wurf bleibt dabei stehen, neu würfeln geht nicht
- **Revanche** mit denselben Spielern auf einen Tipp
- **Barrierearm** mit Tastatur, Beschriftungen für Screenreader und weniger Bewegung, wenn das Gerät das wünscht

## Schnellstart

Es braucht nur einen Browser und einen kleinen Webserver, zum Beispiel den von Python:

```bash
git clone https://github.com/wm87/mensch-aergere-dich-nicht-ee.git
cd mensch-aergere-dich-nicht-ee
python3 -m http.server 8000
```

Danach läuft das Spiel unter <http://localhost:8000>. Datei ändern, Seite neu laden, fertig.

> [!TIP]
> Unter Windows heißt der Befehl `py -m http.server 8000`. Ein Doppelklick auf `index.html` genügt nicht, weil Browser Module nur von einem Server laden.

## Architektur

```mermaid
flowchart LR
    subgraph core["core: reine Regeln"]
        rules[rules.js] --> state[state.js]
        rules --> bot[bot.js]
    end

    subgraph app["app: Ablauf"]
        match[match.js]
        storage[storage.js]
        sound[sound.js]
    end

    subgraph view["scene und ui: Darstellung"]
        scene[3D-Bühne]
        hud[Bedienung]
    end

    state --> match
    bot --> match
    match -->|Ereignisse| main[main.js]
    main --> scene
    main --> hud
    main --> sound
    main --> storage
    hud -->|würfeln, ziehen| match
```

Die Regeln wissen nichts vom Bildschirm, und die Partie wartet nie auf die Grafik. Darum spielen die Tests ganze Partien in Sekundenbruchteilen durch. Wie die Teile zusammenarbeiten, beschreibt [docs/ARCHITEKTUR.md](docs/ARCHITEKTUR.md).

| Bereich        | Eingesetzt                                                                 |
| -------------- | -------------------------------------------------------------------------- |
| Sprache        | JavaScript als ES-Module, direkt vom Browser geladen                       |
| 3D             | WebGL 2 mit eigenen Shadern, Ersatzansicht mit Canvas 2D                   |
| Oberfläche     | HTML und CSS mit Grid, `<dialog>` und Popover                              |
| Klang          | Web Audio, jedes Geräusch wird berechnet                                   |
| Speicher       | `localStorage`, Service Worker für den Offline-Betrieb                     |
| Qualität       | Testläufer von Node, Prüfung aller Importe, Symbole und Bilder beim Bauen  |
| Betrieb        | GitHub Actions und GitHub Pages                                            |
| Abhängigkeiten | keine                                                                      |

<details>
<summary><b>Wie die 3D-Ansicht entsteht</b></summary>

Im Spiel steckt kein fertiges 3D-Modell und keine Bilddatei. Alles, was auf dem Tisch steht, wird berechnet.

| Was du siehst     | Wie es entsteht                                                                                  |
| ----------------- | ------------------------------------------------------------------------------------------------ |
| Figuren           | ein Profil aus 43 Punkten, um die eigene Achse gedreht wie auf der Drechselbank                  |
| Glänzender Lack   | ein gedachtes Fotostudio mit zwei Leuchtflächen, das sich in jeder Oberfläche spiegelt           |
| Brett             | Felder, Mulden und Linien sind Formeln und bleiben in jeder Größe scharf                         |
| Weiche Schatten   | eine Schattenkarte mit zwölf Proben je Pixel, dazu ein dunkler Saum, wo eine Figur aufsteht      |
| Würfel            | eine Drehung, die rückwärts vom Ergebnis aus gerechnet wird, damit er immer richtig liegen bleibt |
| Richtige Größe    | das CSS bestimmt den Platz des Bretts, die Kamera fährt so weit zurück, bis es genau hineinpasst |

Gezeichnet wird nur, wenn sich etwas bewegt. Ruckelt ein Gerät, sinkt die Auflösung von selbst. Ohne WebGL 2 erscheint dasselbe Brett flach von oben.

</details>

<details>
<summary><b>Projektstruktur</b></summary>

```text
index.html    Seite und alle Symbole
sw.js         macht das Spiel offline spielbar
src/
  main.js       verbindet Partie, Bühne, Oberfläche und Klang
  core/         ohne DOM, ohne Uhr, ohne eigenen Zufall
    layout.js     Laufbahn, Ziele und Ecken des Bretts
    rules.js      erlaubte Züge und Pflichtzüge
    state.js      Spielstand und seine Übergänge
    bot.js        Bewertung der Züge für den Computer
  app/
    match.js      Ablauf einer Partie, Tempo, Undo
    storage.js    Einstellungen, Spielstände, Bestenliste
    records.js    Auswertung und Erfolge
    sound.js      Geräusche
  scene/        Kamera, Körper, Shader, Bewegungen, Ersatzansicht
  ui/           Startbild, Anzeigen, Dialoge, Regeltexte
  styles/       Farben, Schrift und Layout je Bildschirmform
tests/        Regeln und komplette Partien
tools/        stellt die Seite zusammen und prüft sie
docs/         Architektur und die Bilder dieser Seite
```

</details>

<details>
<summary><b>Die 16 Regeln und was das Spiel daraus macht</b></summary>

| Nr. | Regel                                                                        | Im Spiel                              |
| --: | ---------------------------------------------------------------------------- | ------------------------------------- |
|   1 | Alle würfeln einmal, die höchste Zahl beginnt                                | eigene Startrunde                     |
|   2 | Drei Würfe, solange keine Figur im Spielkreis vorrücken kann                 | Punkte im Knopf zeigen, wie viele noch frei sind |
|   3 | Keine 6 in drei Würfen: Der Nächste ist dran                                 | automatisch                           |
|   4 | **Pflicht:** Mit einer 6 eine Figur auf das Startfeld setzen                 | nur diese Züge sind wählbar           |
|   5 | **Pflicht:** Startfeld räumen, solange Figuren in der Ecke warten            | nur diese Züge sind wählbar           |
|   6 | Ein Wurf, sobald eine Figur vorrücken kann                                   | automatisch                           |
|   7 | Nach einer 6 noch einmal würfeln                                             | automatisch                           |
|   8 | **Pflicht:** Jede Zahl muss gezogen werden                                   | aussetzen geht nur ohne möglichen Zug |
|   9 | Figuren werden übersprungen, jedes Feld fasst nur eine                       | unmögliche Züge fehlen                |
|  10 | **Pflicht:** Schlagen geht vor, doppelte Pflicht vor einfacher               | nur diese Züge sind wählbar           |
|  11 | Strafe für vergessenes Schlagen                                              | kann nicht vorkommen                  |
|  12 | Berührt, geführt                                                             | der Tipp auf eine Figur zieht sofort  |
|  13 | Versäumter Pflichtzug ist ungültig                                           | kann nicht vorkommen                  |
|  14 | **Pflicht:** Augengenau einrücken, im Ziel nicht überspringen                | unmögliche Züge fehlen                |
|  15 | Wer Figuren umwirft, scheidet aus                                            | die Figuren stehen fest               |
|  16 | Vier Figuren im Ziel gewinnen                                                | Konfetti                              |

</details>

## Entwicklung

Es gibt nichts zu installieren. Für die Tests genügt Node ab Version 20, für das Zusammenstellen Python 3.

| Aufgabe                          | Befehl                          |
| -------------------------------- | ------------------------------- |
| Spiel starten                    | `python3 -m http.server 8000`   |
| Regeln prüfen, Partien simulieren | `node --test`                   |
| Seite nach `_site` zusammenstellen | `python3 tools/build_site.py`   |

Die Tests decken die Regeln einzeln ab und lassen Computergegner komplette Partien gegeneinander spielen. Nach jedem Schritt prüfen sie, dass keine zwei Figuren auf einem Feld stehen. Das Zusammenstellen bricht ab, sobald ein Import, ein Symbol oder ein Bild fehlt.

Fehler gefunden oder eine Idee? [Schreib ein Issue.](https://github.com/wm87/mensch-aergere-dich-nicht-ee/issues)

## Veröffentlichen

Jeder Push auf `main` startet [einen Workflow](.github/workflows/deploy.yml): testen, zusammenstellen, auf GitHub Pages veröffentlichen. Schlägt ein Test fehl, bleibt die bisherige Version online.

Für eine eigene Kopie:

1. Repository forken und unter *Settings → Pages → Source* „GitHub Actions“ wählen.
2. In `index.html` die Adresse bei `og:url` und `og:image` anpassen.
3. Auf `main` pushen.

## Datenschutz

- Namen, Spielstände und Statistik bleiben im Speicher des Browsers und verlassen das Gerät nicht
- Keine Cookies, keine Analyse, keine Verbindung zu fremden Servern, auch nicht für Schriften
- Die veröffentlichte Seite liegt bei GitHub Pages; für den Abruf gilt die [Datenschutzerklärung von GitHub](https://docs.github.com/de/site-policy/privacy-policies/github-general-privacy-statement)

## Grenzen

- **Ein Gerät für alle:** Gespielt wird gemeinsam an einem Bildschirm. Partien über das Internet gibt es nicht, dafür wäre ein Server nötig.
- **Ein Browser, ein Gedächtnis:** Spielstände wandern nicht auf andere Geräte. Die Statistik lässt sich als Datei mitnehmen.
- **Eine Spielstärke:** Der Computer spielt immer so gut, wie er kann.
- **Eine Sprache:** Oberfläche und Regeln gibt es nur auf Deutsch.

## Dank

Die Regeln folgen den [Turnierregeln des AStA der Universität Bremen](https://www.asta.uni-bremen.de/spielregelnturnier/). Das Original hat Josef Friedrich Schmidt erfunden, erschienen ist es 1914.

Und warum das alles? Ein Spiel, dessen Regeln jeder kennt, verzeiht keine Fehler. Genau das macht es zu einer guten Übung: ein vollständiges Regelwerk sauber umsetzen, Zustand und Darstellung trennen und zeigen, wie weit man heute mit dem kommt, was jeder Browser schon mitbringt.

## Lizenz

Der Code steht unter der [MIT-Lizenz](LICENSE): nutzen, ändern und weitergeben ist erlaubt, solange der Lizenztext dabeibleibt. Der Name und das Originalspiel gehören ihren Rechteinhabern.
