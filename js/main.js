import { Game } from './game.js';

// Spiel initialisieren
document.addEventListener('DOMContentLoaded', () => {
    window.game = new Game();
});

// Offline spielbar machen (nur auf der veröffentlichten Seite, damit beim Entwickeln nichts veraltet)
if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js');
}

// "App installieren" anbieten, sobald der Browser es erlaubt
window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    const button = document.getElementById('install-btn');
    button.hidden = false;
    button.onclick = () => {
        button.hidden = true;
        e.prompt();
    };
});
