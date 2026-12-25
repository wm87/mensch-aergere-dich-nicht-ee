import { loadRecords, saveRecords } from './storage.js';

const sum = (tally, key) => tally.reduce((total, player) => total + player[key], 0);

// Auszeichnungen: Partiebezogene bleiben erhalten, sobald sie einmal erreicht sind
export const BADGES = [
    { id: 'hunter', name: 'Aggressor', text: '5 Figuren in einer Partie geschlagen', earned: ({ tally }) => sum(tally, 'captures') >= 5 },
    { id: 'lucky', name: 'Glückspilz', text: '10 Sechser in einer Partie', earned: ({ tally }) => sum(tally, 'sixes') >= 10 },
    { id: 'regular', name: 'Veteran', text: '10 Partien gespielt', earned: (_, records) => records.gamesPlayed >= 10 },
    { id: 'gambler', name: 'Spielernatur', text: '25 Partien gespielt', earned: (_, records) => records.gamesPlayed >= 25 },
    { id: 'roller', name: 'Würfelmeister', text: '1.000 Würfe gesammelt', earned: (_, records) => records.totalRolls >= 1000 }
];

export function recordWin(state, winner) {
    const records = loadRecords();
    records.gamesPlayed++;
    records.totalRolls += sum(state.tally, 'rolls');
    records.totalMoves += sum(state.tally, 'moves');
    records.gameTimes = [...records.gameTimes, state.seconds].slice(-100);

    if (!records.fastestWin || state.seconds < records.fastestWin.time) {
        records.fastestWin = { name: winner.name, time: state.seconds };
    }

    const entry = records.winners.find(({ name }) => name === winner.name);
    if (entry) entry.wins++;
    else records.winners.push({ name: winner.name, wins: 1 });
    records.winners.sort((a, b) => b.wins - a.wins);

    const earned = BADGES.filter(({ id, earned }) => !records.badges.includes(id) && earned(state, records));
    records.badges.push(...earned.map(({ id }) => id));
    saveRecords(records);
    return earned;
}

export function formatTime(seconds) {
    const pad = value => String(value).padStart(2, '0');
    const [hours, minutes] = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60];
    return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds % 60)}` : `${minutes}:${pad(seconds % 60)}`;
}
