import { STATE_VERSION } from '../core/state.js';

// Alles, was über einen Besuch hinaus erhalten bleibt, liegt im localStorage dieses Browsers
function read(key, fallback) {
    try {
        return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
        return fallback;
    }
}

function write(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch (error) {
        console.warn('Speichern nicht möglich:', error);
        return false;
    }
}

// ---------- Einstellungen ----------
const SETTINGS_KEY = 'madn.settings';

export const settings = {
    sound: true,
    // kind: human | bot | empty. Leerer Name: Standardname
    seats: [
        { kind: 'human', name: '' },
        { kind: 'bot', name: '' },
        { kind: 'bot', name: '' },
        { kind: 'bot', name: '' }
    ],
    ...read(SETTINGS_KEY, readFormerSettings())
};

// Namen und Ton aus der ersten Version der App übernehmen
function readFormerSettings() {
    const former = read('mensch_aergere_settings', null);
    if (!Array.isArray(former?.playerNames) || !Array.isArray(former.bots)) return {};

    const isDefaultName = name => /\((Blau|Rot|Gelb|Grün)\)$/.test(name);
    return {
        sound: former.sound !== false,
        seats: [0, 1, 2, 3].map(seat => ({
            kind: seat >= former.playerCount ? 'empty' : former.bots[seat] ? 'bot' : 'human',
            name: isDefaultName(former.playerNames[seat]) ? '' : String(former.playerNames[seat] ?? '')
        }))
    };
}

export function saveSettings(changes) {
    Object.assign(settings, changes);
    write(SETTINGS_KEY, settings);
}

// ---------- Spielstände ----------
const AUTOSAVE_KEY = 'madn.autosave';
const SLOTS_KEY = 'madn.slots';
export const SLOT_COUNT = 5;

const isUsable = state => state?.version === STATE_VERSION;

export function loadAutosave() {
    const state = read(AUTOSAVE_KEY, null);
    return isUsable(state) ? state : null;
}

export function saveAutosave(state) {
    write(AUTOSAVE_KEY, state);
}

export function clearAutosave() {
    localStorage.removeItem(AUTOSAVE_KEY);
}

export function loadSlots() {
    const slots = read(SLOTS_KEY, []);
    return Array.from({ length: SLOT_COUNT }, (_, index) => isUsable(slots[index]?.state) ? slots[index] : null);
}

export function saveSlot(index, state) {
    const slots = loadSlots();
    slots[index] = { savedAt: Date.now(), state };
    return write(SLOTS_KEY, slots);
}

export function clearSlot(index) {
    const slots = loadSlots();
    slots[index] = null;
    write(SLOTS_KEY, slots);
}

// ---------- Bestenliste ----------
const RECORDS_KEY = 'mensch_aergere_global_stats';

export function loadRecords() {
    return cleanRecords(read(RECORDS_KEY, {}));
}

export function saveRecords(records) {
    write(RECORDS_KEY, records);
}

// Auch importierte Dateien laufen hier durch: Unbekanntes und Kaputtes fällt weg
export function cleanRecords(raw) {
    const number = value => Math.max(0, Number(value) || 0);
    const list = value => Array.isArray(value) ? value : [];

    return {
        gamesPlayed: number(raw?.gamesPlayed),
        totalRolls: number(raw?.totalRolls),
        totalMoves: number(raw?.totalMoves),
        gameTimes: list(raw?.gameTimes).map(number).filter(Boolean),
        fastestWin: raw?.fastestWin ? { name: String(raw.fastestWin.name), time: number(raw.fastestWin.time) } : null,
        winners: list(raw?.winners).map(entry => ({ name: String(entry?.name), wins: number(entry?.wins) })),
        badges: list(raw?.badges).map(String)
    };
}
