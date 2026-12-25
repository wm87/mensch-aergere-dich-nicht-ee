import { FIRST_GOAL, HOME, TRACK, isOnTrack, trackField } from './layout.js';
import { allowedMoves } from './rules.js';

// Gewichte der Zugbewertung, in Turnieren über einige zehntausend Partien ermittelt.
// Gegen zufällige Züge gewinnt der Computer damit rund 80 % (zu zweit) statt 50 %.
const WEIGHTS = {
    progress: 0.4,       // je Feld nach vorn
    dangerAhead: 1.2,    // je Gegner, der das neue Feld erreichen kann
    dangerBehind: 1,     // je Gegner, dem die Figur damit entkommt
    enemyStart: 2.4,     // auf einem Startfeld, auf das der Gegner herauskommen kann
    chase: 0.8,          // Gegner in Wurfweite vor der Figur
    enterGoal: 7.3,
    advanceInGoal: 12,   // macht den Weg für nachfolgende Figuren frei
    goalDepth: 8         // je Zielfeld nach innen
};

// Computergegner: bewertet jeden erlaubten Zug und nimmt den aussichtsreichsten
export function chooseMove(state, random = Math.random) {
    const rated = allowedMoves(state).moves.map(move => ({ move, score: rate(state, move) + random() / 100 }));
    return rated.reduce((best, option) => option.score > best.score ? option : best).move;
}

function rate(state, { from, to, captures }) {
    let score = 0;

    // Je weiter die gegnerische Figur ist, desto mehr lohnt sich das Schlagen
    if (captures) score += 10 + state.pieces[captures.player][captures.piece];

    if (to >= FIRST_GOAL) {
        score += isOnTrack(from) ? WEIGHTS.enterGoal : WEIGHTS.advanceInGoal;
        score += WEIGHTS.goalDepth * (to - FIRST_GOAL);
    } else {
        const { hunters, onEnemyStart, prey } = surroundings(state, to);
        score += WEIGHTS.progress * to + WEIGHTS.chase * prey;
        score -= (hunters * WEIGHTS.dangerAhead + onEnemyStart * WEIGHTS.enemyStart) * loss(to);
    }

    if (isOnTrack(from)) {
        const { hunters, onEnemyStart, prey } = surroundings(state, from);
        score += (hunters * WEIGHTS.dangerBehind + onEnemyStart * WEIGHTS.enemyStart) * loss(from);
        score -= WEIGHTS.chase * prey;
    }
    return score;
}

// Was es kostet, wenn die Figur geschlagen wird (ein bestimmter Wurf fällt mit 1/6)
function loss(progress) {
    return (progress + 12) / 6;
}

// Was rund um ein Feld los ist: Verfolger in Wurfweite, Beute in Wurfweite, fremdes Startfeld
function surroundings({ players, pieces, turn }, progress) {
    const field = trackField(players[turn].seat, progress);
    const result = { hunters: 0, onEnemyStart: 0, prey: 0 };

    players.forEach(({ seat }, player) => {
        if (player === turn) return;

        for (const enemy of pieces[player]) {
            if (enemy === HOME && trackField(seat, 0) === field) result.onEnemyStart = 1;
            if (!isOnTrack(enemy)) continue;

            const ahead = (trackField(seat, enemy) - field + TRACK.length) % TRACK.length;
            const behind = TRACK.length - ahead;
            if (behind <= 6 && enemy + behind < FIRST_GOAL) result.hunters++;
            if (ahead >= 1 && ahead <= 6 && progress + ahead < FIRST_GOAL) result.prey += (enemy + 5) / 6;
        }
    });
    return result;
}
