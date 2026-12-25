import { Board } from './board.js';
import { Dice } from './dice.js';
import { PlayerManager } from './players.js';
import { Rules } from './rules.js';
import { Statistics } from './stats.js';
import { UI } from './ui.js';
import { SaveLoadManager } from './save-load.js';
import { HistoryManager } from './history.js';
import { Settings } from './settings.js';
import { Sound } from './sound.js';
import { InfoDialog } from './info-dialog.js';
import { WinDialog } from './win-dialog.js';
import { chooseMove } from './bot.js';
import { escapeHtml } from './utils.js';

// Tempo in Millisekunden: Computer ziehen zügiger, damit niemand lange wartet
const HUMAN_PACE = { roll: 800, step: 170, noMove: 1500 };
const BOT_PACE = { think: 350, roll: 450, step: 110, noMove: 800 };

export class Game {
    constructor() {
        this.settings = new Settings();
        this.sound = new Sound(this.settings);
        this.board = new Board(this);
        this.dice = new Dice(this);
        this.players = new PlayerManager(this);
        this.rules = new Rules(this);
        this.stats = new Statistics(this);
        this.ui = new UI(this);
        this.saveLoad = new SaveLoadManager(this);
        this.history = new HistoryManager(this);
        this.infoDialog = new InfoDialog(this);
        this.winDialog = new WinDialog(this);

        // Spielzustand
        this.gameState = 'selection';
        this.currentPlayerIndex = -1;
        this.diceValue = 0;
        this.rollsThisTurn = 0;
        this.maxRolls = 3;
        this.selectedPiece = null;
        this.pieces = [];
        this.startRollsDone = 0;
        this.hasMovedThisTurn = false;
        this.isRolling = false;
        this.isMoving = false;
        this.mandatoryCapture = false;
        this.mandatoryMoveFromHome = false;
        this.touchedPiece = null;
        this.lastMoveWasMandatory = false;
        this.captureNote = null; // Meldung über eine gerade geschlagene Figur
        this.pendingAction = null; // laufender Timer (Würfeln, Ziehen, Spielerwechsel)

        // Initialisierung
        this.init();
    }

    init() {
        this.board.createBoard();
        this.rules.createRulesAccordion();
        this.dice.create3DDice();
        this.setupEventListeners();
        this.players.updateSetup();
        this.sound.updateButtons();
        this.saveLoad.loadSaveSlots();
        this.saveLoad.updateResumeButton();
        this.ui.setupAccordions();

        // Statistik-Update-Intervall starten
        setInterval(() => this.stats.updateGameTime(), 1000);
    }

