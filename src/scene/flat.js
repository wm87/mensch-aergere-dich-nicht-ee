import { project } from './camera.js';
import { BOARD_HALF } from './meshes.js';

const PIPS = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };

// Ersatz für Geräte ohne WebGL 2: dasselbe Bild von oben, mit Canvas 2D gezeichnet
export class FlatRenderer {
    constructor(canvas, { fields, seats }) {
        this.context = canvas.getContext('2d');
        this.fields = fields;
        this.seats = seats;
        this.isFlat = true;
    }

    draw({ camera, stage, size, pawns, die, glows }) {
        const { context: c } = this;
        const ratio = c.canvas.width / size.width;
        const at = (x, z) => project({ matrix: camera }, [x, 0, z], size);
        const unit = at(1, 0).x - at(0, 0).x;
        const circle = (x, z, radius, fill, line) => {
            const point = at(x, z);
            c.beginPath();
            c.arc(point.x, point.y, radius * unit, 0, 2 * Math.PI);
            c.fillStyle = fill;
            c.fill();
            if (!line) return;
            c.lineWidth = unit * 0.05;
            c.strokeStyle = line;
            c.stroke();
        };
        const box = (x, z, half, corner, fill) => {
            const point = at(x - half, z - half);
            c.beginPath();
            c.roundRect(point.x, point.y, 2 * half * unit, 2 * half * unit, corner * unit);
            c.fillStyle = fill;
            c.fill();
        };

        c.setTransform(ratio, 0, 0, ratio, 0, 0);
        c.fillStyle = css(stage);
        c.fillRect(0, 0, size.width, size.height);
        box(0.08, 0.16, BOARD_HALF, 0.55, '#0004');
        box(0, 0, BOARD_HALF, 0.55, '#efece4');
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, z], seat) => box(x * 4.48, z * 4.48, 1.1, 0.45, css(this.seats[seat])));
        box(0, 0, 0.47, 0.13, '#17171a');

        for (let i = 0; i < 121; i++) {
            const [r, g, b, exists] = this.fields.slice(i * 4, i * 4 + 4);
            if (exists) circle(i % 11 - 5, Math.floor(i / 11) - 5, 0.39, css([r, g, b]), '#17171a');
        }
        for (const { ring: [x, z, strength, radius], tint } of glows) {
            const point = at(x, z);
            c.beginPath();
            c.arc(point.x, point.y, radius * unit, 0, 2 * Math.PI);
            c.lineWidth = unit * 0.1;
            c.strokeStyle = css(tint, strength);
            c.stroke();
        }
        for (const { position: [x, y, z], seat } of pawns) {
            const grow = 1 + y * 0.2;
            circle(x, z, 0.31 * grow, css(this.seats[seat]), '#0008');
            circle(x - 0.04, z - 0.04, 0.17 * grow, '#fff5');
        }

        const [x, , z] = die.position;
        box(x, z, 0.36, 0.1, '#fbf8ef');
        for (const pip of PIPS[die.value] ?? []) circle(x + (pip % 3 - 1) * 0.19, z + (Math.floor(pip / 3) - 1) * 0.19, 0.065, '#17171a');
    }
}

function css(color, alpha = 1) {
    return `rgb(${color.map(value => Math.round(255 * value ** (1 / 2.2))).join(' ')} / ${alpha})`;
}
