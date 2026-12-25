const STORAGE_KEY = 'mensch_aergere_settings';

// Einstellungen, die über den Spielstart hinaus erhalten bleiben
export class Settings {
    constructor() {
        this.sound = true;
        this.playerCount = 4;
        this.playerNames = null; // null: Standardnamen
        this.bots = [false, true, true, true]; // Beim ersten Besuch: ein Mensch gegen drei Computer
        this.load();
    }

    load() {
        try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
            if (typeof saved.sound === 'boolean') this.sound = saved.sound;
            if ([2, 3, 4].includes(saved.playerCount)) this.playerCount = saved.playerCount;
            if (this.isListOf(saved.playerNames, 'string')) this.playerNames = saved.playerNames;
            if (this.isListOf(saved.bots, 'boolean')) this.bots = saved.bots;
        } catch (e) {
            console.warn('Einstellungen konnten nicht geladen werden:', e);
        }
    }

    isListOf(list, type) {
        return Array.isArray(list) && list.length === 4 && list.every(value => typeof value === type);
    }

    save(changes) {
        Object.assign(this, changes);
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(this));
        } catch (e) {
            console.warn('Einstellungen konnten nicht gespeichert werden:', e);
        }
    }
}
