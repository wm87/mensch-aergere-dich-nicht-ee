import { SEATS } from './core/layout.js';
import { createGame, standings } from './core/state.js';
import { allowedMoves } from './core/rules.js';
import { Match } from './app/match.js';
import { recordWin } from './app/records.js';
import { sound } from './app/sound.js';
import { clearAutosave, loadAutosave, loadSlots, saveAutosave, settings } from './app/storage.js';
import { DICE_BOUNCES, Scene } from './scene/scene.js';
import { $, button, h, icon, toast } from './ui/dom.js';
import { createHud } from './ui/hud.js';
import { openRules } from './ui/rules-view.js';
import { openSaves } from './ui/saves-view.js';
import { closeSheet, confirmSheet, openSheet } from './ui/sheet.js';
import { createSetup } from './ui/start-screen.js';
import { openStats } from './ui/stats-view.js';

// Stellung für das Startbild, je Platz
const SHOWCASE = [[-1, -1, 4, 41], [-1, 0, 17, 30], [-1, -1, -1, 12], [-1, 6, 25, 43]];
const YELLOW = 2;

let match = null;
let installPrompt = null;

const styles = getComputedStyle(document.documentElement);
const scene = new Scene($('#stage'), {
    colors: SEATS.map(({ key }) => styles.getPropertyValue(`--${key}`).trim()),
    onPick: ({ die, piece }) => die ? match.roll() : match.choose(piece),
    onFrame: () => hud.followScene(scene)
});

const hud = createHud({
    onRoll: () => match.roll(),
    onChoose: piece => match.choose(piece),
    onFocus: piece => scene.focus(piece),
    onUndo: () => travel('undo'),
    onRedo: () => travel('redo')
});

const setup = createSetup({ onChange: showcase, onStart: players => play(createGame(players)) });

// ---------- Bildschirme ----------
function show(screen) {
    document.body.dataset.screen = screen;
    for (const name of ['start', 'game', 'win']) $(`#${name}`).hidden = name !== screen;
    frameScene();
}

// Das Layout bestimmt, wo das Brett steht; die Kamera richtet sich danach
function frameScene(options) {
    const { screen } = document.body.dataset;
    const { left, top, width, height } = $(`#${screen} .slot`).getBoundingClientRect();
    scene.setView(screen, { left, top, width: Math.max(width, 1), height: Math.max(height, 1) }, options);
}

function showStart() {
    match?.stop();
    match = null;
    document.body.dataset.turn = SEATS[YELLOW].key;
    scene.setStage(YELLOW);
    scene.offer([]);
    scene.inviteRoll(false);
    showcase(setup.taken());

    const saved = loadAutosave();
    $('#start-links').replaceChildren(...[
        saved && button('play', 'Weiterspielen', () => play(saved)),
        loadSlots().some(Boolean) && button('saves', 'Laden', () => openSaves(null, load)),
        button('rules', 'Regeln', () => openRules()),
        button('stats', 'Statistik', () => openStats()),
        soundButton(),
        installPrompt && button('install', 'Installieren', install)
    ].filter(Boolean));
    show('start');
}

function showcase(players) {
    scene.place(players, players.map(({ seat }) => SHOWCASE[seat]));
}

function showWin() {
    const ranking = standings(match.state);
    const { name } = ranking[0].player;
    const title = $('#win-title');
    title.style.setProperty('--length', Math.max(name.length, 7));
    title.replaceChildren(h('span', {}, name), ' ', h('span', {}, 'gewinnt'));

    $('#ranking').replaceChildren(...ranking.map(({ player, inGoal, index }) => h('li', { 'data-seat': SEATS[player.seat].key },
        icon('pawn'), h('strong', {}, player.name), h('span', {}, `${inGoal}/4 im Ziel`, h('small', {}, ` · ${match.state.tally[index].captures} geschlagen`)))));
    show('win');
    $('#rematch').focus({ preventScroll: true });
}

// ---------- Partie ----------
function play(state) {
    closeSheet();
    match?.stop();
    match = new Match(state, onMatchEvent);
    $('#choices').replaceChildren();
    syncScene();
    show('game');
    match.start();
}

function load(state) {
    play(state);
    toast('Spiel geladen');
}

function rematch() {
    play(createGame(match.state.players));
}

function travel(direction) {
    if (match[direction]()) syncScene();
}

