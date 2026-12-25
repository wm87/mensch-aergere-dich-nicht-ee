// Licht, Material und Brettzeichnung. Gerechnet wird in linearem Licht, am Ende folgt die Tonwertkurve.

const HEAD = `#version 300 es
precision highp float;
`;

const LIGHTING = `
uniform vec3 uEye;
uniform vec3 uStage;                       // Farbe des Raums: Spieler am Zug
uniform mat4 uLight;
uniform highp sampler2DShadow uShadow;
const vec3 SUN = normalize(vec3(-0.62, 1.0, -0.2));

// Weicher Schatten: zwölf Proben auf einer pro Pixel gedrehten Spirale
float shadowAt(vec3 position, vec3 normal) {
    vec3 s = (uLight * vec4(position + normal * 0.035, 1.0)).xyz * 0.5 + 0.5;
    s.z = min(s.z, 1.0);                   // hinter der Schattenkarte ist immer Licht
    float turn = 6.2832 * fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584))));
    float light = 0.0;
    for (int i = 0; i < 12; i++) {
        float radius = sqrt((float(i) + 0.5) / 12.0) * 0.0048;
        float angle = float(i) * 2.39996 + turn;
        light += texture(uShadow, vec3(s.xy + radius * vec2(cos(angle), sin(angle)), s.z - 0.0012));
    }
    return light / 12.0;
}

float softbox(vec2 p, vec2 size) {
    vec2 d = smoothstep(size + 0.1, size - 0.1, abs(p));
    return d.x * d.y;
}

// Was sich im Lack spiegelt: ein Fotostudio mit zwei Leuchtflächen, von unten der farbige Raum
vec3 studio(vec3 r) {
    vec3 color = mix(uStage * 0.55, vec3(0.72, 0.78, 0.86), smoothstep(-0.15, 0.75, r.y));
    if (r.y > 0.02) {
        vec2 p = r.xz / r.y;
        color += 13.0 * softbox(p - vec2(-0.95, -0.35), vec2(0.62, 0.42));
        color += 5.0 * softbox(p - vec2(1.5, 0.3), vec2(0.16, 1.2));
    }
    return color;
}

vec3 lit(vec3 base, vec3 normal, vec3 position, float gloss, float occlusion) {
    vec3 view = normalize(uEye - position);
    float sun = max(dot(normal, SUN), 0.0);
    sun *= sun > 0.0 ? shadowAt(position, normal) : 0.0;

    vec3 ambient = mix(uStage * 0.45 + 0.06, vec3(0.4, 0.43, 0.48), normal.y * 0.5 + 0.5) * occlusion;
    float fresnel = 0.04 + 0.96 * pow(1.0 - max(dot(normal, view), 0.0), 5.0);
    vec3 halfway = normalize(SUN + view);
    float sparkle = pow(max(dot(normal, halfway), 0.0), 220.0) * 1.6 * sun;

    return base * (ambient + vec3(1.0, 0.95, 0.87) * 0.78 * sun)
        + studio(reflect(-view, normal)) * fresnel * gloss * occlusion
        + sparkle * gloss;
}

// Helle Stellen sanft auslaufen lassen, Farbton und Sättigung bleiben erhalten
vec3 finish(vec3 color) {
    float peak = max(color.r, max(color.g, color.b));
    float start = 0.78;
    if (peak > start) {
        float d = 1.0 - start;
        float mapped = 1.0 - d * d / (peak + d - start);
        color *= mapped / peak;
        color = mix(vec3(mapped), color, 1.0 / (0.15 * (peak - mapped) + 1.0));
    }
    return pow(color, vec3(1.0 / 2.2));
}
`;

