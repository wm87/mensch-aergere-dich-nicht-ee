import { escapeHtml } from './utils.js';

// Siegerehrung mit Platzierungen und Revanche
export class WinDialog {
    constructor(game) {
        this.game = game;
        this.dialog = document.getElementById('win-dialog');
    }

    show(winner) {
        const { stats } = this.game;
        const { totalRolls, totalCaptures, sixesRolled } = stats.statistics;

        document.getElementById('win-title').textContent = `${winner.name} gewinnt!`;
        document.getElementById('win-ranking').innerHTML = stats.calculateLeader().map(({ player, piecesInGoal }) => `
            <li>
                <span class="player-color" style="background:${player.color}"></span>
                <span class="win-ranking-name">${escapeHtml(player.name)}</span>
                <span>${piecesInGoal}/4 im Ziel</span>
            </li>
        `).join('');
        document.getElementById('win-summary').textContent =
            `Spielzeit ${stats.getFormattedGameTime()} · ${totalRolls} Würfe · ${sixesRolled} Sechser · ${totalCaptures} geschlagen`;

        this.dialog.showModal();
    }

    close() {
        this.dialog.close();
    }
}
