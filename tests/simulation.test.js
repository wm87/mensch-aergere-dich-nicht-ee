import assert from 'node:assert/strict';
import test from 'node:test';
import { chooseMove } from '../src/core/bot.js';
import { cellOf } from '../src/core/layout.js';
import { allowedMoves } from '../src/core/rules.js';
import { createGame, move, passTurn, roll, rollOpening, standings } from '../src/core/state.js';
import { seededRandom } from './helpers.js';

// Spielt eine Partie zu Ende und prüft nach jedem Schritt, dass keine zwei Figuren auf einem Feld stehen
function playOut(seats, random, choose = () => chooseMove) {
    let state = createGame(seats.map(seat => ({ seat, name: '', bot: true })));
    for (let step = 0; step < 20000 && state.phase !== 'over'; step++) {
        const value = 1 + Math.floor(random() * 6);
        if (state.phase === 'opening') state = rollOpening(state, value);
        else if (state.phase === 'roll') state = roll(state, value);
        else if (state.phase === 'pass') state = passTurn(state);
        else state = move(state, choose(state)(state, random).piece);

        const cells = state.pieces.flatMap((own, index) => own.map((progress, piece) => cellOf(state.players[index].seat, piece, progress).join()));
        assert.equal(new Set(cells).size, cells.length, 'Zwei Figuren auf einem Feld');
    }
    return state;
}

test('Jede Partie endet mit genau einem Sieger', () => {
    const random = seededRandom(1914);
    for (const seats of [[0, 1], [0, 2], [1, 3], [0, 1, 2], [1, 2, 3], [0, 1, 2, 3]]) {
        for (let game = 0; game < 10; game++) {
            const state = playOut(seats, random);
            assert.equal(state.phase, 'over');
            assert.equal(standings(state)[0].inGoal, 4);
            assert.equal(standings(state).filter(({ inGoal }) => inGoal === 4).length, 1);
        }
    }
});

test('Der Computer spielt deutlich besser als der Zufall', () => {
    const random = seededRandom(42);
    const pickAny = state => {
        const { moves } = allowedMoves(state);
        return moves[Math.floor(random() * moves.length)];
    };
    let wins = 0;
    for (let game = 0; game < 200; game++) {
        const state = playOut([0, 2], random, ({ turn }) => turn === 0 ? chooseMove : pickAny);
        if (standings(state)[0].index === 0) wins++;
    }
    assert.ok(wins > 140, `nur ${wins} von 200 Siegen`);
});