export const solid = {
    vertex: `${HEAD}
layout(location = 0) in vec3 position;
layout(location = 1) in vec3 normal;
uniform mat4 uCamera;
uniform mat4 uModel;
uniform float uMirror;                     // -1 zeichnet das Spiegelbild unter der Brettfläche
out vec3 vWorld;
out vec3 vNormal;
out vec3 vLocal;
out vec3 vLocalNormal;
void main() {
    vLocal = position;
    vLocalNormal = normal;
    vWorld = (uModel * vec4(position, 1.0)).xyz;
    vNormal = mat3(uModel) * normal;
    gl_Position = uCamera * vec4(vWorld * vec3(1.0, uMirror, 1.0), 1.0);
}`,
    fragment: `${HEAD}${LIGHTING}
in vec3 vWorld;
in vec3 vNormal;
in vec3 vLocal;
in vec3 vLocalNormal;
uniform vec3 uColor;
uniform int uKind;                         // 0 Figur, 1 Würfel, 2 Brettkante
uniform float uMirror;
uniform float uDieHalf;
out vec4 result;

float dotAt(vec2 p, vec2 center) {
    return length(p - center);
}

// Abstand zum nächsten Auge der Würfelseite
float pips(int value, vec2 p) {
    const float o = 0.5;
    float d = 9.0;
    if (value % 2 == 1) d = dotAt(p, vec2(0.0));
    if (value > 1) d = min(d, min(dotAt(p, vec2(-o, o)), dotAt(p, vec2(o, -o))));
    if (value > 3) d = min(d, min(dotAt(p, vec2(o, o)), dotAt(p, vec2(-o, -o))));
    if (value == 6) d = min(d, min(dotAt(p, vec2(-o, 0.0)), dotAt(p, vec2(o, 0.0))));
    return d;
}

void main() {
    vec3 normal = normalize(vNormal);
    vec3 base = uColor;
    float gloss = 1.0;
    float occlusion = 1.0;

    if (uKind == 0) {
        occlusion = mix(0.45, 1.0, smoothstep(0.0, 0.32, vLocal.y));
        occlusion *= 1.0 - 0.35 * smoothstep(0.09, 0.0, abs(vLocal.y - 0.585)); // Kehle unter dem Kopf
    } else if (uKind == 1) {
        vec3 a = abs(vLocalNormal);
        vec3 p = vLocal / uDieHalf;
        int value = a.y > a.x && a.y > a.z ? (p.y > 0.0 ? 1 : 6) : a.z > a.x ? (p.z > 0.0 ? 2 : 5) : (p.x > 0.0 ? 3 : 4);
        vec2 face = a.y > a.x && a.y > a.z ? p.xz : a.z > a.x ? p.xy : p.zy;
        float d = pips(value, face);
        float soft = fwidth(d);
        base = mix(vec3(0.012), base, smoothstep(0.2 - soft, 0.2 + soft, d));
    } else {
        // Birkensperrholz: helle und dunkle Lagen, dazwischen feine Leimfugen
        float layer = -vWorld.y / 0.07;
        float dark = step(1.0, mod(layer, 2.0));
        float grain = 0.94 + 0.06 * sin((vWorld.x + vWorld.z) * 9.0 + sin(vWorld.y * 60.0));
        base = mix(vec3(0.78, 0.56, 0.33), vec3(0.42, 0.24, 0.11), dark) * grain;
        base *= 0.75 + 0.25 * smoothstep(0.0, 0.12, abs(fract(layer) - 0.5) < 0.44 ? 1.0 : 0.0);
        gloss = 0.35;
        occlusion = mix(0.55, 1.0, smoothstep(-0.42, -0.1, vWorld.y));
    }

    float alpha = 1.0;
    if (uMirror < 0.0) {
        vec3 view = normalize(uEye - vWorld * vec3(1.0, -1.0, 1.0));
        alpha = (0.1 + 0.55 * pow(1.0 - view.y, 3.0)) * smoothstep(1.1, 0.0, vWorld.y);
    }
    result = vec4(finish(lit(base, normal, vWorld, gloss, occlusion)), alpha);
}`
};

export const board = {
    vertex: `${HEAD}
layout(location = 0) in vec3 position;
uniform mat4 uCamera;
out vec3 vWorld;
void main() {
    vWorld = position;
    gl_Position = uCamera * vec4(position, 1.0);
}`,
    fragment: `${HEAD}${LIGHTING}
in vec3 vWorld;
uniform sampler2D uFields;                 // 11 × 11: Farbe des Felds, Alpha 0 = kein Feld
uniform vec3 uSeats[4];
uniform vec2 uTrack[13];                   // Eckpunkte der Laufbahn
uniform vec4 uGlow[8];                     // Markierung: x, z, Stärke, Radius
uniform vec3 uGlowTint[8];
uniform vec4 uWave;                        // Schlagwelle: x, z, Radius, Stärke
uniform vec4 uBodies[17];                  // Figuren und Würfel für den Kontaktschatten: x, z, Höhe, Radius
out vec4 result;

const vec3 PAPER = vec3(0.86, 0.85, 0.82);
const vec3 INK = vec3(0.012, 0.012, 0.014);
const float RADIUS = 0.392;

float roundedBox(vec2 p, vec2 size, float corner) {
    vec2 d = abs(p) - size + corner;
    return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - corner;
}

float segment(vec2 p, vec2 a, vec2 b) {
    vec2 ab = b - a;
    return length(p - a - ab * clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0));
}

// Fläche mit sauberer Kante, egal wie groß das Brett auf dem Bildschirm ist
float fill(float d, float soft) {
    return smoothstep(soft, -soft, d);
}

void main() {
    vec2 p = vWorld.xz;
    float soft = length(fwidth(p)) * 0.6;
    vec3 base = PAPER;
    vec3 normal = vec3(0.0, 1.0, 0.0);

    // Farbige Ecken, die bis an den Rand laufen
    vec2 corner[4] = vec2[4](vec2(-1.0, -1.0), vec2(1.0, -1.0), vec2(1.0, 1.0), vec2(-1.0, 1.0));
    for (int i = 0; i < 4; i++) {
        base = mix(base, uSeats[i], fill(roundedBox(p - corner[i] * 5.05, vec2(1.68), 0.5), soft));
    }

    // Laufbahn
    float line = 9.0;
    for (int i = 0; i < 12; i++) line = min(line, segment(p, uTrack[i], uTrack[i + 1]));
    base = mix(base, INK, fill(line - 0.028, soft));

    // Felder: gefräste Mulden mit schwarzem Ring
    vec2 cell = floor(p + 5.5);
    vec2 local = p + 5.5 - cell - 0.5;
    bool isInside = all(greaterThan(cell, vec2(-0.5))) && all(lessThan(cell, vec2(10.5)));
    vec4 field = isInside ? texelFetch(uFields, ivec2(cell), 0) : vec4(0.0);
    if (field.a > 0.5) {
        float d = length(local);
        base = mix(base, INK, fill(d - RADIUS - 0.034, soft));
        base = mix(base, field.rgb, fill(d - RADIUS, soft));
        float wall = smoothstep(RADIUS - 0.085, RADIUS - 0.03, d) * smoothstep(RADIUS + 0.01, RADIUS - 0.03, d);
        normal = normalize(vec3(-local / max(d, 0.001) * wall * 0.75, 1.0).xzy);
    }

    // Mitte: Platz für den Würfel
    float tray = roundedBox(p, vec2(0.47), 0.13);
    base = mix(base, INK, fill(tray, soft));
    float trayWall = smoothstep(-0.09, -0.03, tray) * smoothstep(0.01, -0.03, tray);
    normal = normalize(normal + vec3(-sign(p.x) * step(abs(p.y), abs(p.x)), 0.0, -sign(p.y) * step(abs(p.x), abs(p.y))) * trayWall * 0.6);

    // Dunkler Saum, wo eine Figur aufsteht
    float occlusion = 1.0;
    for (int i = 0; i < 17; i++) {
        vec4 body = uBodies[i];
        float d = distance(p, body.xy) / body.w;
        occlusion *= 1.0 - 0.6 * exp(-d * d * 1.7) * exp(-body.z * 3.0);
    }

    vec3 color = lit(base, normal, vWorld, 0.85, occlusion);

    // Spielbare Figuren und das Ziel eines Zugs
    for (int i = 0; i < 8; i++) {
        float d = abs(distance(p, uGlow[i].xy) - uGlow[i].w);
        color = mix(color, uGlowTint[i], uGlow[i].z * fill(d - 0.05, soft));
        color = mix(color, uGlowTint[i], uGlow[i].z * 0.45 * exp(-d * 8.0));
    }
    float wave = abs(distance(p, uWave.xy) - uWave.z);
    color = mix(color, vec3(1.0), uWave.w * fill(wave - 0.09, 0.08));

    result = vec4(finish(color), 1.0);
}`
};

