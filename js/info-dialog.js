// Statistik und Regeln als Dialog in der kompakten Ansicht. Zeigt die vorhandenen
// Bereiche der Seite und gibt sie beim Schließen an ihren Platz zurück.
export class InfoDialog {
    constructor(game) {
        this.game = game;
        this.dialog = document.getElementById('info-dialog');
        this.body = document.getElementById('info-dialog-body');
        this.placeholder = document.createComment('Inhalt im Dialog');

        this.dialog.addEventListener('close', () => this.placeholder.replaceWith(...this.body.children));
        this.dialog.addEventListener('click', (e) => {
            if (e.target === this.dialog) this.dialog.close();
        });

        this.tabs = this.dialog.querySelectorAll('.info-dialog-tabs button');
        this.tabs.forEach(tab =>
            tab.addEventListener('click', () => this.showStatsTab(tab.dataset.statsTab)));
        this.showStatsTab('game');
    }

    showStats() {
        this.game.stats.updateStatistics(true);
        this.open('stats', 'statistics-content', 'Statistik');
    }

    showRules() {
        this.open('rules', 'rules-section', 'Spielregeln');
    }

    open(view, contentId, title) {
        const content = document.getElementById(contentId);
        content.replaceWith(this.placeholder);
        this.body.append(content);

        this.dialog.dataset.view = view;
        this.dialog.setAttribute('aria-label', title);
        document.getElementById('info-dialog-title').textContent = title;
        this.dialog.showModal();
    }

    showStatsTab(name) {
        this.dialog.dataset.statsTab = name;
        this.tabs.forEach(tab =>
            tab.setAttribute('aria-pressed', tab.dataset.statsTab === name));
    }
}
