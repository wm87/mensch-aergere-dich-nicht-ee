import { FIRST_GOAL, GOALS, HOME, HOMES, TRACK, cellOf } from '../core/layout.js';
import { blendViews, fitCamera, project, viewFor } from './camera.js';
import { FlatRenderer } from './flat.js';
import { clamp, combine, easeInOut, easeOut, lerp, modelMatrix, rotation } from './math.js';
import { DIE_HALF } from './meshes.js';
import { Renderer } from './renderer.js';

// Zeitpunkte, zu denen der Würfel aufschlägt (Anteil der Wurfdauer). Auch der Klang richtet sich danach.
export const DICE_BOUNCES = [0.45, 0.75, 0.9];

const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
const FLIGHT = 1500; // Kamerafahrt
const FADE = 700;    // Farbwechsel des Raums
const MAX_PIXELS = 3.6e6;
const PAPER = [0.92, 0.915, 0.89];
const NO_WAVE = [0, 0, 0, 0];

// Welche Drehung bringt welche Augenzahl nach oben? Gegenüberliegende Seiten ergeben sieben.
const [X, Y, Z] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const FACE_UP = {
    1: rotation(X, 0), 2: rotation(X, -Math.PI / 2), 3: rotation(Z, Math.PI / 2),
    4: rotation(Z, -Math.PI / 2), 5: rotation(X, Math.PI / 2), 6: rotation(X, Math.PI)
};

const toWorld = ([column, row]) => [column - 5, 0, row - 5];

// Regie der 3D-Bühne: weiß zu jedem Zeitpunkt, wo Figuren, Würfel und Kamera sind.
// Die Partie wartet nie auf die Bühne; Bewegungen laufen nach der Uhr und dürfen übersprungen werden.
export class Scene {
    #pawns = [];
    #die = { value: 6, rotation: FACE_UP[6], roll: null, invitedAt: null };
    #offers = [];
    #focus = null;
    #wave = null;
    #party = null;
    #view = null;
    #flight = null;
    #tilt = { x: 0, y: 0, targetX: 0, targetY: 0 };
    #frameRequest = 0;
    #quality = 1;
    #slowFrames = 0;
    #lastFrame = 0;

    constructor(canvas, { colors, onPick, onFrame }) {
        this.canvas = canvas;
        this.colors = colors.map(toLinear);
        this.onPick = onPick;
        this.onFrame = onFrame;
        this.clock = () => performance.now();
        this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
        this.stage = { from: this.colors[2], to: this.colors[2], seat: 2, start: -FADE };

        const look = { fields: fieldColors(this.colors), seats: this.colors };
        try {
            this.renderer = new Renderer(canvas, look);
        } catch (error) {
            console.info('Zeichne ohne 3D:', error.message);
            this.renderer = new FlatRenderer(canvas, look);
        }
        this.#listen(look);
    }

    // ---------- Was die Oberfläche der Bühne sagt ----------

    // name: start | game | win. slot: Platz des Bretts in CSS-Pixeln
    setView(name, slot, { fly = true } = {}) {
        const target = viewFor(this.renderer.isFlat ? 'flat' : name, slot);
        const from = this.#currentView();
        this.viewName = name;
        this.#flight = fly && from && !this.calm ? { from, start: this.clock() } : null;
        this.#view = target;
        this.requestFrame();
    }

    // Die Farbe des Spielers läuft von seiner Ecke aus über den ganzen Boden
    setStage(seat) {
        if (this.stage.seat === seat) return;
        this.stage = { from: this.stage.to, to: this.colors[seat], seat, start: this.clock() };
        this.requestFrame();
    }