export const ground = {
    vertex: board.vertex,
    fragment: `${HEAD}${LIGHTING}
in vec3 vWorld;
uniform vec3 uFloorFrom;
uniform vec3 uFloorTo;
uniform vec3 uSpread;                      // Farbwechsel: Ursprung x, z und Radius
out vec4 result;
void main() {
    float edge = distance(vWorld.xz, uSpread.xy) - uSpread.z;
    float soft = fwidth(edge);
    vec3 floorColor = mix(uFloorFrom, uFloorTo, smoothstep(soft, -soft, edge));
    float distance = length(vWorld.xz);
    float shade = mix(0.42, 1.0, shadowAt(vWorld, vec3(0.0, 1.0, 0.0)));
    shade *= 1.0 - 0.3 * exp(-pow(max(length(max(abs(vWorld.xz) - 5.3, 0.0)) - 0.55, 0.0) * 1.6, 2.0));
    vec3 color = floorColor * mix(0.8, 1.06, exp(-distance * distance / 260.0)) * shade;
    float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    result = vec4(pow(color, vec3(1.0 / 2.2)) + grain / 255.0, 1.0);
}`
};

export const confetti = {
    vertex: `${HEAD}
layout(location = 0) in vec3 position;
layout(location = 2) in vec3 offset;
layout(location = 3) in vec2 spin;
layout(location = 4) in vec3 tint;
uniform mat4 uCamera;
out vec3 vWorld;
out vec3 vNormal;
out vec3 vTint;
void main() {
    vec2 c = cos(spin);
    vec2 s = sin(spin);
    mat3 turn = mat3(c.y, 0.0, -s.y, 0.0, 1.0, 0.0, s.y, 0.0, c.y) * mat3(1.0, 0.0, 0.0, 0.0, c.x, s.x, 0.0, -s.x, c.x);
    vWorld = turn * position + offset;
    vNormal = turn * vec3(0.0, 1.0, 0.0);
    vTint = tint;
    gl_Position = uCamera * vec4(vWorld, 1.0);
}`,
    fragment: `${HEAD}${LIGHTING}
in vec3 vWorld;
in vec3 vNormal;
in vec3 vTint;
out vec4 result;
void main() {
    vec3 normal = normalize(gl_FrontFacing ? vNormal : -vNormal);
    result = vec4(finish(lit(vTint, normal, vWorld, 0.5, 1.0)), 1.0);
}`
};

export const shadow = {
    vertex: `${HEAD}
layout(location = 0) in vec3 position;
uniform mat4 uCamera;
uniform mat4 uModel;
void main() {
    gl_Position = uCamera * uModel * vec4(position, 1.0);
}`,
    fragment: `${HEAD}
void main() {}`
};