// Figuren und Würfel ohne Bewegung auf den aktuellen Stand setzen
function syncScene() {
    const { state } = match;
    scene.place(state.players, state.pieces);
    scene.showDie(state.die);
}

function onMatchEvent({ type, state, value, duration, move, steps, stepDuration, before }) {
    const { player } = match;

    switch (type) {
        case 'turn':
            scene.setStage(player.seat);
            scene.offer([]);
            hud.update(match);
            saveAutosave(match.snapshot());
            break;

        case 'waiting':
            if (match.awaiting === 'roll') scene.inviteRoll(true);
            else scene.offer(allowedMoves(state).moves.map(({ piece, to }) => ({ player: state.turn, piece, to })));
            hud.update(match);
            break;

        case 'throw':
            scene.throwDie(player.seat, value, duration);
            sound.dice(duration, DICE_BOUNCES);
            hud.update(match, { isRolling: true });
            break;

        case 'thrown':
            if (value === 6 && before.phase === 'roll') sound.six();
            break;

        case 'walk':
            scene.offer([]);
            scene.walk(state.turn, move, stepDuration);
            sound.walk(steps, stepDuration);
            hud.update(match);
            break;

        case 'arrive':
            if (move.captures) {
                scene.sendHome(move.captures.player, move.captures.piece);
                sound.capture();
                const victim = state.players[move.captures.player].name;
                hud.update(match, { message: { title: 'Rausgeworfen!', hint: `${victim} muss zurück in die Ecke`, rule: 10 } });
            } else if (move.to >= 40) {
                sound.goal();
            }
            break;

        case 'over':
            finish(state, player);
            break;
    }
}

function finish(state, winner) {
    clearAutosave();
    const earned = recordWin(state, winner);
    hud.update(match, { message: { title: `${winner.name} gewinnt`, hint: 'Alle vier Figuren sind im Ziel', rule: 16 } });
    sound.win();
    scene.celebrate();

    const finished = match;
    setTimeout(() => {
        if (match !== finished) return;
        showWin();
        if (earned.length > 0) toast(`Neuer Erfolg: ${earned.map(({ name }) => name).join(', ')}`);
    }, 1400);
}

// ---------- Menü ----------
function openMenu() {
    openSheet('Menü', h('div', { class: 'menu' },
        button('rules', 'Spielregeln', () => openRules()),
        button('stats', 'Statistik', () => openStats(match.snapshot())),
        button('saves', 'Speichern und laden', () => openSaves(match.snapshot(), load)),
        soundButton(),
        button('restart', 'Neu beginnen', () => confirmSheet('Neu beginnen?', 'Die laufende Partie endet ohne Ergebnis.', 'Neu beginnen', rematch)),
        button('home', 'Zum Startbild', () => {
            closeSheet();
            showStart();
        }),
        installPrompt && button('install', 'Als App installieren', install)));
}

function soundButton() {
    const face = () => [icon(settings.sound ? 'sound' : 'muted'), settings.sound ? 'Ton an' : 'Ton aus'];
    const toggle = h('button', { type: 'button', class: 'button', onclick: () => {
        sound.toggle();
        toggle.replaceChildren(...face());
    } }, face());
    return toggle;
}

async function install() {
    await installPrompt.prompt();
    installPrompt = null;
}

// ---------- Verdrahtung ----------
$('#menu').addEventListener('click', openMenu);
$('#rematch').addEventListener('click', rematch);
$('#win-links').append(
    button('home', 'Neue Runde', showStart),
    button('stats', 'Statistik', () => openStats(match.snapshot())));

document.addEventListener('keydown', event => {
    if (document.body.dataset.screen !== 'game' || $('#sheet').open) return;
    if (event.code === 'Space' && !event.repeat && !event.target.closest('button, input')) {
        event.preventDefault();
        match.roll();
    }
    if (event.ctrlKey && event.key === 'z') travel('undo');
    if (event.ctrlKey && event.key === 'y') travel('redo');
});

addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installPrompt = event;
    if (!match) showStart();
});

const layoutObserver = new ResizeObserver(() => frameScene({ fly: false }));
document.querySelectorAll('.slot').forEach(slot => layoutObserver.observe(slot));

navigator.serviceWorker?.register('sw.js').catch(error => console.info('Kein Offline-Speicher:', error.message));

showStart();
