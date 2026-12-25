![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge\&logo=html5\&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge\&logo=css3\&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge\&logo=javascript\&logoColor=black)
![SVG](https://img.shields.io/badge/SVG-FFB13B?style=for-the-badge\&logo=svg\&logoColor=white)

# 🎲 Mensch ärgere Dich nicht – Extended-Edition

**▶️ [Jetzt kostenlos spielen](https://wm87.github.io/mensch-aergere-dich-nicht-ee/)** – im Browser, ohne Anmeldung, auch offline

## 📑 Inhaltsverzeichnis

* [Projektübersicht](#-projektübersicht)
* [Warum dieses Projekt?](#-warum-dieses-projekt)
* [Danksagung](#-danksagung)
* [Hauptfunktionen](#-hauptfunktionen)

  * [Kernspielmechanik](#-kernspielmechanik)
  * [Datenpersistenz](#-datenpersistenz)
  * [Benutzererfahrung (UX)](#-benutzererfahrung-ux)
  * [Technische Features](#-technische-features)
* [Technologie-Stack](#-technologie-stack)
* [Projektstruktur](#-projektstruktur)
* [Besondere Implementierungsdetails](#-besondere-implementierungsdetails)
* [Installation & Ausführung](#-installation--ausführung)
* [Code-Qualität & Best Practices](#-code-qualität--best-practices)
* [Herausforderungen & Lösungen](#-herausforderungen--lösungen)
* [Mögliche Erweiterungen](#-mögliche-erweiterungen)
* [Screenshot](#-screenshot)
* [Lizenz](#-lizenz)
* [Feedback & Beiträge](#-feedback--beiträge)

---

## 📋 Projektübersicht

Eine vollständige digitale Implementierung des klassischen deutschen Brettspiels „Mensch ärgere Dich nicht“ mit allen offiziellen Turnierregeln.
Das Projekt demonstriert fortgeschrittene Frontend-Entwicklung mit besonderem Fokus auf Spielmechanik, UX-Design und State-Management – komplett ohne externe Abhängigkeiten.

## 🧲 Warum dieses Projekt?

* Dieses Projekt wurde bewusst als komplexes, regelgetriebenes Browser-Spiel umgesetzt, um reale Herausforderungen moderner Frontend-Entwicklung praxisnah abzubilden:

* Komplexe Business-Logik: Umsetzung und Validierung eines umfangreichen Regelwerks

* State-Management ohne Frameworks: Saubere Trennung von Spielzustand, UI und Persistenz

* UX-Fokus: Intuitive Bedienung trotz hoher funktionaler Komplexität

* Performance & Wartbarkeit: Effiziente DOM-Updates und modulare Architektur

* Das Ergebnis ist kein Demo-Projekt, sondern eine vollwertige Anwendung, die Architekturentscheidungen, Code-Qualität und Produktdenken sichtbar macht.

## 🙏 Danksagung

* Regelquelle: **ASTA Uni Bremen**
* Inspiration: Klassisches Brettspiel von *Josef Friedrich Schmidt (1914)*
* Icons: eigene SVG-Symbole ([css/icons.css](css/icons.css))

---

## 🚀 Hauptfunktionen

### 🎮 Kernspielmechanik

* ✅ Vollständige Implementierung aller **16 offiziellen Turnierregeln**
* ✅ **2–4 Spieler-Modus** mit dynamischer Spielfeldanpassung
* ✅ **Computergegner**: jeder Platz wahlweise Mensch oder Computer
* ✅ **3D-Würfelsimulation** mit realistischer Physik-Animation
* ✅ Automatische Regelprüfung (Schlagpflicht, Startpflicht, Zugpflicht)
* ✅ Erweiterte Spielsteuerung mit **Undo/Redo-Funktion**

### 💾 Datenpersistenz

* 🔄 Laufendes Spiel wird **automatisch gesichert** und lässt sich nach dem Schließen fortsetzen
* 💾 Zusätzlich **5 Speicherplätze** für eigene Spielstände
* 📊 Detaillierte Statistiken pro Spieler und global
* ⏱️ Echtzeit-Spielzeit-Tracking mit Leaderboard
* 📈 Historische Gewinnerdaten mit Rangliste

### 🎨 Benutzererfahrung (UX)

* 📱 Vollständig **responsive** für Desktop, Tablet und Smartphone
* 🎯 Intuitive Bedienung mit visuellen Hilfen
* 🔍 Interaktive Regelanzeige (Akkordeon-System)
* 🏆 Siegerehrung mit Platzierungen und **Revanche** auf Knopfdruck
* 🔊 Spielgeräusche, direkt im Browser erzeugt und abschaltbar
* 📲 Als **App installierbar** und **offline spielbar**
* 🎨 Visuelles Feedback (z. B. Konfetti-Animation bei Spielende, farbige Highlights)

### ⚙️ Technische Features

* ♻️ Zug-History mit **bis zu 20 Schritten Undo/Redo**
* 💡 Automatische Pflichtzug-Erkennung
* 🎪 Interaktive Spielfiguren (Hover, Auswahl, Zug Feld für Feld)
* 📖 Dynamische Spieler-Informationsanzeige

---

## 🛠️ Technologie-Stack

| Technologie            | Verwendung                                                |
| ---------------------- | --------------------------------------------------------- |
| **HTML5**              | Semantische Struktur, SVG-Spielfeld                       |
| **CSS3**               | Responsive Grid/Flexbox, 3D-Transformationen, Animationen |
| **Vanilla JavaScript** | Spiel-Logik, State-Management, Event-Handling             |
| **SVG**                | Dynamisches, skalierbares Spielfeld                       |
| **LocalStorage API**   | Persistenz von Spielständen & Statistiken                 |
| **Web Audio API**      | Spielgeräusche ohne Audiodateien                          |
| **Service Worker**     | Offline-Modus und Installation als App                    |
| **GitHub Actions**     | Prüfung und Veröffentlichung auf GitHub Pages             |

---

## 📁 Projektstruktur

```text
.
├── .github/workflows
│   └── deploy.yml            Veröffentlichung auf GitHub Pages
├── assets                    App-Symbole, Screenshot
├── css
│   ├── accordions.css
│   ├── board.css
│   ├── dialogs.css           Statistik/Regeln (kompakt), Siegerehrung
│   ├── dice.css
│   ├── icons.css
│   ├── main.css
│   └── responsive.css
├── js
│   ├── board.js
│   ├── bot.js                Computergegner
│   ├── dice.js
│   ├── game.js
│   ├── history.js
│   ├── info-dialog.js
│   ├── main.js
│   ├── players.js
│   ├── rules.js
│   ├── save-load.js
│   ├── settings.js           Einstellungen
│   ├── sound.js              Spielgeräusche
│   ├── stats.js
│   ├── ui.js
│   ├── utils.js
│   └── win-dialog.js
├── scripts
│   └── build_site.py         Prüft das Projekt und stellt _site zusammen
├── index.html
├── manifest.webmanifest
├── README.md
└── sw.js                     Offline-Modus
```

### Architektur-Module

* **Game Engine** (`MenschAergereDichNicht` Klasse) – Zentrale Spiellogik
* **UI Controller** – DOM-Management & Event-Handling
* **State Manager** – Spielstandverwaltung & History
* **Statistics Module** – Analyse & Persistenz von Spieldaten
* **Rule Validator** – Regelprüfung und -durchsetzung

---

## 🎯 Besondere Implementierungsdetails

### 🔄 Advanced State Management

* Bi-direktionale History mit **20-stufiger Undo/Redo-Funktion**
* Selektive Serialisierung für effiziente Speicherung
* Auto-Recovery beim Laden gespeicherter Spielstände inklusive Validierung

### 🎮 Regelalgorithmen (Beispiel)

```javascript
// Pflichtzug-Erkennung
getMandatoryMoves(possibleMoves, playerId) {
    const hasPiecesAtHome = this.pieces.some(p => p.playerId === playerId && p.isHome);

    // Regel 4: Figur aus der Ecke setzen, Regel 5: Startfeld frei machen
    const startFieldMoves = possibleMoves.filter(move =>
        move.fromHome || (hasPiecesAtHome && move.piece.pathIndex === 0)
    );

    // Regel 10: Schlagen geht vor, doppelte Pflicht (10 + 4 oder 10 + 5) vor einfacher
    const captureMoves = possibleMoves.filter(move => move.wouldCapture);
    if (captureMoves.length > 0) {
        const doubleDutyMoves = captureMoves.filter(move => startFieldMoves.includes(move));
        return doubleDutyMoves.length > 0 ? doubleDutyMoves : captureMoves;
    }

    return startFieldMoves;
}
```

### 📱 Responsive Design System

* Desktop-First Ansatz mit Mobile-Optimierung
* CSS Grid & Flexbox für komplexe Layouts
* Breakpoints bei **1024px** und **768px**
* Touch-optimierte Steuerelemente für mobile Geräte
* Kompakte Ansicht unter 1024px: Spieleinrichtung sowie Brett, Würfel, Undo/Redo, Spielmenü (Speichern, Laden, Statistik, Regeln, Ton, Neustart), Status und Spieler jeweils ohne Scrollen auf einem Bildschirm (Hoch- und Querformat)

---

## 🚀 Installation & Ausführung

### Direkte Ausführung

```bash
# 1. Repository klonen
git clone https://github.com/wm87/mensch-aergere-dich-nicht-ee.git

# 2. In Projektordner wechseln
cd mensch-aergere-dich-nicht-ee

# 3. Lokalen Webserver starten (ES-Module laufen nicht direkt aus dem Dateisystem)
python -m http.server 8000

# 4. http://localhost:8000 im Browser öffnen
```

### Veröffentlichung auf GitHub Pages

1. Im Repository unter **Settings → Pages → Source** einmalig **GitHub Actions** wählen.
2. Jeder Push auf `main` startet den Workflow [deploy.yml](.github/workflows/deploy.yml): Er prüft das Projekt und veröffentlicht es.

Neue Dateien in `css/`, `js/` oder neue App-Symbole müssen auch in der Liste `FILES` in [sw.js](sw.js) stehen, sonst bricht der Workflow mit einem Hinweis ab. Lokal prüfen: `python scripts/build_site.py`

### Anforderungen

* Aktueller Browser (Chrome/Edge ab 114, Firefox ab 125, Safari ab 17)
* JavaScript aktiviert
* Handy, Tablet oder Desktop

---

## 📊 Code-Qualität & Best Practices

* ✅ Modulare Architektur mit klaren Verantwortlichkeiten
* ✅ Robuste Fehlerbehandlung (try-catch, Validierungen)
* ✅ Performance-optimiert (minimale DOM-Manipulationen)
* ✅ Barrierefreiheit: Semantisches HTML, Kontraste, Tastaturnavigation
* ✅ Ausführlich kommentierter Code für Wartbarkeit

---

## 🏆 Herausforderungen & Lösungen

| Herausforderung       | Lösung                                        |
| --------------------- | --------------------------------------------- |
| Komplexe Spielregeln  | Modulares Regel-Validierungssystem            |
| State-Persistenz      | Selektive Serialisierung relevanter Daten     |
| 3D-Würfel             | CSS-3D-Transformationen mit Physik-Simulation |
| Responsives Spielfeld | SVG-Viewport mit proportionaler Skalierung    |
| Multiplayer-Logik     | Dynamische Spielerpfad-Berechnung             |

---

## 🔖 Mögliche Erweiterungen

* Online-Partien zwischen verschiedenen Geräten (benötigt einen Server)
* vorgegebene Zeit pro Spieler

---

## 💻 Screenshot

![MADN-Spiel](assets/screenshot.png)

## 📄 Lizenz

Dieses Projekt steht unter der **MIT-Lizenz**.
Freie Nutzung, Anpassung und Erweiterung ausdrücklich erlaubt.

---

## 🙌 Feedback & Beiträge

Feedback, Issues oder Ideen sind jederzeit willkommen.
Pull Requests gerne gesehen

---

**🎲 Viel Spaß beim Spielen – und beim Lesen des Codes. 🎲** 
