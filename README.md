<div align="center">

# Mensch ärgere Dich nicht

**Der Brettspiel-Klassiker als echtes 3D-Brett im Browser.**<br>
Lackierte Figuren, ein Würfel, der wirklich über den Tisch rollt, und null Abhängigkeiten.

### [▶ Jetzt spielen](https://wm87.github.io/mensch-aergere-dich-nicht-ee/)

Kostenlos · ohne Anmeldung · ohne Werbung · auch offline

<a href="https://wm87.github.io/mensch-aergere-dich-nicht-ee/"><img src="docs/media/film.webp" width="960" alt="Kamerafahrt vom Startbild auf das Brett, ein Wurf, eine geschlagene Figur fliegt nach Hause, am Ende regnet es Konfetti"></a>

</div>

## Der Tisch zeigt, wer dran ist

Ist Rot an der Reihe, läuft die Farbe aus der roten Ecke über den ganzen Tisch. So sieht jeder auch vom anderen Ende des Sofas, wer würfeln muss.

| Aufstellen | Spielen | Gewinnen |
|:-:|:-:|:-:|
| <img src="docs/media/handy-start.webp" width="250" alt="Startbild auf dem Handy mit vier Plätzen"> | <img src="docs/media/handy-spiel.webp" width="250" alt="Laufende Partie auf dem Handy, spielbare Figuren sind markiert"> | <img src="docs/media/handy-sieg.webp" width="250" alt="Siegbild mit Rangliste und Konfetti"> |

- **Für einen bis vier Menschen.** Jeder der vier Plätze ist Mensch, Computer oder frei.
- **Ein Computer, der spielen kann.** Er jagt, flieht und rettet Figuren ins Ziel. Zu zweit gewinnt er rund 80 % der Partien gegen zufällige Züge.
- **Alle 16 Turnierregeln.** Schlagpflicht, Startfeld räumen, augengenaues Einrücken: Das Spiel bietet nur erlaubte Züge an und nennt die Regel, die gerade gilt.
- **Nichts geht verloren.** Die Partie sichert sich selbst, dazu gibt es fünf Speicherplätze, Undo und Redo.
- **Statistik und Erfolge** mit Bestenliste, schnellstem Sieg und Export.
- **Überall zu Hause.** Vom kleinen Handy bis zum großen Monitor ohne Scrollen, als App installierbar, komplett per Tastatur bedienbar.

## Unter der Haube

Kein Three.js, kein Framework, kein Paketmanager, keine Bilddateien im Spiel. Der Browser bekommt rund 50 KB Code (komprimiert) und rechnet den Rest selbst aus.

| Was du siehst | Wie es entsteht |
|---|---|
| Figuren | ein Profil aus 43 Punkten, um die eigene Achse gedreht wie auf der Drechselbank |
| Glänzender Lack | ein gedachtes Fotostudio mit zwei Leuchtflächen, das der Shader in jeder Oberfläche spiegelt |
| Brett | keine Textur: Felder, Mulden und Linien sind Formeln und bleiben in jeder Größe scharf |
| Weiche Schatten | Schattenkarte mit zwölf Proben je Pixel, dazu ein dunkler Saum, wo eine Figur aufsteht |
| Würfel | eine Drehung, die rückwärts vom Ergebnis aus gerechnet wird, damit er immer richtig liegen bleibt |
| Geräusche | gefiltertes Rauschen und Töne aus der Web-Audio-Schnittstelle, keine einzige Audiodatei |

Fehlt WebGL 2, zeichnet eine flache Ansicht dasselbe Brett von oben. Ruckelt ein Gerät, sinkt die Auflösung von selbst.

```mermaid
flowchart LR
    subgraph core["core · reine Regeln"]
        rules[rules.js] --> state[state.js]
        rules --> bot[bot.js]
    end
    subgraph app["app · Ablauf"]
        match[match.js]
        storage[storage.js]
        sound[sound.js]
    end
    subgraph view["scene + ui · Darstellung"]
        scene[3D-Bühne]
        hud[Bedienung]
    end
    state --> match
    bot --> match
    match -- Ereignisse --> main[main.js]
    main --> scene
    main --> hud
    main --> sound
    main --> storage
    hud -- "würfeln, ziehen" --> match
```

Die Regeln wissen nichts vom Bildschirm, und die Partie wartet nie auf die Grafik. Darum laufen im Test ganze Partien in Sekundenbruchteilen durch. Mehr dazu in der [Architektur](docs/ARCHITEKTUR.md).

```
src/
├── main.js      verbindet alles
├── core/        Brett, Regeln, Spielstand, Computergegner – ohne DOM
├── app/         Ablauf einer Partie, Speicher, Bestenliste, Klang
├── scene/       Kamera, Körper, Shader, Bewegungen
├── ui/          Startbild, Anzeigen, Dialoge
└── styles/      Farben, Layout für jede Bildschirmform
tests/           Regeln und komplette Partien
tools/           stellt die Seite zusammen und prüft sie
sw.js            macht das Spiel offline spielbar
```

## Selbst starten

Du brauchst nur einen Browser und irgendeinen kleinen Webserver, zum Beispiel den von Python:

```bash
git clone https://github.com/wm87/mensch-aergere-dich-nicht-ee.git
cd mensch-aergere-dich-nicht-ee
python3 -m http.server 8000     # unter Windows: py -m http.server 8000
```

Dann <http://localhost:8000> öffnen. Datei ändern, Seite neu laden, fertig: Es gibt keinen Bauschritt.

```bash
node --test                     # Regeln prüfen und Partien durchspielen, ab Node 20
```

### Veröffentlichen

Jeder Push auf `main` startet [den Workflow](.github/workflows/deploy.yml): Tests, Zusammenstellen, Veröffentlichen auf GitHub Pages. Für eine eigene Kopie einmalig unter *Settings → Pages → Source* „GitHub Actions“ auswählen und in `index.html` die Adresse bei `og:url` und `og:image` anpassen.

## Warum dieses Projekt?

Ein Spiel, dessen Regeln jeder kennt, verzeiht keine Fehler. Genau das macht es zu einer guten Übung: ein vollständiges Regelwerk sauber umsetzen, Zustand und Darstellung trennen und zeigen, wie weit man heute mit dem kommt, was jeder Browser schon mitbringt.

Fehler gefunden oder eine Idee? [Schreib ein Issue.](https://github.com/wm87/mensch-aergere-dich-nicht-ee/issues)

## Dank und Lizenz

Die Regeln folgen den [Turnierregeln des AStA der Universität Bremen](https://www.asta.uni-bremen.de/spielregelnturnier/). Das Original erfand Josef Friedrich Schmidt, erschienen ist es 1914.

Der Code steht unter der [MIT-Lizenz](LICENSE). „Mensch ärgere Dich nicht“ ist eine Marke der Schmidt Spiele GmbH. Dieses Projekt ist ein nicht kommerzielles Hobbyprojekt und steht in keiner Verbindung zu ihr.
