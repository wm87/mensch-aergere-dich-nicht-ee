import { createGame } from '../src/core/state.js';

// Spielstand mit freier Stellung: position({ blue: [0, -1, -1, -1], red: [5, …] }, { die: 6 })
export function position(pieces, changes = {}) {
    const seats = ['blue', 'red', 'yellow', 'green'];
    const players = Object.keys(pieces).map(key => ({ seat: seats.indexOf(key), name: key, bot: false }));
    return { ...createGame(players), phase: 'roll', throwsMax: 1, ...changes, pieces: Object.values(pieces) };
}

// Zufall mit festem Startwert, damit jeder Lauf gleich ist
export function seededRandom(seed) {
    return () => {
        seed = (seed + 0x6D2B79F5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