    // Alle Figuren ohne Bewegung aufstellen
    place(players, pieces) {
        this.#pawns = players.map(({ seat }, player) => pieces[player].map((progress, piece) =>
            ({ seat, piece, position: toWorld(cellOf(seat, piece, progress)), motion: null })));
        this.#party = null;
        this.#wave = null;
        this.requestFrame();
    }

    walk(player, { piece, from, to }, stepDuration) {
        const pawn = this.#pawns[player][piece];
        const stops = from === HOME ? [HOME, 0] : Array.from({ length: to - from + 1 }, (_, i) => from + i);
        this.#move(pawn, stops.map(progress => toWorld(cellOf(pawn.seat, piece, progress))), stepDuration, from === HOME ? 1.5 : 0.42);
    }

    // Geschlagene Figur fliegt in hohem Bogen nach Hause, eine Welle läuft über das Brett
    sendHome(player, piece) {
        const pawn = this.#pawns[player][piece];
        const [x, , z] = pawn.position;
        this.#wave = { x, z, start: this.clock() };
        this.#move(pawn, [pawn.position, toWorld(HOMES[pawn.seat][piece])], 680, 3.2, true);
    }

    throwDie(seat, value, duration) {
        const quarter = Math.floor(Math.random() * 4) * Math.PI / 2;
        const target = combine(rotation(Y, quarter + (Math.random() - 0.5) * 0.24), FACE_UP[value]);
        const [cx, cz] = CORNERS[seat];
        this.#die = {
            value, rotation: target, invitedAt: null,
            roll: { start: this.clock(), duration, corner: [cx * 7, cz * 7], axis: [cz * 0.94, 0.34, -cx * 0.94].map(v => v / 1.37), turns: 13 + Math.random() * 3 }
        };
        this.requestFrame();
    }

    showDie(value) {
        this.#die = { value: value || 6, rotation: FACE_UP[value || 6], roll: null, invitedAt: null };
        this.requestFrame();
    }

    // Der Würfel hebt ab und wartet darauf, geworfen zu werden
    inviteRoll(isInvited) {
        this.#die.invitedAt = isInvited ? this.clock() : null;
        this.requestFrame();
    }

    // Wählbare Figuren hervorheben: [{ player, piece, to }]
    offer(offers) {
        this.#offers = offers;
        this.#focus = offers.length === 1 ? offers[0] : null;
        this.canvas.style.cursor = '';
        this.requestFrame();
    }

    focus(piece) {
        const only = this.#offers.length === 1 ? this.#offers[0] : null;
        const next = this.#offers.find(offer => offer.piece === piece) ?? only;
        if (next === this.#focus) return;
        this.#focus = next;
        this.requestFrame();
    }

    celebrate() {
        this.#party = { start: this.clock(), pieces: createConfetti(this.colors) };
        this.requestFrame();
    }

    // Wo eine Figur gerade auf dem Bildschirm steht
    screenPosition(player, piece) {
        const [x, y, z] = this.#pawns[player][piece].position;
        return project(this.camera, [x, y + 0.5, z], this.size);
    }

    requestFrame() {
        this.#frameRequest ||= requestAnimationFrame(() => {
            this.#frameRequest = 0;
            this.render();
        });
    }

    // ---------- Ein Bild ----------

    render(now = this.clock()) {
        if (!this.#view) return;
        this.size = { width: this.canvas.clientWidth, height: this.canvas.clientHeight };
        if (this.size.width === 0) return;
        this.#fitResolution();

        this.camera = fitCamera(this.#swayedView(now), this.size);
        const pawns = this.#pawns.flatMap((own, player) => own.map(pawn => this.#posePawn(pawn, player, now)));
        const die = this.#poseDie(now);

        this.renderer.draw({
            camera: this.camera.matrix,
            eye: this.camera.eye,
            size: this.size,
            ...this.#stageColors(now),
            pawns,
            die,
            glows: this.#glows(now),
            wave: this.#wavePose(now),
            confetti: this.#party && !this.renderer.isFlat ? confettiAt(this.#party, now) : null
        });
        this.onFrame?.();
        if (this.#isBusy(now)) this.requestFrame();
        this.#watchSpeed(now);
    }

    #isBusy(now) {
        const isMoving = this.#pawns.flat().some(pawn => pawn.motion) || this.#die.roll || this.#wave || this.#flight || now - this.stage.start < FADE;
        const isSwaying = Math.abs(this.#tilt.targetX - this.#tilt.x) + Math.abs(this.#tilt.targetY - this.#tilt.y) > 0.002;
        const isAlive = !this.calm && (this.#offers.length > 0 || this.#die.invitedAt !== null || this.#party || this.viewName !== 'game');
        return Boolean(isMoving || isSwaying || isAlive);
    }

    #move(pawn, stops, stepDuration, height, isTumbling = false) {
        pawn.motion = { stops, stepDuration, height, isTumbling, start: this.clock() };
        this.requestFrame();
    }

    #posePawn(pawn, player, now) {
        const pose = { seat: pawn.seat, rotation: undefined, scale: [1, 1, 1] };
        const { motion } = pawn;

        if (motion) {
            const last = motion.stops.length - 1;
            const time = Math.max(0, now - motion.start) / motion.stepDuration;
            if (time >= last) {
                pawn.position = motion.stops[last];
                pawn.motion = null;
            } else {
                const step = Math.floor(time);
                const t = time - step;
                const [a, b] = [motion.stops[step], motion.stops[step + 1]];
                const glide = clamp((t - 0.08) / 0.84, 0, 1);
                const lift = 4 * glide * (1 - glide);
                pawn.position = [lerp(a[0], b[0], glide), motion.height * lift, lerp(a[2], b[2], glide)];

                // In Laufrichtung neigen, beim Aufsetzen kurz stauchen
                const length = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
                const axis = [(b[2] - a[2]) / length, 0, (a[0] - b[0]) / length];
                pose.rotation = rotation(axis, motion.isTumbling ? glide * 4 * Math.PI : 0.22 * Math.sin(glide * 2 * Math.PI));
                const squash = 0.12 * Math.max(0, 1 - Math.min(t, 1 - t) / 0.12);
                pose.scale = [1 + squash / 2, 1 - squash, 1 + squash / 2];
            }
        }

        pose.position = pawn.position;
        const offer = this.#offers.find(offer => offer.player === player && offer.piece === pawn.piece);
        if (offer && !this.calm) {
            const beat = Math.abs(Math.sin(now / 260 + pawn.piece * 0.5));
            pose.position = [pawn.position[0], (offer === this.#focus ? 0.3 : 0.14) * beat, pawn.position[2]];
        }
        return pose;
    }

    #poseDie(now) {
        const die = this.#die;
        const { roll } = die;
        let [x, z, height, spin] = [0, 0, 0, die.rotation];

        if (roll) {
            const t = Math.max(0, now - roll.start) / roll.duration;
            if (t >= 1) {
                die.roll = null;
            } else {
                // Einwurf aus der Ecke des Spielers, ein großer Sprung in die Mitte, zwei kleine auf der Stelle
                const [first, second, third] = DICE_BOUNCES;
                const arc = (from, to, peak) => 4 * peak * (t - from) * (to - t) / (to - from) ** 2;
                const away = t < first ? lerp(1, 0.38, t / first) : t < second ? lerp(0.38, 0, (t - first) / (second - first)) : 0;
                height = t < first ? 3.4 * (1 - (t / first) ** 2) : t < second ? arc(first, second, 2) : t < third ? arc(second, third, 0.34) : arc(third, 1, 0.07);
                [x, z] = roll.corner.map(value => value * away);
                spin = combine(rotation(roll.axis, roll.turns * (1 - easeOut(Math.min(1, t / 0.93)))), die.rotation);
            }
        } else if (die.invitedAt !== null) {
            const rise = this.calm ? 1 : easeOut(clamp((now - die.invitedAt) / 350, 0, 1));
            const float = this.calm ? 0 : now / 1000;
            height = rise * (0.42 + 0.07 * Math.sin(float * 3));
            spin = combine(combine(rotation(Y, rise * float * 0.9), rotation(X, rise * 0.16 * Math.sin(float * 2.1))), die.rotation);
        }

        // So weit anheben, dass immer genau die tiefste Ecke aufsetzt
        const m = modelMatrix([0, 0, 0], spin);
        const reach = (DIE_HALF - 0.1) * (Math.abs(m[1]) + Math.abs(m[5]) + Math.abs(m[9])) + 0.1;
        return { value: die.value, position: [x, height + reach, z], rotation: spin };
    }

    #glows(now) {
        const pulse = this.calm ? 0.5 : (now / 900) % 1;
        const glows = this.#offers.map(({ player, piece }) => {
            const pawn = this.#pawns[player][piece];
            const [x, , z] = pawn.position;
            const isHome = Math.abs(x) > 3.5 && Math.abs(z) > 3.5;
            return { ring: [x, z, 1 - pulse * 0.85, 0.44 + pulse * 0.24], tint: isHome ? [1, 1, 1] : this.colors[pawn.seat] };
        });

        if (this.#focus) {
            const { player, piece, to } = this.#focus;
            const { seat } = this.#pawns[player][piece];
            const [x, , z] = toWorld(cellOf(seat, piece, to));
            glows.push({ ring: [x, z, 1, 0.2], tint: to >= FIRST_GOAL || to === 0 ? [1, 1, 1] : this.colors[seat] });
        }
        if (this.#die.invitedAt !== null) glows.push({ ring: [0, 0, 1 - pulse, 0.5 + pulse * 0.35], tint: [0.01, 0.01, 0.012] });
        return glows;
    }

    #wavePose(now) {
        if (!this.#wave) return NO_WAVE;
        const t = (now - this.#wave.start) / 750;
        if (t >= 1) {
            this.#wave = null;
            return NO_WAVE;
        }
        return [this.#wave.x, this.#wave.z, 0.3 + 5 * easeOut(t), (1 - t) ** 2];
    }

    #stageColors(now) {
        const { from, to, seat, start } = this.stage;
        const t = this.calm ? 1 : clamp((now - start) / FADE, 0, 1);
        const [x, z] = CORNERS[seat];
        return {
            stage: from.map((value, i) => lerp(value, to[i], t)),
            floor: { from, to, spread: [x * 5, z * 5, t === 1 ? 1000 : 45 * t ** 1.7] }
        };
    }

    #currentView(now = this.clock()) {
        if (!this.#flight) return this.#view;
        const t = (now - this.#flight.start) / FLIGHT;
        if (t >= 1) {
            this.#flight = null;
            return this.#view;
        }
        return blendViews(this.#flight.from, this.#view, easeInOut(clamp(t, 0, 1)));
    }

    // Kleine Bewegungen der Kamera: dem Zeiger folgen, auf Start- und Siegbild langsam kreisen
    #swayedView(now) {
        const view = { ...this.#currentView(now) };
        const tilt = this.#tilt;
        tilt.x += (tilt.targetX - tilt.x) * 0.1;
        tilt.y += (tilt.targetY - tilt.y) * 0.1;
        if (this.renderer.isFlat || this.calm) return view;

        view.yaw += tilt.x * 0.05;
        view.pitch = Math.min(view.pitch + tilt.y * 0.03, 1.5);
        if (this.viewName === 'start') view.yaw += Math.sin(now / 5200) * 0.16;
        if (this.viewName === 'win' && this.#party) view.yaw += (now - this.#party.start) / 9000;
        return view;
    }

    // ---------- Auflösung und Eingabe ----------

    #fitResolution() {
        const { width, height } = this.size;
        const ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(MAX_PIXELS / (width * height))) * this.#quality;
        const [w, h] = [Math.round(width * ratio), Math.round(height * ratio)];
        if (this.canvas.width !== w || this.canvas.height !== h) Object.assign(this.canvas, { width: w, height: h });
    }

    // Ruckelt es auf einem schwachen Gerät, wird die Auflösung schrittweise gesenkt
    #watchSpeed(now) {
        const duration = now - this.#lastFrame;
        this.#lastFrame = now;
        if (duration > 400) return;
        this.#slowFrames = duration > 45 ? this.#slowFrames + 1 : Math.max(0, this.#slowFrames - 0.5);
        if (this.#slowFrames > 20 && this.#quality > 0.5) {
            this.#quality -= 0.15;
            this.#slowFrames = 0;
        }
    }

    #listen(look) {
        const { canvas } = this;
        new ResizeObserver(() => this.requestFrame()).observe(canvas);
        document.addEventListener('visibilitychange', () => this.requestFrame());

        canvas.addEventListener('webglcontextlost', event => event.preventDefault());
        canvas.addEventListener('webglcontextrestored', () => {
            this.renderer = new Renderer(canvas, look);
            this.requestFrame();
        });

        canvas.addEventListener('click', event => {
            const hit = this.#hit(event);
            if (hit) this.onPick(hit);
        });
        addEventListener('pointermove', event => {
            if (event.pointerType !== 'mouse') return;
            this.#tilt.targetX = event.clientX / innerWidth * 2 - 1;
            this.#tilt.targetY = event.clientY / innerHeight * 2 - 1;
            const hit = event.target === canvas ? this.#hit(event) : null;
            canvas.style.cursor = hit ? 'pointer' : '';
            this.focus(hit?.piece);
            this.requestFrame();
        });
    }

    // Was liegt unter dem Finger? { piece } | { die: true } | null
    #hit({ clientX, clientY }) {
        if (!this.camera) return null;
        const { left, top } = this.canvas.getBoundingClientRect();
        const reach = Math.max(26, this.#cellSize() * 0.95);
        const distance = ({ x, y }) => Math.hypot(clientX - left - x, clientY - top - y);

        const candidates = this.#offers.map(({ player, piece }) => ({ piece, distance: distance(this.screenPosition(player, piece)) }));
        if (this.#die.invitedAt !== null) candidates.push({ die: true, distance: distance(project(this.camera, [0, 0.6, 0], this.size)) });
        const nearest = candidates.sort((a, b) => a.distance - b.distance)[0];
        return nearest && nearest.distance < reach ? nearest : null;
    }

    #cellSize() {
        return Math.abs(project(this.camera, [1, 0, 0], this.size).x - project(this.camera, [0, 0, 0], this.size).x);
    }
}

