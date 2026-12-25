// Spielgeräusche, direkt im Browser erzeugt (keine Audiodateien nötig)
export class Sound {
    constructor(settings) {
        this.settings = settings;
        this.context = null;
    }

    toggle() {
        this.settings.save({ sound: !this.settings.sound });
        this.updateButtons();
        this.goal();
    }

    updateButtons() {
        const { sound } = this.settings;
        document.querySelectorAll('[data-action="sound"]').forEach(btn => {
            btn.innerHTML = `<i class="fas ${sound ? 'fa-volume-up' : 'fa-volume-mute'}"></i> Ton ${sound ? 'an' : 'aus'}`;
            btn.setAttribute('aria-pressed', sound);
        });
    }

    roll() {
        [0, 0.1, 0.19, 0.27].forEach(start => this.knock(start));
    }

    step(index) {
        this.tone({ frequency: 440 * 2 ** (index / 6), duration: 0.07, type: 'triangle', volume: 0.12 });
    }

    enter() {
        this.melody([392, 587], 0.09);
    }

    capture() {
        this.tone({ frequency: 420, endFrequency: 80, duration: 0.35, type: 'sawtooth', volume: 0.12 });
        navigator.vibrate?.(this.settings.sound ? 60 : 0);
    }

    goal() {
        this.melody([659, 784, 1047], 0.09);
    }

    turn() {
        this.tone({ frequency: 660, duration: 0.15, volume: 0.1 });
    }

    win() {
        this.melody([523, 659, 784, 1047, 784, 1047], 0.15, 0.2);
    }

    melody(frequencies, spacing, volume = 0.12) {
        frequencies.forEach((frequency, i) =>
            this.tone({ frequency, start: i * spacing, duration: spacing * 1.8, type: 'triangle', volume }));
    }

    tone({ frequency, endFrequency = frequency, start = 0, duration, type = 'sine', volume }) {
        const context = this.getContext();
        if (!context) return;

        const time = context.currentTime + start;
        const oscillator = context.createOscillator();
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, time);
        oscillator.frequency.exponentialRampToValueAtTime(endFrequency, time + duration);
        oscillator.connect(this.createFade(context, time, duration, volume));
        oscillator.start(time);
        oscillator.stop(time + duration);
    }

    // Kurzes Klopfen aus gefiltertem Rauschen: der Würfel auf dem Tisch
    knock(start) {
        const context = this.getContext();
        if (!context) return;

        const duration = 0.05;
        const time = context.currentTime + start;
        const buffer = context.createBuffer(1, context.sampleRate * duration, context.sampleRate);
        const samples = buffer.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

        const source = context.createBufferSource();
        source.buffer = buffer;
        const filter = context.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1100 + Math.random() * 700;
        source.connect(filter).connect(this.createFade(context, time, duration, 0.5));
        source.start(time);
    }

    createFade(context, time, duration, volume) {
        const gain = context.createGain();
        gain.gain.setValueAtTime(volume, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
        gain.connect(context.destination);
        return gain;
    }

    // Browser erlauben Ton erst nach der ersten Berührung, daher spät erzeugen
    getContext() {
        if (!this.settings.sound || !window.AudioContext) return null;

        this.context ??= new AudioContext();
        if (this.context.state === 'suspended') this.context.resume();
        return this.context;
    }
}
