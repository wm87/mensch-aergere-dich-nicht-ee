import { clamp, normalize } from './math.js';

// Alle Körper werden berechnet statt geladen. Ein Netz ist { vertices: [x, y, z, nx, ny, nz, …], indices }.

export const BOARD_HALF = 5.85;
export const BOARD_HEIGHT = 0.42;
export const DIE_HALF = 0.36;

function grid(rows, columns, vertex) {
    const mesh = { vertices: [], indices: [] };
    for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) mesh.vertices.push(...vertex(row, column));
    }
    for (let row = 0; row < rows - 1; row++) {
        for (let column = 0; column < columns - 1; column++) {
            const a = row * columns + column;
            mesh.indices.push(a, a + columns, a + 1, a + 1, a + columns, a + columns + 1);
        }
    }
    return mesh;
}

function merge(...meshes) {
    const out = { vertices: [], indices: [] };
    for (const { vertices, indices } of meshes) {
        const offset = out.vertices.length / 6;
        out.vertices.push(...vertices);
        out.indices.push(...indices.map(index => index + offset));
    }
    return out;
}

// Dreht ein Profil [Radius, Höhe] um die Hochachse, wie auf der Drechselbank
function lathe(profile, segments = 48) {
    return grid(profile.length, segments + 1, (row, column) => {
        const [r, y] = profile[row];
        const [r0, y0] = profile[Math.max(0, row - 1)];
        const [r1, y1] = profile[Math.min(profile.length - 1, row + 1)];
        const [nr, ny] = normalize([y1 - y0, r0 - r1, 0]);
        const angle = column / segments * 2 * Math.PI;
        const [c, s] = [Math.cos(angle), Math.sin(angle)];
        return [r * c, y, r * s, nr * c, ny, nr * s];
    });
}

// Spielfigur: gerundeter Fuß, geschwungener Kegel, Kugelkopf
export function pawn() {
    const body = [[0.345, 0]];
    for (let i = 0; i <= 8; i++) {
        const angle = i / 8 * Math.PI / 2;
        body.push([0.3 + 0.05 * Math.cos(angle), 0.05 + 0.05 * Math.sin(angle)]);
    }
    for (let i = 1; i <= 14; i++) {
        const t = i / 14;
        body.push([0.115 + 0.175 * (1 - t) ** 1.9, 0.1 + 0.48 * t]);
    }

    const head = [];
    for (let i = 0; i <= 18; i++) {
        const angle = -0.98 + i / 18 * (Math.PI / 2 + 0.98);
        head.push([Math.max(0.0001, 0.208 * Math.cos(angle)), 0.75 + 0.208 * Math.sin(angle)]);
    }
    return merge(lathe(body), lathe(head));
}

// Würfel mit runden Kanten: Punkte der Würfelfläche werden auf die Rundung gezogen
export function roundedCube(half = DIE_HALF, radius = 0.1) {
    const inner = half - radius;
    const stops = [];
    for (let i = 0; i <= 5; i++) stops.push(-half + radius * i / 5);
    stops.push(...stops.map(stop => -stop).reverse());

    const faces = [[0, 1, 2], [1, 2, 0], [2, 0, 1]].flatMap(axes => [1, -1].map(side =>
        grid(stops.length, stops.length, (row, column) => {
            const point = [0, 0, 0];
            point[axes[0]] = stops[column] * side;
            point[axes[1]] = stops[row];
            point[axes[2]] = half * side;
            const core = point.map(value => clamp(value, -inner, inner));
            const normal = normalize(point.map((value, i) => value - core[i]));
            return [...core.map((value, i) => value + normal[i] * radius), ...normal];
        })));
    return merge(...faces.map(({ vertices, indices }) => ({ vertices, indices: indices.toReversed() })));
}

// Umriss des Bretts mit runden Ecken: [x, z, Normale x, Normale z]
function boardOutline(inset, corner = 0.55, steps = 10) {
    const points = [];
    [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sz], quarter) => {
        for (let i = 0; i <= steps; i++) {
            const angle = (quarter + i / steps) * Math.PI / 2;
            const [c, s] = [Math.cos(angle), Math.sin(angle)];
            const center = BOARD_HALF - corner;
            points.push([sx * center + c * (corner - inset), sz * center + s * (corner - inset), c, s]);
        }
    });
    return [...points, points[0]];
}

export function boardSide(bevel = 0.05) {
    const outer = boardOutline(0);
    const top = boardOutline(bevel);
    const wall = grid(2, outer.length, (row, i) => [outer[i][0], row ? -bevel : -BOARD_HEIGHT, outer[i][1], outer[i][2], 0, outer[i][3]]);
    const edge = grid(2, outer.length, (row, i) => {
        const [x, z, nx, nz] = row ? top[i] : outer[i];
        return [x, row ? 0 : -bevel, z, nx * 0.7, 0.7, nz * 0.7];
    });
    return merge(wall, edge);
}

export function boardTop(bevel = 0.05) {
    const outline = boardOutline(bevel);
    return {
        vertices: [0, 0, 0, 0, 1, 0, ...outline.flatMap(([x, z]) => [x, 0, z, 0, 1, 0])],
        indices: outline.slice(1).flatMap((_, i) => [0, i + 2, i + 1])
    };
}

export function floor(size = 90) {
    const y = -BOARD_HEIGHT;
    return {
        vertices: [[-size, -size], [size, -size], [size, size], [-size, size]].flatMap(([x, z]) => [x, y, z, 0, 1, 0]),
        indices: [0, 2, 1, 0, 3, 2]
    };
}

export function confettiSheet() {
    return { vertices: [[-1, -0.6], [1, -0.6], [1, 0.6], [-1, 0.6]].flatMap(([x, z]) => [x * 0.11, 0, z * 0.11, 0, 1, 0]), indices: [0, 2, 1, 0, 3, 2] };
}
