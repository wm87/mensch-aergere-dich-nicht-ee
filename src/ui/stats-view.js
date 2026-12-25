import { SEATS } from '../core/layout.js';
import { FULL_DISTANCE, standings } from '../core/state.js';
import { BADGES, formatTime } from '../app/records.js';
import { cleanRecords, loadRecords, saveRecords } from '../app/storage.js';
import { button, h, icon, toast } from './dom.js';
import { confirmSheet, openSheet, tabs } from './sheet.js';

export function openStats(state) {
    openSheet('Statistik', ...tabs([
        ...(state ? [{ label: 'Diese Partie', content: () => matchView(state) }] : []),
        { label: 'Alle Partien', content: totalsView },
        { label: 'Erfolge', content: badgesView }
    ]));
}

function matchView(state) {
    const rows = standings(state).map(({ player, index, steps, inGoal }) => {
        const { rolls, sixes, captures, captured } = state.tally[index];
        return h('li', { 'data-seat': SEATS[player.seat].key },
            h('strong', {}, player.name),
            h('span', { class: 'goal' }, `${inGoal}/4 im Ziel`),
            h('span', { class: 'bar', style: { '--part': steps / FULL_DISTANCE } }),
            h('small', {}, `${rolls} Würfe · ${sixes} Sechser · ${captures} geschlagen · ${captured} verloren`));
    });
    return h('div', {}, h('ol', { class: 'race' }, rows), h('p', { class: 'note' }, `Spielzeit ${formatTime(state.seconds)}`));
}

function totalsView() {
    const records = loadRecords();
    const average = records.gameTimes.reduce((sum, time) => sum + time, 0) / records.gameTimes.length;
    const figure = (value, label) => h('div', {}, h('strong', {}, value), h('span', {}, label));

    return h('div', {},
        h('div', { class: 'figures' },
            figure(records.gamesPlayed.toLocaleString('de'), 'Partien'),
            figure(records.totalRolls.toLocaleString('de'), 'Würfe'),
            figure(average ? formatTime(Math.round(average)) : '–', 'Ø Dauer'),
            figure(records.fastestWin ? formatTime(records.fastestWin.time) : '–', 'Schnellster Sieg')),
        records.winners.length > 0
            ? h('ol', { class: 'winners' }, records.winners.slice(0, 5).map(({ name, wins }) =>
                h('li', {}, h('span', {}, name), h('strong', {}, wins === 1 ? '1 Sieg' : `${wins} Siege`))))
            : h('p', { class: 'note' }, 'Noch keine Partie beendet. Die erste Siegerin oder der erste Sieger steht hier.'),
        h('div', { class: 'actions small' },
            button('export', 'Sichern', exportRecords),
            button('install', 'Einlesen', importRecords),
            button('trash', 'Löschen', () => confirmSheet('Statistik löschen?', 'Alle Siege, Zeiten und Erfolge auf diesem Gerät gehen verloren.', 'Löschen', () => {
                saveRecords({});
                toast('Statistik gelöscht');
            }))));
}

function badgesView() {
    const { badges } = loadRecords();
    return h('ul', { class: 'badges' }, BADGES.map(({ id, name, text }) => {
        const isEarned = badges.includes(id);
        return h('li', { class: isEarned ? 'earned' : '' }, icon(isEarned ? 'check' : 'lock'), h('strong', {}, name), h('small', {}, text));
    }));
}

function exportRecords() {
    const data = JSON.stringify({ exportVersion: '2.0', exportDate: new Date().toISOString(), globalStats: loadRecords() }, null, 2);
    const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    h('a', { href: url, download: `maedn_stats_${new Date().toISOString().slice(0, 10)}.json` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function importRecords() {
    const input = h('input', {
        type: 'file', accept: '.json,application/json', onchange: async () => {
            try {
                const { globalStats } = JSON.parse(await input.files[0].text());
                if (!Array.isArray(globalStats?.winners)) throw new Error('Keine Statistik in der Datei');
                saveRecords(cleanRecords(globalStats));
                openStats();
                toast('Statistik eingelesen');
            } catch {
                toast('Diese Datei enthält keine Statistik');
            }
        }
    });
    input.click();
}
