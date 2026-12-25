const TRACK_LENGTH = 40;

// Computergegner: wählt aus den erlaubten Zügen den aussichtsreichsten
export function chooseMove(game, moves) {
    let bestMove = null;
    let bestScore = -Infinity;

    moves.forEach(move => {
        const score = rateMove(game, move) + Math.random(); // Zufall entscheidet bei Gleichstand
        if (score > bestScore) {
            bestMove = move;
            bestScore = score;
        }
    });

    return bestMove;
}

function rateMove(game, { piece, fromHome, wouldCapture }) {
    const from = piece.pathIndex;
    const to = fromHome ? 0 : from + game.diceValue;
    let score = to / 4;

    if (wouldCapture) {
        // Je weiter die gegnerische Figur ist, desto mehr lohnt sich das Schlagen
        const field = getField(game, piece.playerId, to);
        const victim = game.pieces.find(p =>
            p.playerId !== piece.playerId && isOnTrack(p) && getField(game, p.playerId, p.pathIndex) === field);
        score += 40 + victim.pathIndex;
    }

    if (to >= TRACK_LENGTH) {
        // Figur ins Ziel retten; im Ziel nur weiterrücken, wenn nichts Besseres geht
        score += from < TRACK_LENGTH ? 35 : -15;
    } else {
        score -= countThreats(game, piece.playerId, to) * getValue(to);
    }

    if (isOnTrack(piece)) {
        score += countThreats(game, piece.playerId, from) * getValue(from);
    }

    return score;
}

// Was der Verlust einer Figur kostet
function getValue(pathIndex) {
    return 8 + pathIndex / 2;
}

// Wie viele gegnerische Figuren das Feld mit dem nächsten Wurf erreichen können
function countThreats(game, playerId, pathIndex) {
    const field = getField(game, playerId, pathIndex);

    return game.pieces.filter(enemy => {
        if (enemy.playerId === playerId) return false;
        if (enemy.isHome) return getField(game, enemy.playerId, 0) === field;
        if (!isOnTrack(enemy)) return false;

        const distance = (field - getField(game, enemy.playerId, enemy.pathIndex) + TRACK_LENGTH) % TRACK_LENGTH;
        return distance >= 1 && distance <= 6 && enemy.pathIndex + distance < TRACK_LENGTH;
    }).length;
}

function isOnTrack(piece) {
    return !piece.isHome && piece.pathIndex < TRACK_LENGTH;
}

function getField(game, playerId, pathIndex) {
    return (game.board.startIndices[playerId] + pathIndex) % TRACK_LENGTH;
}
