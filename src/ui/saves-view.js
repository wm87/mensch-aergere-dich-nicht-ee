import { SEATS } from '../core/layout.js';
import { formatTime } from '../app/records.js';
import { clearSlot, loadSlots, saveSlot } from '../app/storage.js';
import { button, h, icon, toast } from './dom.js';
import { openSheet } from './sheet.js';

// state: aktuelle Partie oder null (dann nur laden). onLoad bekommt den gewählten Spielstand.
export function openSaves(state, onLoad) {
    const refresh = () => openSaves(state, onLoad);

    const rows = loadSlots().map((slot, index) => {
        const save = state && button('saves', slot ? h('span', {}, 'Ersetzen') : 'Speichern', () => {
            toast(saveSlot(index, state) ? 'Spiel gespeichert' : 'Speichern nicht möglich');
            refresh();
        }, slot ? { class: 'button replace', 'aria-label': `Platz ${index + 1} ersetzen` } : {});
        if (!slot) return h('li', { class: 'free' }, h('span', {}, h('strong', {}, `Platz ${index + 1}`), h('small', {}, 'frei')), save);

        const date = new Date(slot.savedAt).toLocaleString('de', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
        const pawns = slot.state.players.map(({ seat, name }) => h('i', { 'data-seat': SEATS[seat].key, title: name }, icon('pawn')));
        return h('li', {},
            h('span', {}, h('strong', {}, date), h('small', {}, pawns, ` ${formatTime(slot.state.seconds)}`)),
            save,
            button('play', 'Laden', () => onLoad(slot.state), { class: 'button primary' }),
            button('trash', '', () => {
                clearSlot(index);
                refresh();
            }, { class: 'button round', 'aria-label': `Spielstand vom ${date} löschen` }));
    });
    openSheet(state ? 'Speichern und laden' : 'Spiel laden', h('ol', { class: 'saves' }, rows));
}
