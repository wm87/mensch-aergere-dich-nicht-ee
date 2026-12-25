import { chooseMove } from '../core/bot.js';
import { HOME } from '../core/layout.js';
import { allowedMoves } from '../core/rules.js';
import { move, passTurn, roll, rollOpening } from '../core/state.js';

const MAX_UNDO = 20;

// Tempo in Millisekunden: Computer ziehen zügiger, damit niemand lange wartet
const HUMAN = { think: 0, throw: 1050, step: 210, pass: 1500 };
const BOT = { think: 380, throw: 700, step: 140, pass: 850 };
const LEAVE_HOME = 520; // Sprung aus der Ecke
const SETTLE = 260;     // kurze Ruhe nach einem Zug

// Führt durch eine Partie: wartet auf Eingaben, lässt Computer ziehen und meldet jedes Ereignis.
// Regeln stehen in core/, Darstellung und Klang hören nur zu.
//
// Ereignisse: turn | throw | thrown | walk | arrive | over
export class Match {
    #run = 0;
    #answer = null;
    #past = [];
    #future = [];
    #startedAt = Date.now();

    constructor(state, listener) {
        this.state = state;
        this.listener = listener;
    }

    get player() {
        return this.state.players[this.state.turn];
    }

    get seconds() {
        return this.state.phase === 'over' ? this.state.seconds : this.state.seconds + Math.floor((Date.now() - this.#startedAt) / 1000);
    }

    // Worauf gerade gewartet wird: roll | move | null
    get awaiting() {
        return this.#answer?.kind ?? null;
    }

    get canUndo() {
        return this.awaiting !== null && this.#past.length > 0;
    }

    get canRedo() {
        return this.awaiting !== null && this.#future.length > 0;
    }

    // Spielstand zum Sichern, mit der bis jetzt vergangenen Zeit
    snapshot() {
        return { ...this.state, seconds: this.seconds };
    }

    start() {
        this.#startedAt = Date.now();
        this.#play(++this.#run);
    }

    stop() {
        this.#run++;
        this.#answer = null;
    }

    roll() {
        this.#respond('roll');
    }

    choose(piece) {
        if (this.awaiting === 'move' && allowedMoves(this.state).moves.some(option => option.piece === piece)) this.#respond('move', piece);
    }

    // Zurück zur letzten Entscheidung eines Menschen. Der Wurf bleibt, damit niemand neu würfeln kann.
    // Meldet, ob es etwas zurückzunehmen gab.
    undo() {
        return this.canUndo && this.#travel(this.#past, this.#future);
    }

    redo() {
        return this.canRedo && this.#travel(this.#future, this.#past);
    }

    #travel(from, to) {
        const seconds = this.seconds;
        to.push(this.state);
        this.stop();
        this.state = { ...from.pop(), seconds };
        this.start();
        return true;
    }

    async #play(run) {
        while (this.state.phase !== 'over') {
            this.#emit('turn');
            await this.#step(run);
        }
    }

    async #step(run) {
        const { state } = this;
        const pace = this.player.bot ? BOT : HUMAN;

        if (state.phase === 'pass') {
            await this.#wait(run, pace.pass);
            this.state = passTurn(state);
        } else if (state.phase === 'move') {
            await this.#movePhase(run, state, pace);
        } else {
            if (this.player.bot) await this.#wait(run, pace.think);
            else await this.#ask(run, 'roll');

            const value = 1 + Math.floor(Math.random() * 6);
            this.#emit('throw', { value, duration: pace.throw });
            await this.#wait(run, pace.throw);

            this.state = state.phase === 'opening' ? rollOpening(state, value) : roll(state, value);
            this.#emit('thrown', { value, before: state });
            if (state.phase === 'opening') await this.#wait(run, 350);
        }
    }

    async #movePhase(run, state, pace) {
        let piece;
        if (this.player.bot) {
            await this.#wait(run, pace.think);
            ({ piece } = chooseMove(state));
        } else {
            piece = await this.#ask(run, 'move');
            this.#past = [...this.#past, state].slice(-MAX_UNDO);
            this.#future = [];
        }

        const chosen = allowedMoves(state).moves.find(option => option.piece === piece);
        const fromHome = chosen.from === HOME;
        const steps = fromHome ? 1 : chosen.to - chosen.from;
        const stepDuration = fromHome ? LEAVE_HOME : pace.step;
        this.#emit('walk', { move: chosen, steps, stepDuration });
        await this.#wait(run, steps * stepDuration);

        const seconds = this.seconds;
        this.state = move(state, piece);
        this.#emit('arrive', { move: chosen, before: state });
        await this.#wait(run, chosen.captures ? SETTLE + 450 : SETTLE);

        if (this.state.phase === 'over') {
            this.state = { ...this.state, seconds };
            this.#emit('over');
        }
    }

    // Eine Antwort (Würfeln oder Figur) abwarten
    #ask(run, kind) {
        const answer = new Promise(resolve => this.#answer = { kind, resolve });
        this.#emit('waiting');
        return this.#guard(run, answer);
    }

    #respond(kind, value) {
        if (this.awaiting !== kind) return;
        const { resolve } = this.#answer;
        this.#answer = null;
        resolve(value);
    }

    #wait(run, duration) {
        return this.#guard(run, new Promise(resolve => setTimeout(resolve, duration)));
    }

    // Nach Undo, Laden oder Neustart läuft der alte Ablauf ins Leere, statt weiterzuspielen
    #guard(run, promise) {
        return new Promise(resolve => promise.then(value => {
            if (run === this.#run) resolve(value);
        }));
    }

    #emit(type, detail = {}) {
        this.listener({ type, state: this.state, ...detail });
    }
}