function toLinear(hex) {
    return [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
}

function fieldColors(colors) {
    const fields = new Float32Array(11 * 11 * 4);
    const paint = ([column, row], color) => fields.set([...color, 1], (row * 11 + column) * 4);
    TRACK.forEach((cell, i) => paint(cell, i % 10 === 0 ? colors[i / 10] : PAPER));
    GOALS.forEach((cells, seat) => cells.forEach(cell => paint(cell, colors[seat])));
    HOMES.flat().forEach(cell => paint(cell, PAPER));
    return fields;
}

function createConfetti(colors) {
    const random = (min, max) => lerp(min, max, Math.random());
    return Array.from({ length: 320 }, () => ({
        x: random(-9, 9), z: random(-9, 9), phase: random(0, 11), speed: random(1.5, 2.7),
        sway: random(0.2, 0.7), spin: random(2, 6), turn: random(1, 4), color: colors[Math.floor(Math.random() * colors.length)]
    }));
}

// Dauerregen: Jeder Schnipsel fällt, dreht sich, pendelt und beginnt oben von Neuem
function confettiAt({ start, pieces }, now) {
    const t = (now - start) / 1000;
    const data = new Float32Array(pieces.length * 8);
    pieces.forEach(({ x, z, phase, speed, sway, spin, turn, color }, i) => {
        const fallen = t * speed - phase + 2;
        const y = fallen < 0 ? 50 : 10 - fallen % 11;
        data.set([x + Math.sin(t * 1.3 + phase) * sway, y, z + Math.cos(t + phase) * sway, t * spin + phase, t * turn, ...color], i * 8);
    });
    return data;
}
