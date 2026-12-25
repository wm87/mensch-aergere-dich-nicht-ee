import { FIRST_GOAL, SEATS, TRACK, HOME } from '../core/layout.js';
import { allowedMoves } from '../core/rules.js';
import { $, h, icon } from './dom.js';
import { openRules } from './rules-view.js';

// Alles, was während der Partie um das Brett herum steht
export function createHud({ onRoll, onUndo, onRedo, onChoose, onFocus }) {
    const plates = SEATS.map(({ key }) => $(`.plate[data-seat=${key}]`));
    const rollButton = $('#roll');
    let markers = [];

    rollButton.addEventListener('click', onRoll);
    $('#undo').addEventListener('click', onUndo);
    $('#redo').addEventListener('click', onRedo);

    function update(match, { isRolling = false, message = null } = {}) {
        const { state, awaiting, player } = match;
        const isOver = state.phase === 'over';

        document.body.dataset.turn = SEATS[player.seat].key;
        document.body.classList.toggle('bot-turn', player.bot);
        showPlates(state);

        const { title, hint, rule } = message ?? describe(state, player, awaiting);
        $('#status-title').textContent = title;
        $('#status-hint').replaceChildren(hint, rule ? h('button', { type: 'button', class: 'rule-link', onclick: () => openRules(rule) }, `Regel ${rule}`) : '');

        const canRoll = awaiting === 'roll';
        setEnabled(rollButton, canRoll);
        $('#roll-label').textContent = canRoll || isRolling || isOver ? 'Würfeln' : player.bot ? 'Computer zieht' : 'Figur wählen';
        const left = state.phase === 'roll' && state.throwsMax > 1 ? state.throwsMax - state.throwsUsed : 0;
        $('#throws').replaceChildren(...Array.from({ length: left }, () => h('i')));

        setEnabled($('#undo'), match.canUndo);
        setEnabled($('#redo'), match.canRedo);
        showMarkers(awaiting === 'move' ? allowedMoves(state).moves : [], state);
    }

    function showPlates(state) {
        plates.forEach((plate, seat) => {
            const index = state.players.findIndex(player => player.seat === seat);
            plate.hidden = index < 0;
            if (index < 0) return;

            const { name, bot, opening } = state.players[index];
            const inGoal = state.pieces[index].filter(progress => progress >= FIRST_GOAL).length;
            plate.classList.toggle('active', index === state.turn);
            plate.replaceChildren(
                icon('pawn'),
                h('strong', {}, name),
                state.phase === 'opening'
                    ? h('span', { class: 'opening' }, opening || (bot ? 'Computer' : 'Mensch'))
                    : h('span', { class: 'goals', role: 'img', 'aria-label': `${inGoal} von 4 im Ziel` },
                        Array.from({ length: 4 }, (_, i) => h('i', { class: i < inGoal ? 'filled' : '' }))));
        });
    }

    // Spielbare Figuren sind auch echte Knöpfe, erreichbar mit Tastatur und Screenreader.
    // Klicks landen auf der 3D-Bühne, die immer die nächstgelegene Figur nimmt.
    function showMarkers(moves, state) {
        const usedKeyboard = document.activeElement?.matches('#roll:focus-visible, #choices button');
        const leavesChoices = document.activeElement?.matches('#choices button') && moves.length === 0;
        markers = moves.map(move => ({
            move,
            player: state.turn,
            element: h('button', {
                type: 'button', 'aria-label': describeMove(move, state),
                onclick: () => onChoose(move.piece), onfocus: () => onFocus(move.piece), onblur: () => onFocus(null)
            })
        }));
        $('#choices').replaceChildren(...markers.map(({ element }) => element));
        if (leavesChoices) rollButton.focus();
        else if (usedKeyboard) markers[0]?.element.focus();
    }

    function followScene(scene) {
        for (const { move, player, element } of markers) {
            const { x, y } = scene.screenPosition(player, move.piece);
            element.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
        }
    }

    return { update, followScene };
}

// Anders als bei `disabled` behält der Knopf den Fokus, damit die Tastatur nicht von vorn beginnt
function setEnabled(button, isEnabled) {
    button.setAttribute('aria-disabled', !isEnabled);
}

function describe(state, { name, bot }, awaiting) {
    if (state.phase === 'opening') {
        return { title: 'Wer fängt an?', hint: bot ? `${name} würfelt` : `${name}, wirf den Würfel`, rule: 1 };
    }

    const title = `${name} ist dran`;
    if (state.phase === 'pass') return { title, hint: 'Kein Zug möglich', rule: state.throwsMax === 3 ? 3 : 8 };
    if (bot) return { title, hint: state.phase === 'roll' ? 'Der Computer würfelt' : 'Der Computer zieht' };

    if (awaiting === 'move') {
        const { rule } = allowedMoves(state);
        const hints = { 4: 'Setz eine Figur aufs Startfeld', 5: 'Mach dein Startfeld frei', 10: 'Schlagen ist Pflicht' };
        return { title, hint: hints[rule] ?? 'Wähl eine Figur', rule };
    }
    if (state.throwsMax === 3) {
        const left = 3 - state.throwsUsed;
        return { title, hint: left === 1 ? 'Letzter Wurf für eine 6' : `Noch ${left} Würfe für eine 6`, rule: 2 };
    }
    return { title, hint: 'Wirf den Würfel' };
}

function describeMove({ from, to, captures }, state) {
    const place = progress => progress === HOME ? 'aus der Ecke' : progress >= FIRST_GOAL ? `Zielfeld ${progress - FIRST_GOAL + 1}` : progress === 0 ? 'Startfeld' : `Feld ${progress + 1} von ${TRACK.length}`;
    const victim = captures ? `, schlägt ${state.players[captures.player].name}` : '';
    return from === HOME ? `Figur aus der Ecke auf das Startfeld${victim}` : `Figur von ${place(from)} auf ${place(to)}${victim}`;
}
