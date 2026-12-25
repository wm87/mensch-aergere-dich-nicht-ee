import { BOARD_HALF } from './meshes.js';
import { clamp, lerp, lookAt, multiply, perspective, shiftImage, toClip } from './math.js';

const FOV = 0.46;

// Was im Bild sein muss: die Brettecken und die Köpfe der hintersten Figuren
const EXTENT = [-1, 1].flatMap(x => [
    [x * BOARD_HALF, -0.42, BOARD_HALF],
    [x * BOARD_HALF, 0, -BOARD_HALF],
    [x * 5, 0.96, -5]
]);

// Die Blickwinkel. `zoom` über 1 lässt das Brett über seinen Platz hinausragen.
const VIEWS = {
    start: () => ({ yaw: -0.62, pitch: 0.56, zoom: 1.22 }),
    // Je höher der Platz im Verhältnis zur Breite, desto steiler der Blick: so bleibt das Brett maximal groß
    game: ({ width, height }) => ({ yaw: 0, pitch: Math.asin(clamp(height / width, 0.72, 0.93)), zoom: 1 }),
    win: () => ({ yaw: 0.5, pitch: 0.5, zoom: 1 }),
    flat: () => ({ yaw: 0, pitch: Math.PI / 2 - 0.001, zoom: 1 })
};

export function viewFor(name, slot) {
    return { ...VIEWS[name](slot), ...slot };
}

export function blendViews(from, to, t) {
    return Object.fromEntries(Object.keys(to).map(key => [key, lerp(from[key], to[key], t)]));
}

// Kamera so weit zurücksetzen, dass das Brett genau in seinen Platz im Layout passt.
// view: Blickwinkel und Platz in CSS-Pixeln, size: Größe der ganzen Zeichenfläche
export function fitCamera(view, size) {
    const projection = perspective(FOV, size.width / size.height, 1, 200);
    const direction = [
        Math.sin(view.yaw) * Math.cos(view.pitch),
        Math.sin(view.pitch),
        Math.cos(view.yaw) * Math.cos(view.pitch)
    ];

    const shoot = distance => {
        const eye = direction.map(value => value * distance);
        const matrix = multiply(projection, lookAt(eye, [0, 0, 0]));
        const points = EXTENT.map(point => {
            const [x, y, w] = toClip(matrix, point);
            return [x / w, y / w];
        });
        const box = [0, 1].map(axis => {
            const values = points.map(point => point[axis]);
            return [Math.min(...values), Math.max(...values)];
        });
        return { eye, matrix, box };
    };

    const targetWidth = 2 * view.width / size.width * view.zoom;
    const targetHeight = 2 * view.height / size.height * view.zoom;
    let near = 12;
    let far = 150;
    for (let i = 0; i < 18; i++) {
        const middle = (near + far) / 2;
        const [[left, right], [bottom, top]] = shoot(middle).box;
        if (right - left > targetWidth || top - bottom > targetHeight) near = middle;
        else far = middle;
    }

    const { eye, matrix, box } = shoot(far);
    const centerX = (view.left + view.width / 2) / size.width * 2 - 1;
    const centerY = 1 - (view.top + view.height / 2) / size.height * 2;
    const shift = shiftImage(centerX - (box[0][0] + box[0][1]) / 2, centerY - (box[1][0] + box[1][1]) / 2);
    return { eye, matrix: multiply(shift, matrix) };
}

// Weltpunkt in CSS-Pixel
export function project({ matrix }, point, size) {
    const [x, y, w] = toClip(matrix, point);
    return { x: (x / w + 1) / 2 * size.width, y: (1 - y / w) / 2 * size.height };
}
