import { FIRST_GOAL, HOME } from './layout.js';
import { allowedMoves, legalMoves, throwsPerTurn } from './rules.js';

export const STATE_VERSION = 2;

// Der komplette Spielstand als einfaches Objekt. Jede Funktion hier gibt einen neuen Stand zurück,
// deshalb sind Undo, Speichern und Tests nur eine Frage des Aufhebens.
//
// phase: opening (um den Start würfeln) | roll | move (Figur wählen) | pass (kein Zug möglich) | over
export function createGame(players) {
    return {
        version: STATE_VERSION,
        phase: 'opening',
        players: players.map(({ seat, name, bot }) => ({ seat, name, bot, opening: 0 })),
        pieces: players.map(() => [HOME, HOME, HOME, HOME]),
        turn: 0,
        die: 0,
        throwsUsed: 0,
        throwsMax: 3,
        seconds: 0,
        tally: players.map(() => ({ rolls: 0, sixes: 0, moves: 0, captures: 0, captured: 0 }))
    };
}

// Regel 1: Jeder würfelt einmal, die höchste Zahl beginnt
export function rollOpening(state, value) {
    const next = structuredClone(state);
    next.players[next.turn].opening = value;

    if (next.turn < next.players.length - 1) {
        next.turn++;
        return next;
    }

    const highest = Math.max(...next.players.map(player => player.opening));
    return beginThrows({ ...next, phase: 'roll', turn: next.players.findIndex(player => player.opening === highest) });
}

export function roll(state, value) {
    const next = structuredClone(state);
    const tally = next.tally[next.turn];
    next.die = value;
    next.throwsUsed++;
    tally.rolls++;
    if (value === 6) tally.sixes++;

    if (legalMoves(next).length > 0) return { ...next, phase: 'move' };
    if (value === 6) return beginThrows(next); // Regel 7: nach einer 6 noch einmal
    if (next.throwsUsed < next.throwsMax) return { ...next, die: 0 };
    return { ...next, phase: 'pass' };
}

export function move(state, piece) {
    const chosen = allowedMoves(state).moves.find(option => option.piece === piece);
    if (!chosen) throw new Error(`Figur ${piece} darf nicht ziehen`);

    const next = structuredClone(state);
    const own = next.pieces[next.turn];
    own[piece] = chosen.to;
    next.tally[next.turn].moves++;

    if (chosen.captures) {
        next.pieces[chosen.captures.player][chosen.captures.piece] = HOME;
        next.tally[next.turn].captures++;
        next.tally[chosen.captures.player].captured++;
    }

    // Regel 16: Wer alle Figuren im Ziel hat, gewinnt
    if (own.every(progress => progress >= FIRST_GOAL)) return { ...next, phase: 'over' };
    return next.die === 6 ? beginThrows(next) : passTurn(next);
}

export function passTurn(state) {
    return beginThrows({ ...state, turn: (state.turn + 1) % state.players.length });
}

function beginThrows(state) {
    return { ...state, phase: 'roll', die: 0, throwsUsed: 0, throwsMax: throwsPerTurn(state.pieces[state.turn]) };
}

// Zwischenstand: Wer ist am weitesten? 176 Felder sind alle vier Figuren im Ziel.
export const FULL_DISTANCE = 176;

export function standings({ players, pieces }) {
    return players
        .map((player, index) => ({
            player,
            index,
            steps: pieces[index].reduce((sum, progress) => sum + progress + 1, 0),
            inGoal: pieces[index].filter(progress => progress >= FIRST_GOAL).length
        }))
        .sort((a, b) => b.inGoal === 4 ? 1 : a.inGoal === 4 ? -1 : b.steps - a.steps);
}
