import { DIE_HALF, boardSide, boardTop, confettiSheet, floor, pawn, roundedCube } from './meshes.js';
import { lookAt, modelMatrix, multiply, normalize, orthographic } from './math.js';
import * as shaders from './shaders.js';

const SHADOW_SIZE = 2048;
const IDENTITY = modelMatrix([0, 0, 0]);
const IVORY = [0.84, 0.81, 0.74];
const PAWN = 0;
const DIE = 1;
const EDGE = 2;

const SUN = normalize([-0.62, 1, -0.2]);
const LIGHT = multiply(orthographic(10, 1, 50), lookAt(SUN.map(value => value * 25), [0, 0, 0]));

// Eckpunkte der Laufbahn in Weltkoordinaten
const TRACK_LINE = [-5, -1, -1, -1, -1, -5, 1, -5, 1, -1, 5, -1, 5, 1, 1, 1, 1, 5, -1, 5, -1, 1, -5, 1, -5, -1];

// Zeichnet ein Bild, das scene.js beschreibt. Kennt weder Regeln noch Zeit.
export class Renderer {
    constructor(canvas, { fields, seats }) {
        const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, stencil: true });
        if (!gl) throw new Error('WebGL 2 ist nicht verfügbar');

        this.gl = gl;
        this.programs = Object.fromEntries(['ground', 'board', 'solid', 'confetti', 'shadow'].map(name => [name, this.#program(shaders[name])]));
        this.meshes = {
            pawn: this.#mesh(pawn()),
            die: this.#mesh(roundedCube()),
            side: this.#mesh(boardSide()),
            top: this.#mesh(boardTop()),
            floor: this.#mesh(floor()),
            sheet: this.#mesh(confettiSheet())
        };
        this.confettiBuffer = this.#instanceBuffer(this.meshes.sheet);
        this.shadowMap = this.#shadowMap();
        this.fields = this.#fieldTexture(fields);
        this.seats = seats;

        gl.enable(gl.DEPTH_TEST);
        gl.enable(gl.CULL_FACE);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    }

    draw(frame) {
        const { gl, meshes } = this;
        const solids = [
            ...frame.pawns.map(({ position, rotation, scale, seat }) => ({ mesh: meshes.pawn, kind: PAWN, color: this.seats[seat], model: modelMatrix(position, rotation, scale) })),
            { mesh: meshes.die, kind: DIE, color: IVORY, model: modelMatrix(frame.die.position, frame.die.rotation) }
        ];
        const side = { mesh: meshes.side, kind: EDGE, color: IVORY, model: IDENTITY };

        this.#drawShadows([...solids, side]);

        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);

        const light = { uCamera: frame.camera, uEye: frame.eye, uStage: frame.stage, uLight: LIGHT, uShadow: this.shadowMap.texture };
        this.#use('ground', { ...light, uFloorFrom: frame.floor.from, uFloorTo: frame.floor.to, uSpread: frame.floor.spread });
        this.#drawMesh(meshes.floor);
        this.#drawSolids([side], light);

        // Die Brettfläche merkt sich im Stencil, wo sich Figuren spiegeln dürfen
        gl.enable(gl.STENCIL_TEST);
        gl.stencilFunc(gl.ALWAYS, 1, 1);
        gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
        this.#use('board', { ...light, ...this.#boardUniforms(frame) });
        this.#drawMesh(meshes.top);

        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.stencilFunc(gl.EQUAL, 1, 1);
        gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
        gl.enable(gl.BLEND);
        gl.frontFace(gl.CW);
        this.#drawSolids(solids, light, -1);
        gl.frontFace(gl.CCW);
        gl.disable(gl.BLEND);
        gl.disable(gl.STENCIL_TEST);

        gl.clear(gl.DEPTH_BUFFER_BIT);
        this.#drawSolids(solids, light);
        if (frame.confetti) this.#drawConfetti(frame.confetti, light);
    }

    #boardUniforms({ pawns, die, glows, wave }) {
        const bodies = [...pawns.map(({ position: [x, y, z] }) => [x, z, Math.max(0, y), 0.4]), [die.position[0], die.position[2], Math.max(0, die.position[1] - DIE_HALF), 0.46]];
        const pad = (list, length, size) => Float32Array.from({ length: length * size }, (_, i) => list[Math.floor(i / size)]?.[i % size] ?? (size === 4 && i % 4 < 2 ? 99 : 1));
        return {
            uFields: this.fields,
            uSeats: Float32Array.from(this.seats.flat()),
            uTrack: Float32Array.from(TRACK_LINE),
            uBodies: pad(bodies, 17, 4),
            uGlow: Float32Array.from({ length: 32 }, (_, i) => glows[i >> 2]?.ring[i % 4] ?? 0),
            uGlowTint: pad(glows.map(({ tint }) => tint), 8, 3),
            uWave: wave
        };
    }

    #drawShadows(solids) {
        const { gl } = this;
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowMap.framebuffer);
        gl.viewport(0, 0, SHADOW_SIZE, SHADOW_SIZE);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.POLYGON_OFFSET_FILL);
        gl.polygonOffset(1.5, 2);
        for (const { mesh, model } of [...solids, { mesh: this.meshes.top, model: IDENTITY }]) {
            this.#use('shadow', { uCamera: LIGHT, uModel: model });
            this.#drawMesh(mesh);
        }
        gl.disable(gl.POLYGON_OFFSET_FILL);
    }

    #drawSolids(solids, light, mirror = 1) {
        for (const { mesh, kind, color, model } of solids) {
            this.#use('solid', { ...light, uModel: model, uColor: color, uKind: kind, uMirror: mirror, uDieHalf: DIE_HALF });
            this.#drawMesh(mesh);
        }
    }

    // Je Schnipsel acht Zahlen: Ort, zwei Drehwinkel, Farbe
    #drawConfetti(data, light) {
        const { gl } = this;
        gl.bindBuffer(gl.ARRAY_BUFFER, this.confettiBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
        gl.disable(gl.CULL_FACE);
        this.#use('confetti', light);
        gl.bindVertexArray(this.meshes.sheet.array);
        gl.drawElementsInstanced(gl.TRIANGLES, this.meshes.sheet.count, gl.UNSIGNED_SHORT, 0, data.length / 8);
        gl.enable(gl.CULL_FACE);
    }

    #drawMesh({ array, count }) {
        this.gl.bindVertexArray(array);
        this.gl.drawElements(this.gl.TRIANGLES, count, this.gl.UNSIGNED_SHORT, 0);
    }

    #program({ vertex, fragment }) {
        const { gl } = this;
        const program = gl.createProgram();
        for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
            const shader = gl.createShader(type);
            gl.shaderSource(shader, source);
            gl.compileShader(shader);
            gl.attachShader(program, shader);
        }
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
            const logs = gl.getAttachedShaders(program).map(shader => gl.getShaderInfoLog(shader));
            throw new Error(`Shader fehlerhaft: ${gl.getProgramInfoLog(program)} ${logs.join(' ')}`);
        }

        const uniforms = {};
        for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
            const { name, type } = gl.getActiveUniform(program, i);
            uniforms[name.replace('[0]', '')] = { type, location: gl.getUniformLocation(program, name) };
        }
        return { program, uniforms };
    }

    // Programm wählen und alle Werte setzen, die es kennt
    #use(name, values) {
        const { gl } = this;
        const { program, uniforms } = this.programs[name];
        gl.useProgram(program);

        let unit = 0;
        for (const [key, { type, location }] of Object.entries(uniforms)) {
            const value = values[key];
            switch (type) {
                case gl.FLOAT: gl.uniform1f(location, value); break;
                case gl.INT: gl.uniform1i(location, value); break;
                case gl.FLOAT_VEC2: gl.uniform2fv(location, value); break;
                case gl.FLOAT_VEC3: gl.uniform3fv(location, value); break;
                case gl.FLOAT_VEC4: gl.uniform4fv(location, value); break;
                case gl.FLOAT_MAT4: gl.uniformMatrix4fv(location, false, value); break;
                default: // Texturen
                    gl.activeTexture(gl.TEXTURE0 + unit);
                    gl.bindTexture(gl.TEXTURE_2D, value);
                    gl.uniform1i(location, unit++);
            }
        }
    }

    #mesh({ vertices, indices }) {
        const { gl } = this;
        const array = gl.createVertexArray();
        gl.bindVertexArray(array);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
        for (const location of [0, 1]) {
            gl.enableVertexAttribArray(location);
            gl.vertexAttribPointer(location, 3, gl.FLOAT, false, 24, location * 12);
        }
        return { array, count: indices.length };
    }

    #instanceBuffer({ array }) {
        const { gl } = this;
        const buffer = gl.createBuffer();
        gl.bindVertexArray(array);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        for (const [location, size, offset] of [[2, 3, 0], [3, 2, 12], [4, 3, 20]]) {
            gl.enableVertexAttribArray(location);
            gl.vertexAttribPointer(location, size, gl.FLOAT, false, 32, offset);
            gl.vertexAttribDivisor(location, 1);
        }
        return buffer;
    }

    #shadowMap() {
        const { gl } = this;
        const texture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADOW_SIZE, SHADOW_SIZE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

        const framebuffer = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, texture, 0);
        gl.drawBuffers([gl.NONE]);
        gl.readBuffer(gl.NONE);
        return { texture, framebuffer };
    }

    // Farbe jedes Rasterfelds, 11 × 11 Texel mit je [r, g, b, vorhanden]
    #fieldTexture(fields) {
        const { gl } = this;
        const texture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 11, 11, 0, gl.RGBA, gl.FLOAT, fields);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        return texture;
    }
}
