import { FIRST_GOAL, HOME, LAST_GOAL, isOnTrack, trackField } from './layout.js';

// Alle Züge, die der Wurf dem Spieler am Zug erlaubt
export function legalMoves({ players, pieces, turn, die }) {
    const own = pieces[turn];
    const { seat } = players[turn];

    return own.flatMap((from, piece) => {
        if (from === HOME && die !== 6) return [];

        const to = from === HOME ? 0 : from + die;
        // Eigene Figuren blockieren ihr Feld, im Ziel zusätzlich den Weg (Regeln 9 und 14)
        const isBlocked = own.some(other => other === to || (other >= FIRST_GOAL && other > from && other < to));
        if (to > LAST_GOAL || isBlocked) return [];

        return [{ piece, from, to, captures: findOpponent(players, pieces, turn, seat, to) }];
    });
}

function findOpponent(players, pieces, turn, seat, to) {
    if (!isOnTrack(to)) return null;

    const field = trackField(seat, to);
    for (const [player, opponent] of players.entries()) {
        if (player === turn) continue;
        const piece = pieces[player].findIndex(progress => isOnTrack(progress) && trackField(opponent.seat, progress) === field);
        if (piece >= 0) return { player, piece };
    }
    return null;
}

// Pflichtzüge schränken die Auswahl ein. `rule` nennt die Regel, die gerade greift.
export function allowedMoves(state) {
    const moves = legalMoves(state);
    const hasPieceAtHome = state.pieces[state.turn].includes(HOME);

    // Regel 4: Figur aus der Ecke setzen. Regel 5: Startfeld frei machen.
    const startMoves = moves.filter(({ from }) => from === HOME || (hasPieceAtHome && from === 0));

    // Regel 10: Schlagen geht vor, doppelte Pflicht (10 + 4 oder 10 + 5) vor einfacher
    const captures = moves.filter(move => move.captures);
    if (captures.length > 0) {
        const doubleDuty = captures.filter(move => startMoves.includes(move));
        return { moves: doubleDuty.length > 0 ? doubleDuty : captures, rule: 10 };
    }

    if (startMoves.length > 0) return { moves: startMoves, rule: startMoves[0].from === HOME ? 4 : 5 };
    return { moves, rule: null };
}

// Regeln 2 und 6: drei Würfe, solange keine Figur auf dem Spielfeld noch vorrücken kann
export function throwsPerTurn(own) {
    const canAdvance = own.some(progress =>
        isOnTrack(progress) || (progress >= FIRST_GOAL && progress < LAST_GOAL && !own.includes(progress + 1)));
    return canAdvance ? 1 : 3;
}
