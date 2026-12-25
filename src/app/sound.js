import { saveSettings, settings } from './storage.js';

// Alle Geräusche entstehen direkt im Browser, es gibt keine Audiodateien
let context = null;

// Browser erlauben Ton erst nach der ersten Berührung, daher spät erzeugen
function audio() {
    if (!settings.sound || !window.AudioContext) return null;
    context ??= new AudioContext();
    if (context.state === 'suspended') context.resume();
    return context;
}

function fade(ctx, time, duration, volume) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + duration);
    gain.connect(ctx.destination);
    return gain;
}

function tone(frequency, { at = 0, duration = 0.15, type = 'triangle', volume = 0.12, slideTo = frequency } = {}) {
    const ctx = audio();
    if (!ctx) return;

    const time = ctx.currentTime + at;
    const oscillator = ctx.createOscillator();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, time);
    oscillator.frequency.exponentialRampToValueAtTime(slideTo, time + duration);
    oscillator.connect(fade(ctx, time, duration, volume));
    oscillator.start(time);
    oscillator.stop(time + duration);
}

// Holz auf Holz: kurzes gefiltertes Rauschen mit einem tiefen Körper darunter
function knock(at, volume, pitch = 1) {
    const ctx = audio();
    if (!ctx) return;

    const time = ctx.currentTime + at;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.05, ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1500 * pitch;
    filter.Q.value = 1.2;
    source.connect(filter).connect(fade(ctx, time, 0.05, volume));
    source.start(time);
    tone(230 * pitch, { at, duration: 0.08, type: 'sine', volume: volume * 0.5, slideTo: 150 * pitch });
}

const melody = (notes, spacing, volume) =>
    notes.forEach((note, i) => tone(note, { at: i * spacing, duration: spacing * 2, volume }));

export const sound = {
    // Die Zeitpunkte passen zu den Aufschlägen des Würfels in scene/scene.js
    dice(duration, bounces) {
        bounces.forEach((at, i) => knock(at * duration / 1000, 0.55 / (i + 1), 1.2 - i * 0.1));
    },
    walk(steps, stepDuration) {
        for (let i = 1; i <= steps; i++) knock(i * stepDuration / 1000 - 0.02, 0.3, 0.9 + i * 0.07);
    },
    capture() {
        knock(0, 0.8, 0.6);
        tone(520, { duration: 0.5, type: 'sawtooth', volume: 0.07, slideTo: 90 });
        if (settings.sound && navigator.userActivation?.hasBeenActive) navigator.vibrate?.([40, 30, 60]);
    },
    goal: () => melody([659, 784, 1047], 0.09, 0.1),
    six: () => melody([587, 880], 0.08, 0.08),
    turn: () => tone(660, { type: 'sine', volume: 0.08 }),
    win: () => melody([523, 659, 784, 1047, 784, 1047, 1319], 0.14, 0.14),
    toggle() {
        saveSettings({ sound: !settings.sound });
        sound.goal();
    }
};
