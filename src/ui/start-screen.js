import { SEATS } from '../core/layout.js';
import { saveSettings, settings } from '../app/storage.js';
import { $, h, icon, toast } from './dom.js';

const KINDS = [
    { kind: 'human', label: 'Mensch' },
    { kind: 'bot', label: 'Computer' },
    { kind: 'empty', label: 'Frei' }
];

const defaultName = (seat, kind) => `${kind === 'bot' ? 'Computer' : 'Spieler'} ${SEATS[seat].label}`;

// Vier Plätze am Brett, jeder mit Mensch, Computer oder niemandem besetzt
export function createSetup({ onChange, onStart }) {
    const seats = structuredClone(settings.seats);

    const rows = SEATS.map(({ key, label }, seat) => {
        const name = h('input', {
            type: 'text', maxlength: 20, autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'done',
            'aria-label': `Name für ${label}`,
            oninput: () => update(seat, { name: name.value.trim() })
        });
        name.value = seats[seat].name;

        const choices = KINDS.map(({ kind, label: kindLabel }) => h('label', { title: kindLabel },
            h('input', { type: 'radio', name: `seat-${key}`, value: kind, checked: seats[seat].kind === kind, 'aria-label': `${label}: ${kindLabel}`, onchange: () => update(seat, { kind }) }),
            icon(kind)));

        return { name, element: h('div', { class: 'seat', 'data-seat': key }, icon('pawn'), name, h('div', { class: 'kinds' }, choices)) };
    });

    function update(seat, change) {
        Object.assign(seats[seat], change);
        refresh();
        saveSettings({ seats });
        onChange(taken());
    }

    function refresh() {
        rows.forEach(({ name, element }, seat) => {
            const { kind } = seats[seat];
            element.dataset.kind = kind;
            name.placeholder = kind === 'empty' ? 'Platz frei' : defaultName(seat, kind);
            name.disabled = kind === 'empty';
        });
    }

    // Die besetzten Plätze als Spielerliste
    function taken() {
        return seats.flatMap(({ kind, name }, seat) =>
            kind === 'empty' ? [] : [{ seat, name: name || defaultName(seat, kind), bot: kind === 'bot' }]);
    }

    $('#seats').replaceChildren(...rows.map(({ element }) => element));
    $('#setup').addEventListener('submit', event => {
        event.preventDefault();
        if (taken().length < 2) toast('Zum Ärgern braucht es mindestens zwei');
        else onStart(taken());
    });
    refresh();
    return { taken };
}
