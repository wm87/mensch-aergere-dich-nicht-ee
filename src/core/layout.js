// Das Brett: ein Raster aus 11 × 11 Zellen. Alle Positionen sind Zellen [Spalte, Zeile].

export const SEATS = [
    { key: 'blue', label: 'Blau' },    // oben links
    { key: 'red', label: 'Rot' },      // oben rechts
    { key: 'yellow', label: 'Gelb' },  // unten rechts
    { key: 'green', label: 'Grün' }    // unten links
];

// Die Laufbahn im Uhrzeigersinn, beginnend beim Startfeld von Blau
export const TRACK = [
    [0, 4], [1, 4], [2, 4], [3, 4], [4, 4], [4, 3], [4, 2], [4, 1], [4, 0], [5, 0],
    [6, 0], [6, 1], [6, 2], [6, 3], [6, 4], [7, 4], [8, 4], [9, 4], [10, 4], [10, 5],
    [10, 6], [9, 6], [8, 6], [7, 6], [6, 6], [6, 7], [6, 8], [6, 9], [6, 10], [5, 10],
    [4, 10], [4, 9], [4, 8], [4, 7], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6], [0, 5]
];

// Zielfelder je Platz, von außen nach innen
export const GOALS = [
    [[1, 5], [2, 5], [3, 5], [4, 5]],
    [[5, 1], [5, 2], [5, 3], [5, 4]],
    [[9, 5], [8, 5], [7, 5], [6, 5]],
    [[5, 9], [5, 8], [5, 7], [5, 6]]
];

// Eckfelder, auf denen die Figuren warten
export const HOMES = [
    [[0, 0], [1, 0], [0, 1], [1, 1]],
    [[9, 0], [10, 0], [9, 1], [10, 1]],
    [[9, 9], [10, 9], [9, 10], [10, 10]],
    [[0, 9], [1, 9], [0, 10], [1, 10]]
];

// Eine Figur kennt nur ihren Fortschritt: -1 = Ecke, 0–39 = Laufbahn, 40–43 = Ziel
export const HOME = -1;
export const FIRST_GOAL = 40;
export const LAST_GOAL = 43;

// Nummer des Laufbahnfelds, das ein Platz bei diesem Fortschritt erreicht
export function trackField(seat, progress) {
    return (seat * 10 + progress) % TRACK.length;
}

export function cellOf(seat, piece, progress) {
    if (progress === HOME) return HOMES[seat][piece];
    if (progress >= FIRST_GOAL) return GOALS[seat][progress - FIRST_GOAL];
    return TRACK[trackField(seat, progress)];
}

export function isOnTrack(progress) {
    return progress > HOME && progress < FIRST_GOAL;
}
