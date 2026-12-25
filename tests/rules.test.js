import assert from 'node:assert/strict';
import test from 'node:test';
import { allowedMoves, legalMoves, throwsPerTurn } from '../src/core/rules.js';
import { createGame, move, roll, rollOpening } from '../src/core/state.js';
import { position } from './helpers.js';

const pieces = moves => moves.map(({ piece }) => piece);

test('Regel 1: Die höchste Zahl beginnt', () => {
    let state = createGame([{ seat: 0 }, { seat: 1 }, { seat: 2 }]);
    for (const value of [3, 5, 2]) state = rollOpening(state, value);
    assert.equal(state.phase, 'roll');
    assert.equal(state.turn, 1);
});

test('Regel 2: Drei Würfe, solange keine Figur vorrücken kann', () => {
    assert.equal(throwsPerTurn([-1, -1, -1, -1]), 3);
    assert.equal(throwsPerTurn([-1, -1, 42, 43]), 3);
    assert.equal(throwsPerTurn([-1, -1, 41, 43]), 1);
    assert.equal(throwsPerTurn([-1, -1, -1, 0]), 1);
});

test('Regel 3: Nach drei Würfen ohne 6 ist der Nächste dran', () => {
    let state = position({ blue: [-1, -1, -1, -1], red: [-1, -1, -1, -1] }, { throwsMax: 3 });
    state = roll(state, 2);
    state = roll(state, 5);
    assert.equal(state.phase, 'roll');
    state = roll(state, 1);
    assert.equal(state.phase, 'pass');
});

test('Regel 4: Mit einer 6 muss eine Figur aus der Ecke', () => {
    const { moves, rule } = allowedMoves(position({ blue: [-1, -1, 10, 20], red: [-1, -1, -1, -1] }, { die: 6 }));
    assert.deepEqual(pieces(moves), [0, 1]);
    assert.equal(rule, 4);
});

test('Regel 5: Das Startfeld muss frei gemacht werden', () => {
    const { moves, rule } = allowedMoves(position({ blue: [-1, 0, 10, 20], red: [-1, -1, -1, -1] }, { die: 3 }));
    assert.deepEqual(pieces(moves), [1]);
    assert.equal(rule, 5);
});

test('Regel 5 gilt nicht mehr, wenn keine Figur in der Ecke wartet', () => {
    const { moves, rule } = allowedMoves(position({ blue: [30, 0, 10, 20], red: [-1, -1, -1, -1] }, { die: 3 }));
    assert.deepEqual(pieces(moves), [0, 1, 2, 3]);
    assert.equal(rule, null);
});

test('Regel 7: Nach einer 6 ist derselbe Spieler noch einmal dran', () => {
    const state = move(roll(position({ blue: [5, 12, 20, 30], red: [-1, -1, -1, -1] }), 6), 0);
    assert.equal(state.turn, 0);
    assert.equal(state.phase, 'roll');
});

test('Regel 9: Eigene Figuren werden übersprungen, aber nicht besetzt', () => {
    const { moves } = allowedMoves(position({ blue: [5, 7, 9, 20], red: [-1, -1, -1, -1] }, { die: 4 }));
    assert.deepEqual(pieces(moves), [1, 2, 3]);
});

test('Regel 10: Schlagen ist Pflicht und schickt die Figur in die Ecke', () => {
    // Rot startet zehn Felder nach Blau: Fortschritt 2 von Rot liegt auf Fortschritt 12 von Blau
    const state = position({ blue: [8, 20, 25, 30], red: [2, -1, -1, -1] }, { die: 4, phase: 'move' });
    assert.deepEqual(pieces(allowedMoves(state).moves), [0]);
    const next = move(state, 0);
    assert.equal(next.pieces[1][0], -1);
    assert.equal(next.tally[0].captures, 1);
    assert.equal(next.tally[1].captured, 1);
});

test('Regel 10: Doppelte Pflicht geht vor einfacher', () => {
    // Rot steht auf dem Startfeld von Blau (Fortschritt 30) und zusätzlich in Reichweite von Figur 2
    const state = position({ blue: [-1, -1, 8, 20], red: [30, 4, -1, -1] }, { die: 6 });
    assert.deepEqual(pieces(legalMoves(state).filter(option => option.captures)), [0, 1, 2]);
    assert.deepEqual(pieces(allowedMoves(state).moves), [0, 1]);
});

test('Regel 14: Einrücken nur augengenau und ohne zu überspringen', () => {
    const inFront = position({ blue: [38, -1, 41, -1], red: [-1, -1, -1, -1] });
    assert.deepEqual(pieces(legalMoves({ ...inFront, die: 2 })), [0, 2]); // auf Zielfeld 1 bzw. bis ganz nach innen
    assert.deepEqual(pieces(legalMoves({ ...inFront, die: 3 })), []);     // besetzt bzw. zu weit
    assert.deepEqual(pieces(legalMoves({ ...inFront, die: 4 })), []);     // müsste die eigene Figur überspringen
});

test('Regel 16: Vier Figuren im Ziel gewinnen', () => {
    const state = position({ blue: [39, 41, 42, 43], red: [-1, -1, -1, -1] }, { die: 1, phase: 'move' });
    assert.equal(move(state, 0).phase, 'over');
});

test('Unerlaubte Züge werden abgelehnt', () => {
    const state = position({ blue: [-1, 0, 10, 20], red: [-1, -1, -1, -1] }, { die: 3, phase: 'move' });
    assert.throws(() => move(state, 2));
});