    setupEventListeners() {
        // Player Count Selection
        document.querySelectorAll('.player-count-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.players.playerCount = parseInt(btn.dataset.count);
                this.players.updateSetup();
            });
        });

        // Start Game Button
        document.getElementById('start-game-btn').addEventListener('click', () => this.startGame());

        // Player Name Inputs
        for (let i = 1; i <= 4; i++) {
            const input = document.getElementById(`player${i}-name`);
            input.addEventListener('input', (e) => {
                this.players.playerNames[i - 1] = e.target.value;
            });
        }

        // Mensch oder Computer
        document.querySelectorAll('.player-type-btn').forEach((btn, index) =>
            btn.addEventListener('click', () => this.players.toggleBot(index)));

        // Game Controls
        const rollBtn = document.getElementById('roll-btn');
        rollBtn.addEventListener('click', () => this.rollDice());
        document.getElementById('dice-3d').addEventListener('click', () => rollBtn.click());
        document.addEventListener('keydown', (e) => {
            if (e.key === ' ' && !e.repeat && e.target === document.body && document.body.classList.contains('in-game')) {
                e.preventDefault();
                rollBtn.click();
            }
        });
        document.getElementById('start-roll-btn').addEventListener('click', () => this.rollForStart());

        // Aktionen, die an mehreren Stellen angeboten werden (Spieloptionen, Spielmenü, Dialoge)
        const actions = {
            save: () => this.saveLoad.showSaveDialog(),
            load: () => this.saveLoad.showLoadDialog(),
            restart: () => this.restartGame(),
            resume: () => this.saveLoad.resumeAutoSave(),
            rematch: () => this.rematch(),
            'new-game': () => this.resetGame(),
            stats: () => this.infoDialog.showStats(),
            rules: () => this.infoDialog.showRules(),
            sound: () => this.sound.toggle()
        };
        document.querySelectorAll('[data-action]').forEach(btn =>
            btn.addEventListener('click', actions[btn.dataset.action]));

        // History Controls
        document.querySelectorAll('[data-history="undo"]').forEach(btn =>
            btn.addEventListener('click', () => this.history.undoMove()));
        document.querySelectorAll('[data-history="redo"]').forEach(btn =>
            btn.addEventListener('click', () => this.history.redoMove()));

        // Save Dialog Controls
        document.getElementById('save-cancel-btn').addEventListener('click', () => this.saveLoad.hideSaveDialog());
        document.getElementById('dialog-action-btn').addEventListener('click', () => this.saveLoad.handleDialogAction());

        // Close dialog on background click
        document.getElementById('save-dialog').addEventListener('click', (e) => {
            if (e.target === document.getElementById('save-dialog')) {
                this.saveLoad.hideSaveDialog();
            }
        });
    }

    showPlayerSelection() {
        this.ui.showGameView(false);
        this.gameState = 'selection';
    }

    startGame() {
        this.clearPendingAction();

        // Spielernamen aus Inputs lesen
        for (let i = 0; i < 4; i++) {
            const input = document.getElementById(`player${i + 1}-name`);
            if (input && input.value.trim() !== '') {
                this.players.playerNames[i] = input.value.trim();
            }
        }

        // Spieler initialisieren
        this.players.saveSetup();
        this.players.initializePlayers();

        // Player-Pfade erstellen
        this.players.createPlayerPaths();

        // Spielbrett NEU erstellen mit korrekten Zielfeldern
        this.board.createBoard();
        this.board.createGamePieces();
        this.players.createPlayersInfo();

        // UI aktualisieren
        this.ui.showGameView(true);
        this.showStartPhase();

        // Spielzeit starten
        this.stats.statistics.gameStartTime = new Date();
        this.stats.statistics.gameState = 'start_phase';

        // Erste Statistik anzeigen
        this.stats.updateStatistics();

        // Reset History
        this.history.resetHistory();

        // Akkordeon für Spielsteuerung öffnen
        this.ui.openAccordion('controls');
    }

    showStartPhase() {
        document.getElementById('start-phase').style.display = 'block';
        document.getElementById('roll-btn').disabled = true;
        this.gameState = 'start_phase';
        this.offerStartRoll();
    }

    // Den nächsten Spieler um den Start würfeln lassen
    offerStartRoll() {
        const player = this.players.players[this.startRollsDone];
        document.getElementById('start-roll-btn').disabled = !player || player.isBot;
        if (!player) return;

        this.ui.updateStatus(`Regel 1: ${player.name} würfelt um die Startreihenfolge`);
        if (player.isBot) this.scheduleAction(() => this.rollForStart(), BOT_PACE.think);
    }

    rollForStart() {
        if (this.startRollsDone >= this.players.players.length) return;

        this.sound.roll();

        const player = this.players.players[this.startRollsDone];
        player.startRoll = Math.floor(Math.random() * 6) + 1;

        const container = document.getElementById('start-dice-container');
        if (this.startRollsDone === 0) container.innerHTML = '';

        const diceDiv = document.createElement('div');
        diceDiv.className = 'start-die';

        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('width', '50');
        svg.setAttribute('height', '50');
        svg.setAttribute('viewBox', '0 0 80 80');

        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');

        const dotPositions = this.dice.getCorrectDotPositions(player.startRoll);
        dotPositions.forEach(pos => {
            const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            const x = 20 + (pos.col * 20);
            const y = 20 + (pos.row * 20);
            circle.setAttribute('cx', x);
            circle.setAttribute('cy', y);
            circle.setAttribute('r', '5');
            circle.setAttribute('fill', '#333');
            g.appendChild(circle);
        });

        svg.appendChild(g);
        diceDiv.innerHTML = `
            <div class="player-color" style="background:${player.color}"></div>
            <div class="start-die-name">${escapeHtml(player.name)}</div>
        `;
        diceDiv.appendChild(svg);
        diceDiv.innerHTML += `<div class="start-die-value">Würfelt: ${player.startRoll}</div>`;
        container.appendChild(diceDiv);

        this.startRollsDone++;
        this.offerStartRoll();

        if (this.startRollsDone === this.players.players.length) {
            let maxRoll = 0;
            let startPlayerIndex = 0;

            this.players.players.forEach((player, index) => {
                if (player.startRoll > maxRoll) {
                    maxRoll = player.startRoll;
                    startPlayerIndex = index;
                }
            });

            this.currentPlayerIndex = startPlayerIndex;
            this.players.players[this.currentPlayerIndex].active = true;
            this.gameState = 'playing';
            this.ui.updateStatus(`${this.currentPlayer.name} hat die höchste Zahl und beginnt!`);

            this.scheduleAction(() => {
                document.getElementById('start-phase').style.display = 'none';
                this.startTurn();
                // Ersten Zustand speichern
                this.history.saveState();
            }, 2000);
        }
    }

    // Verzögerte Aktion starten; Undo/Redo bleibt so lange gesperrt
    scheduleAction(action, delay) {
        this.clearPendingAction();
        this.pendingAction = setTimeout(() => {
            this.pendingAction = null;
            action();
            this.history.updateHistoryButtons();
        }, delay);
        this.history.updateHistoryButtons();
    }

    clearPendingAction() {
        clearTimeout(this.pendingAction);
        this.pendingAction = null;
    }

    // Zug nach Undo/Redo oder Laden genau dort fortsetzen, wo er gespeichert wurde.
    // Gibt zurück, ob der Spieler gerade eine Figur wählen muss.
    resumeTurn() {
        this.clearPendingAction();
        this.isRolling = false;
        this.isMoving = false;
        this.captureNote = null;
        this.selectedPiece = null;
        this.touchedPiece = null;
        document.getElementById('dice-3d').classList.remove('rolling');
        this.clearHighlights();

        document.getElementById('roll-btn').disabled = true;

        if (this.gameState === 'start_phase') this.offerStartRoll();
        if (this.gameState !== 'playing') return false;

        if (this.rollsThisTurn === 0) {
            this.maxRolls = this.getMaxRolls(this.currentPlayer.id);
            this.ui.updateRollCounter();
        }

        if (this.diceValue === 0) {
            this.offerRoll();
            return false;
        }

        // Es wurde bereits gewürfelt: Wurf auswerten statt erneut würfeln zu lassen
        return this.afterRoll();
    }

    get pace() {
        return this.currentPlayer.isBot ? BOT_PACE : HUMAN_PACE;
    }

    // Würfeln anbieten; der Computer würfelt selbst
    offerRoll() {
        const { isBot } = this.currentPlayer;
        document.getElementById('roll-btn').disabled = isBot;
        if (isBot) this.scheduleAction(() => this.rollDice(), BOT_PACE.think);
    }

    // Figur wählen lassen; der Computer wählt selbst
    offerMoves(moves) {
        if (this.currentPlayer.isBot) {
            this.scheduleAction(() => {
                const { piece } = chooseMove(this, moves);
                this.touchedPiece = piece;
                this.executeMove(piece);
            }, BOT_PACE.think);
            return;
        }

        moves.forEach(({ piece }) => this.board.highlightPiece(piece));
    }

    // Regel 2 & 6: 3 Würfe, solange keine Figur im Spielkreis noch vorrücken kann
    getMaxRolls(playerId) {
        const canAdvance = this.pieces.some(p =>
            p.playerId === playerId &&
            !p.isHome &&
            (p.pathIndex < 40 || this.isGoalPathFree(p, p.pathIndex + 1))
        );

        return canAdvance ? 1 : 3;
    }

    // Regel 14: Im Ziel dürfen eigene Figuren weder besetzt noch übersprungen werden
    isGoalPathFree(piece, targetIndex) {
        if (targetIndex > 43) return false;

        return !this.pieces.some(p =>
            p.playerId === piece.playerId &&
            p.id !== piece.id &&
            p.pathIndex >= 40 &&
            p.pathIndex > piece.pathIndex &&
            p.pathIndex <= targetIndex
        );
    }

    startTurn() {
        if (this.gameState !== 'playing') return;

        const player = this.players.players[this.currentPlayerIndex];
        this.rollsThisTurn = 0;
        this.hasMovedThisTurn = false;
        this.diceValue = 0;
        this.dice.showDiceFace(1);
        this.mandatoryCapture = false;
        this.mandatoryMoveFromHome = false;
        this.touchedPiece = null;
        this.lastMoveWasMandatory = false;

        this.maxRolls = this.getMaxRolls(player.id);

        this.ui.updateStatus(`${player.name} ist am Zug. ${this.maxRolls === 3 ? 'Regel 2: 3 Würfe für eine 6' : 'Regel 6: 1 Wurf möglich'}`);
        this.ui.updateRollCounter();
        this.players.createPlayersInfo();

        this.offerRoll();
        if (!player.isBot && this.players.players.some(p => p.isBot)) this.sound.turn();

        // Akkordeon für Spielsteuerung öffnen
        this.ui.openAccordion('controls');
    }

    rollDice() {
        if (this.isRolling || this.gameState !== 'playing') return;

        this.sound.roll();

        const player = this.players.players[this.currentPlayerIndex];

        this.isRolling = true;
        document.getElementById('roll-btn').disabled = true;

        const dice = document.getElementById('dice-3d');
        dice.style.setProperty('--roll-time', `${this.pace.roll}ms`);
        dice.classList.add('rolling');

        this.scheduleAction(() => {
            this.diceValue = Math.floor(Math.random() * 6) + 1;
            this.dice.showDiceFace(this.diceValue);
            dice.classList.remove('rolling');

            this.rollsThisTurn++;
            this.stats.statistics.totalRolls++;
            if (this.diceValue === 6) {
                this.stats.statistics.sixesRolled++;
            }

            // Spieler-Statistik aktualisieren
            if (this.stats.statistics.playerStats[player.id]) {
                this.stats.statistics.playerStats[player.id].rolls++;
                if (this.diceValue === 6) {
                    this.stats.statistics.playerStats[player.id].sixes++;
                }
            }

            this.ui.updateRollCounter();
            this.stats.updateStatistics();

            this.isRolling = false;

            const mustChoosePiece = this.afterRoll();
            // Undo führt immer zur letzten Entscheidung eines Menschen zurück
            this.history.saveState(mustChoosePiece && !player.isBot);
        }, this.pace.roll);
    }

    // Wurf auswerten. Gibt zurück, ob der Spieler jetzt eine Figur wählen muss.
    afterRoll() {
        const player = this.players.players[this.currentPlayerIndex];
        const playerId = player.id;

        const possibleMoves = this.getPossibleMoves(playerId);

        if (possibleMoves.length === 0) {
            if (this.diceValue === 6) {
                this.allowExtraRoll();
                this.ui.updateStatus("REGEL 7: 6 gewürfelt, aber keine Figur kann bewegt werden. Nochmal würfeln!");
                return false;
            }

            const rollsLeft = this.maxRolls - this.rollsThisTurn;

            if (rollsLeft > 0) {
                this.ui.updateStatus(`${player.name} hat ${this.diceValue} gewürfelt. Braucht 6 zum Rauskommen. Noch ${rollsLeft} ${rollsLeft === 1 ? 'Wurf' : 'Würfe'}.`);
                this.offerRoll();
                return false;
            }

            if (this.maxRolls === 3) {
                this.ui.updateStatus(`${player.name} kann keine Figur bewegen und hat 3x keine 6 (Regel 3 & 8). Nächster Spieler!`);
            } else {
                this.ui.updateStatus(`${player.name} kann keine Figur bewegen (Regel 8). Nächster Spieler!`);
            }

            this.scheduleAction(() => this.nextPlayer(), this.pace.noMove);
            return false;
        }

        const mandatoryMoves = this.getMandatoryMoves(possibleMoves, playerId);
        this.mandatoryMoveFromHome = mandatoryMoves.some(move => move.piece.isHome);
        this.mandatoryCapture = mandatoryMoves.some(move => move.wouldCapture);

        if (player.isBot) {
            this.ui.updateStatus(`${player.name} hat ${this.diceValue} gewürfelt.`);
        } else if (mandatoryMoves.length > 0) {
            this.ui.updateStatus(this.getMandatoryMessage(mandatoryMoves), 'mandatory');
        } else {
            this.ui.updateStatus(`${player.name} hat ${this.diceValue} gewürfelt. Wähle eine Figur.`);
        }

        this.offerMoves(mandatoryMoves.length > 0 ? mandatoryMoves : possibleMoves);
        return true;
    }

    // Regel 7: Nach einer 6 darf derselbe Spieler nochmals würfeln
    allowExtraRoll() {
        this.diceValue = 0;
        this.rollsThisTurn = 0;
        this.maxRolls = this.getMaxRolls(this.currentPlayer.id);
        this.hasMovedThisTurn = false;
        this.mandatoryCapture = false;
        this.mandatoryMoveFromHome = false;
        this.ui.updateRollCounter();
        this.offerRoll();
    }

    clearHighlights() {
        this.board.clearHighlights();
    }

    getPossibleMoves(playerId) {
        const moves = [];
        const playerPieces = this.pieces.filter(p => p.playerId === playerId);

        playerPieces.forEach(piece => {
            if (piece.isHome) {
                if (this.diceValue === 6) {
                    const startPosition = piece.playerPath[0];
                    const pieceOnStart = this.pieces.find(p =>
                        !p.isHome &&
                        Math.abs(p.position.x - startPosition.x) < 0.1 &&
                        Math.abs(p.position.y - startPosition.y) < 0.1
                    );

                    // Nur wenn Startfeld leer ist oder von Gegner besetzt
                    if (!pieceOnStart || pieceOnStart.playerId !== playerId) {
                        moves.push({
                            piece: piece,
                            wouldCapture: pieceOnStart && pieceOnStart.playerId !== playerId,
                            fromHome: true
                        });
                    }
                    // Wenn Startfeld von eigenem Spieler besetzt: KEIN möglicher Zug
                }
            } else {
                const newPathIndex = piece.pathIndex + this.diceValue;

                if (newPathIndex <= 43) {
                    const targetPosition = piece.playerPath[newPathIndex];

                    if (newPathIndex >= 40) {
                        if (this.isGoalPathFree(piece, newPathIndex)) {
                            moves.push({
                                piece: piece,
                                wouldCapture: false,
                                toGoal: true
                            });
                        }
                    } else {
                        const pieceOnTarget = this.pieces.find(p =>
                            !p.isHome &&
                            Math.abs(p.position.x - targetPosition.x) < 0.1 &&
                            Math.abs(p.position.y - targetPosition.y) < 0.1
                        );

                        if (!pieceOnTarget || pieceOnTarget.playerId !== playerId) {
                            moves.push({
                                piece: piece,
                                wouldCapture: pieceOnTarget && pieceOnTarget.playerId !== playerId,
                                toGoal: false
                            });
                        }
                    }
                }
            }
        });

        return moves;
    }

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

    getMandatoryMessage(mandatoryMoves) {
        if (mandatoryMoves.some(move => move.wouldCapture)) {
            return "REGEL 10: SCHLAGPFLICHT! Wähle eine Figur zum Schlagen.";
        }

        if (mandatoryMoves.some(move => move.fromHome)) {
            return "REGEL 4: Bei 6 muss eine Figur aus der Ecke gesetzt werden!";
        }

        return "REGEL 5: Das Startfeld muss frei gemacht werden!";
    }

    handlePieceClick(piece) {
        if (this.gameState !== 'playing' || this.diceValue === 0 || this.isMoving || this.currentPlayer.isBot) return;

        const player = this.players.players[this.currentPlayerIndex];
        if (piece.playerId !== player.id) {
            this.ui.updateStatus("Das ist nicht deine Spielfigur!", 'warning');
            return;
        }

        this.touchedPiece = piece;

        const possibleMoves = this.getPossibleMoves(player.id);
        const pieceMoves = possibleMoves.filter(move => move.piece.id === piece.id);

        if (pieceMoves.length === 0) {
            this.ui.updateStatus("Mit dieser Figur kann nicht gezogen werden!", 'warning');
            return;
        }

        const mandatoryMoves = this.getMandatoryMoves(possibleMoves, player.id);
        if (mandatoryMoves.length > 0) {
            const isMandatory = mandatoryMoves.some(move => move.piece.id === piece.id);
            if (!isMandatory) {
                this.ui.updateStatus(this.getMandatoryMessage(mandatoryMoves), 'mandatory');
                return;
            }
        }

        // Der Zustand vor dem Zug wurde bereits nach dem Wurf gespeichert
        this.executeMove(piece);
    }

    // Figur sichtbar über das Brett ziehen; der Spielstand ändert sich erst bei der Ankunft
    executeMove(piece) {
        const route = piece.isHome
            ? [piece.playerPath[0]]
            : piece.playerPath.slice(piece.pathIndex + 1, piece.pathIndex + this.diceValue + 1);
        const isMotionReduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

        this.isMoving = true;
        this.clearHighlights();
        this.board.raisePiece(piece);
        this.walkPiece(piece, isMotionReduced ? route.slice(-1) : route, 0, () => {
            this.isMoving = false;
            if (piece.isHome) {
                this.sound.enter();
                this.movePieceToBoard(piece);
            } else {
                this.movePieceOnBoard(piece);
            }
        });
    }

    walkPiece(piece, route, index, onArrival) {
        if (index === route.length) {
            onArrival();
            return;
        }

        this.board.placePiece(piece, route[index]);
        this.sound.step(index);
        this.scheduleAction(() => this.walkPiece(piece, route, index + 1, onArrival), this.pace.step);
    }

    movePieceToBoard(piece) {
        const playerId = piece.playerId;
        const startPosition = piece.playerPath[0];

        const pieceOnStart = this.pieces.find(p =>
            !p.isHome &&
            Math.abs(p.position.x - startPosition.x) < 0.1 &&
            Math.abs(p.position.y - startPosition.y) < 0.1
        );

        if (pieceOnStart) {
            if (pieceOnStart.playerId === playerId) {
                this.ui.updateStatus("REGEL 5: Bewege zuerst die Figur auf deinem Startfeld!", 'mandatory');
                return;
            } else {
                // REGEL 10: Zuerst den Gegner schlagen
                this.capturePiece(pieceOnStart);
                this.lastMoveWasMandatory = true;

                // JETZT: Nach dem Schlagen die eigene Figur aufs Startfeld setzen
                // Das Startfeld ist jetzt frei, weil der Gegner geschlagen wurde
                piece.isHome = false;
                piece.pathIndex = 0;
                piece.position = startPosition;

                this.updatePiecePosition(piece);

                const svgPiece = document.getElementById(piece.id);
                svgPiece.classList.remove('in-home');

                this.hasMovedThisTurn = true;
                this.lastMoveWasMandatory = this.mandatoryMoveFromHome;

                // Statistik aktualisieren
                this.stats.statistics.totalMoves++;
                if (this.stats.statistics.playerStats[playerId]) {
                    this.stats.statistics.playerStats[playerId].moves++;
                }

                this.ui.updateStatus("REGEL 10: Gegner geschlagen und eigene Figur auf Startfeld gesetzt!", 'important');
                this.players.createPlayersInfo();
                this.stats.updateStatistics();

                this.afterMove();
                return;
            }
        }

        // Normaler Fall: Startfeld ist leer
        piece.isHome = false;
        piece.pathIndex = 0;
        piece.position = startPosition;

        this.updatePiecePosition(piece);

        const svgPiece = document.getElementById(piece.id);
        svgPiece.classList.remove('in-home');

        this.hasMovedThisTurn = true;
        this.lastMoveWasMandatory = this.mandatoryMoveFromHome;

        // Statistik aktualisieren
        this.stats.statistics.totalMoves++;
        if (this.stats.statistics.playerStats[playerId]) {
            this.stats.statistics.playerStats[playerId].moves++;
        }

        this.ui.updateStatus("Figur ist jetzt auf der Laufbahn!");
        this.players.createPlayersInfo();
        this.stats.updateStatistics();

        this.afterMove();
    }

    capturePiece(capturedPiece) {
        // KORREKTUR: homePositions ist in board.homePositions
        const homePositions = this.board.homePositions[capturedPiece.playerId];

        if (!homePositions) {
            console.error('Keine homePositions gefunden für Spieler:', capturedPiece.playerId);
            return;
        }

        const firstFreeHome = homePositions.find(pos =>
            !this.pieces.some(p =>
                p.playerId === capturedPiece.playerId &&
                p.isHome &&
                Math.abs(p.position.x - pos.x) < 0.1 &&
                Math.abs(p.position.y - pos.y) < 0.1
            )
        );

        if (firstFreeHome) {
            capturedPiece.position = firstFreeHome;
            capturedPiece.isHome = true;
            capturedPiece.pathIndex = -1;

            this.updatePiecePosition(capturedPiece);

            const svgPiece = document.getElementById(capturedPiece.id);
            if (svgPiece) {
                svgPiece.classList.add('in-home');
            }

            // Statistik aktualisieren
            this.stats.statistics.totalCaptures++;

            // Schlagender Spieler
            const currentPlayer = this.players.players[this.currentPlayerIndex];
            if (this.stats.statistics.playerStats[currentPlayer.id]) {
                this.stats.statistics.playerStats[currentPlayer.id].captures++;
            }

            // Geschlagener Spieler
            if (this.stats.statistics.playerStats[capturedPiece.playerId]) {
                this.stats.statistics.playerStats[capturedPiece.playerId].captured++;
            }

            const playerName = this.players.players.find(p => p.id === capturedPiece.playerId).name;
            this.captureNote = `${currentPlayer.name} schlägt ${playerName}!`;
            this.sound.capture();
            this.players.createPlayersInfo();
            this.stats.updateStatistics();
        }
    }

    movePieceOnBoard(piece) {
        const playerId = piece.playerId;
        const newPathIndex = piece.pathIndex + this.diceValue;

        if (newPathIndex > 43) {
            this.ui.updateStatus("Du würdelst zu hoch! Nächster Spieler.");
            this.nextPlayer();
            return;
        }

        const targetPosition = piece.playerPath[newPathIndex];

        if (newPathIndex >= 40) {
            if (!this.isGoalPathFree(piece, newPathIndex)) {
                this.ui.updateStatus("REGEL 14: Im Ziel dürfen eigene Figuren nicht übersprungen werden!", 'mandatory');
                return;
            }

            piece.pathIndex = newPathIndex;
            piece.position = targetPosition;
            this.sound.goal();

            const goalPosition = newPathIndex - 40 + 1;
            this.ui.updateStatus(`Figur geht ins Ziel! Position ${goalPosition}/4.`);
        } else {
            const pieceOnTarget = this.pieces.find(p =>
                !p.isHome &&
                Math.abs(p.position.x - targetPosition.x) < 0.1 &&
                Math.abs(p.position.y - targetPosition.y) < 0.1
            );

            if (pieceOnTarget) {
                if (pieceOnTarget.playerId === playerId) {
                    this.ui.updateStatus("REGEL 10: Du kannst deine eigene Figur nicht schlagen!", 'warning');
                    return;
                } else {
                    this.capturePiece(pieceOnTarget);
                    this.lastMoveWasMandatory = true;
                }
            }

            piece.pathIndex = newPathIndex;
            piece.position = targetPosition;

            if (newPathIndex === 39) {
                this.ui.updateStatus("Figur steht vor der Zielgerade! Würfle genau 1-4 um ins Ziel zu gehen.");
            }
        }

        this.updatePiecePosition(piece);
        this.hasMovedThisTurn = true;

        // Statistik aktualisieren
        this.stats.statistics.totalMoves++;
        if (this.stats.statistics.playerStats[playerId]) {
            this.stats.statistics.playerStats[playerId].moves++;
        }

        this.stats.updateStatistics();
        this.afterMove();
    }

    afterMove() {
        this.players.createPlayersInfo();

        // Prüfen ob Spieler gewonnen hat
        const currentPlayerId = this.players.players[this.currentPlayerIndex].id;
        const playerPiecesInGoal = this.pieces.filter(p =>
            p.playerId === currentPlayerId && p.pathIndex >= 40
        ).length;

        if (playerPiecesInGoal === 4) {
            this.gameState = 'finished';
            const winnerName = this.players.players[this.currentPlayerIndex].name;
            this.ui.updateStatus(`🎉 REGEL 16: ${winnerName} hat gewonnen! 🎉`, 'success');
            document.getElementById('roll-btn').disabled = true;

            // Gewinner in Statistiken speichern
            this.stats.recordWin(winnerName);

            // Statistik sofort aktualisieren, um den Gewinner anzuzeigen
            this.stats.updateStatistics();

            // Spiel ist entschieden: Undo würde den Sieg doppelt zählen
            this.history.resetHistory();
            this.saveLoad.clearAutoSave();

            this.sound.win();
            this.createConfetti();
            this.scheduleAction(() => this.winDialog.show(this.currentPlayer), 1800);
            return;
        }

        if (this.diceValue === 6) {
            this.allowExtraRoll();
            this.dice.showDiceFace(1);
            this.ui.updateStatus("REGEL 7: 6 gewürfelt! Nochmal würfeln.", 'info');
            this.history.saveState();
        } else {
            this.nextPlayer();
        }

        if (this.captureNote) {
            this.ui.prependStatus(this.captureNote, 'important');
            this.captureNote = null;
        }

        this.selectedPiece = null;
        this.clearHighlights();
    }

    createConfetti() {
        const colors = ['#ff6666', '#6666ff', '#ffdd55', '#55cc55', '#ff9966', '#66ccff'];
        const board = document.getElementById('game-board');

        for (let i = 0; i < 50; i++) {
            setTimeout(() => {
                const confetti = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
                const x = Math.random() * 11;
                const y = Math.random() * 11;
                const color = colors[Math.floor(Math.random() * colors.length)];
                const size = Math.random() * 0.3 + 0.1;

                confetti.setAttribute('cx', x);
                confetti.setAttribute('cy', y);
                confetti.setAttribute('r', size);
                confetti.setAttribute('fill', color);
                confetti.style.opacity = '0.9';
                board.appendChild(confetti);

                setTimeout(() => {
                    if (confetti.parentNode) {
                        confetti.parentNode.removeChild(confetti);
                    }
                }, 3000);
            }, i * 50);
        }
    }

    updatePiecePosition(piece) {
        this.board.placePiece(piece, piece.position);
    }

    nextPlayer() {
        // Pflichtzug-Überprüfung
        if (this.lastMoveWasMandatory === false &&
            (this.mandatoryCapture || this.mandatoryMoveFromHome) &&
            this.touchedPiece) {
            this.ui.updateStatus("REGEL 13: Pflichtzug nicht durchgeführt! Figur zurück und nächster Spieler.", 'error');

            // KORREKTUR: homePositions ist in board.homePositions
            const homePositions = this.board.homePositions[this.touchedPiece.playerId];

            if (homePositions) {
                const firstFreeHome = homePositions.find(pos =>
                    !this.pieces.some(p =>
                        p.playerId === this.touchedPiece.playerId &&
                        p.isHome &&
                        Math.abs(p.position.x - pos.x) < 0.1 &&
                        Math.abs(p.position.y - pos.y) < 0.1 &&
                        p.id !== this.touchedPiece.id
                    )
                );

                if (firstFreeHome) {
                    this.touchedPiece.position = firstFreeHome;
                    this.touchedPiece.isHome = true;
                    this.touchedPiece.pathIndex = -1;
                    this.updatePiecePosition(this.touchedPiece);

                    const svgPiece = document.getElementById(this.touchedPiece.id);
                    if (svgPiece) {
                        svgPiece.classList.add('in-home');
                    }
                }
            }
        }

        // Aktuellen Spieler deaktivieren
        this.players.players[this.currentPlayerIndex].active = false;

        // Nächsten Spieler bestimmen
        this.currentPlayerIndex = (this.currentPlayerIndex + 1) % this.players.players.length;
        this.players.players[this.currentPlayerIndex].active = true;

        // Reset für nächsten Spieler
        this.diceValue = 0;
        this.rollsThisTurn = 0;
        this.hasMovedThisTurn = false;
        this.dice.showDiceFace(1);
        this.mandatoryCapture = false;
        this.mandatoryMoveFromHome = false;
        this.touchedPiece = null;
        this.lastMoveWasMandatory = false;

        this.players.createPlayersInfo();
        this.startTurn();

        // Zustand nach Spielerwechsel speichern
        this.history.saveState();
    }

    restartGame() {
        if (confirm("Möchten Sie das Spiel wirklich neu starten? Der aktuelle Spielstand geht verloren.")) {
            this.resetGame();
        }
    }

    // Sofort noch einmal mit denselben Spielern
    rematch() {
        this.players.adoptPlayers();
        this.resetGame();
        this.startGame();
    }

    // Zurück zu "Spiel einrichten"
    resetGame() {
        this.winDialog.close();
        this.clearPendingAction();
        this.saveLoad.clearAutoSave();
        document.getElementById('dice-3d').classList.remove('rolling');
        this.showPlayerSelection();

        // Reset aller Daten
        this.players.reset();
        this.pieces = [];
        this.stats.resetStatistics();
        this.gameState = 'selection';
        this.currentPlayerIndex = -1;
        this.diceValue = 0;
        this.rollsThisTurn = 0;
        this.maxRolls = 3;
        this.selectedPiece = null;
        this.startRollsDone = 0;
        this.hasMovedThisTurn = false;
        this.isRolling = false;
        this.isMoving = false;
        this.mandatoryCapture = false;
        this.mandatoryMoveFromHome = false;
        this.touchedPiece = null;
        this.lastMoveWasMandatory = false;
        this.captureNote = null;

        // History zurücksetzen
        this.history.resetHistory();

        // UI zurücksetzen
        document.getElementById('start-dice-container').innerHTML = '';
        this.dice.showDiceFace(1);
        this.ui.updateRollCounter();
        this.stats.updateStatistics();
    }

    // Getter für den aktuellen Spieler
    get currentPlayer() {
        return this.players.players[this.currentPlayerIndex];
    }
}