import * as THREE from "three";
import { SUTRAS } from "../sutras";
import { Fire } from "./fire";
import { TAU, clamp, follow, lerp, smooth, type Frame } from "./util";

/*
 * What is left over when a word is gilded: flecks of leaf, drifting in the red
 * world's air. And in the black world the letters themselves, small and cast in
 * the same gold, the varṇamālā, "the garland of letters": struck
 * out of the ḍamaru one Māheśvara sūtra at a time, in the order the tradition
 * gives them.
 */

const FLAT = SUTRAS.flatMap((s, i) => s.sa.map((l, j) => ({ sutra: i, sa: l, ta: s.ta[j] })));
export const LETTER_COUNT = FLAT.length;
const COLS = 8;
const ROWS = Math.ceil(LETTER_COUNT / COLS);
const CELL = 160;

/** One sheet with every letter on it, drawn with the page's own font. */
export function letterSheet(script: "dv" | "ta", font: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = COLS * CELL;
  c.height = ROWS * CELL;
  const x = c.getContext("2d")!;
  x.fillStyle = "#fff";
  x.textAlign = "center";
  x.textBaseline = "alphabetic";
  FLAT.forEach((l, i) => {
    const t = script === "ta" ? l.ta : l.sa;
    let px = CELL * (script === "ta" ? 0.56 : 0.74);
    x.font = `${px}px ${font}`;
    const w = x.measureText(t);
    const wide = w.width / (CELL * 0.86);
    if (wide > 1) {
      px /= wide;
      x.font = `${px}px ${font}`;
    }
    const m = x.measureText(t);
    const h = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
    x.fillText(t, ((i % COLS) + 0.5) * CELL, (Math.floor(i / COLS) + 0.5) * CELL + h);
  });
  const t = new THREE.CanvasTexture(c);
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 4;
  return t;
}

/** Torn scraps of leaf, no two alike. */
function scraps(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = COLS * 64;
  c.height = ROWS * 64;
  const x = c.getContext("2d")!;
  x.fillStyle = "#fff";
  let r = 77;
  const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < COLS * ROWS; i++) {
    const cx = ((i % COLS) + 0.5) * 64;
    const cy = (Math.floor(i / COLS) + 0.5) * 64;
    const long = lerp(0.45, 1, rnd());
    const lean = rnd() * TAU;
    x.beginPath();
    for (let k = 0; k < 11; k++) {
      const a = (k / 11) * TAU;
      const d = 28 * lerp(0.42, 1, rnd());
      const u = Math.cos(a) * d;
      const v = Math.sin(a) * d * long;
      x.lineTo(cx + u * Math.cos(lean) - v * Math.sin(lean), cy + u * Math.sin(lean) + v * Math.cos(lean));
    }
    x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

const VERT = `
attribute float cell; attribute float glow;
uniform vec2 grid; varying vec2 vUv; varying float vFace; varying float vGlow; varying float vDepth;
void main(){
  vUv = (vec2(mod(cell, grid.x), grid.y - 1.0 - floor(cell/grid.x)) + uv) / grid;
  mat4 mv = modelViewMatrix * instanceMatrix;
  vec4 p = mv * vec4(position,1.0);
  vec3 n = normalize((mv * vec4(0.0,0.0,1.0,0.0)).xyz);
  vFace = dot(n, normalize(-p.xyz));
  vGlow = glow; vDepth = -p.z;
  gl_Position = projectionMatrix * p;
}`;
const FRAG = `
uniform sampler2D sheet; uniform vec3 lit; uniform vec3 dim; uniform float fade; uniform vec2 fogAt; uniform float solid;
varying vec2 vUv; varying float vFace; varying float vGlow; varying float vDepth;
void main(){
  float a = texture2D(sheet, vUv).a;
  if (a < 0.02) discard;
  float f = abs(vFace);
  /* leaf metal: dull edge-on, a flash when it faces you */
  vec3 c = mix(dim, lit, pow(f, 2.2)) + lit * pow(f, 26.0) * 0.55 + lit * vGlow * 0.8;
  if (solid > 0.5) {
    /* a small bar of gold: its faces slope from a ridge, and each takes the light differently */
    vec2 e = vec2(0.0045, 0.0060);
    float l1 = textureLod(sheet, vUv - vec2(e.x,0.0), 2.2).a - textureLod(sheet, vUv + vec2(e.x,0.0), 2.2).a;
    float l2 = textureLod(sheet, vUv - vec2(0.0,e.y), 2.2).a - textureLod(sheet, vUv + vec2(0.0,e.y), 2.2).a;
    float s = dot(vec2(l1, l2), normalize(vec2(0.62, 0.78)));
    vec3 g = mix(vec3(0.33,0.14,0.04), vec3(0.80,0.53,0.20), smoothstep(-0.75, 0.10, s));
    g = mix(g, vec3(1.0,0.90,0.66), smoothstep(0.10, 0.80, s));
    c = g * mix(0.55, 1.0, f) + vec3(1.0,0.86,0.58) * vGlow * 0.55;
  }
  float far = 1.0 - smoothstep(fogAt.x, fogAt.y, vDepth);
  gl_FragColor = vec4(c, a * fade * far * smoothstep(0.02, 0.22, f + vGlow));
}`;

function leaves(count: number, lit: string, dim: string, fog: [number, number], solid = false) {
  const g = new THREE.InstancedBufferGeometry();
  const q = new THREE.PlaneGeometry(1, 1);
  g.index = q.index;
  g.setAttribute("position", q.getAttribute("position"));
  g.setAttribute("uv", q.getAttribute("uv"));
  const cell = new THREE.InstancedBufferAttribute(new Float32Array(count), 1);
  const glow = new THREE.InstancedBufferAttribute(new Float32Array(count), 1);
  g.setAttribute("cell", cell);
  g.setAttribute("glow", glow);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      sheet: { value: null },
      grid: { value: new THREE.Vector2(COLS, ROWS) },
      lit: { value: new THREE.Color(lit).convertLinearToSRGB() },
      dim: { value: new THREE.Color(dim).convertLinearToSRGB() },
      fade: { value: 1 },
      solid: { value: solid ? 1 : 0 },
      fogAt: { value: new THREE.Vector2(...fog) },
    },
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const mesh = new THREE.InstancedMesh(g, mat, count);
  mesh.frustumCulled = false;
  return { mesh, mat, cell, glow };
}

const M = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const E = new THREE.Euler();
const P = new THREE.Vector3();
const S = new THREE.Vector3();
const RING = 1.2; // the letters; the flames stand just outside them
const A = new THREE.Vector3();

/** Flecks of leaf adrift in the red air; they turn away from the pointer. */
export class Drift {
  private n: number;
  private l;
  private seeds: { x: number; y: number; z: number; s: number; a: number; b: number; c: number }[] = [];
  private off: THREE.Vector2[] = [];
  get mesh() {
    return this.l.mesh;
  }
  constructor(count: number, private top: number, private bottom: number) {
    this.n = count;
    this.l = leaves(count, "#ffe6ad", "#b8742c", [7, 13]);
    this.l.mat.uniforms.sheet.value = scraps();
    let r = 11;
    const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < count; i++) {
      const z = lerp(-5.5, 1.9, rnd());
      this.seeds.push({ x: lerp(-5.2, 5.2, rnd()), y: lerp(bottom, top, rnd()), z, s: 0.02 + 0.075 * rnd() ** 2, a: rnd() * TAU, b: rnd() * TAU, c: lerp(0.4, 1.1, rnd()) });
      this.off.push(new THREE.Vector2());
      this.l.cell.setX(i, Math.floor(rnd() * LETTER_COUNT));
    }
    this.l.cell.needsUpdate = true;
  }
  /** `clear` keeps them off the left of the screen, where the words are. */
  update(f: Frame, fade: number, clear = 0) {
    const m = this.l.mesh;
    m.visible = fade > 0.01 && !!this.l.mat.uniforms.sheet.value;
    if (!m.visible) return;
    this.l.mat.uniforms.fade.value = fade;
    const span = this.top - this.bottom;
    const t = f.still ? 0 : f.time;
    for (let i = 0; i < this.n; i++) {
      const s = this.seeds[i];
      const y = this.bottom + ((((s.y - this.bottom + t * 0.05 * s.c) % span) + span) % span);
      P.set(s.x + Math.sin(t * 0.17 * s.c + s.a) * 0.35, y, s.z);
      const o = this.off[i];
      if (!f.still) {
        A.copy(P).project(f.camera);
        const dx = (A.x - f.px) * f.aspect;
        const dy = A.y - f.py;
        const d = Math.hypot(dx, dy);
        const k = d < 0.4 ? (1 - d / 0.4) * 0.55 : 0;
        const e = follow(f.dt * 1000, k ? 160 : 900);
        o.x += ((d > 0.001 ? dx / d : 0) * k - o.x) * e;
        o.y += ((d > 0.001 ? dy / d : 0) * k - o.y) * e;
      }
      P.x += o.x;
      P.y += o.y;
      // leaf is thinner than breath: it tumbles right over
      E.set(t * 0.5 * s.c + s.b + o.y * 2, t * 0.37 * s.c + s.a + o.x * 2, t * 0.13 + s.a);
      A.copy(P).project(f.camera);
      // never through the header either
      const shy = (1 - clear * (1 - smooth(clamp((A.x + 0.12) / 0.3)))) * smooth(clamp((0.88 - A.y) / 0.16));
      M.compose(P, Q.setFromEuler(E), S.setScalar(s.s * shy + 1e-5));
      m.setMatrixAt(i, M);
    }
    m.instanceMatrix.needsUpdate = true;
  }
}

/**
 * All the letters of the fourteen sūtras. They leave the drum and take their
 * places in a ring about the trident's head, first sūtra at the top and on
 * round, and each lights a flame as it arrives: the ring of fire that stands
 * about a bronze Naṭarāja (prabhāmaṇḍala; tiruvāci in Tamil).
 */
export class Garland {
  private l = leaves(LETTER_COUNT, "#fff1d6", "#8d6a3c", [30, 60], true);
  private k = new Float32Array(LETTER_COUNT);
  private flash = new Float32Array(LETTER_COUNT);
  fire = new Fire(LETTER_COUNT, true, 0.34);
  /** Struck by hand; the scroll may have released more. */
  struck = 0;
  get mesh() {
    return this.l.mesh;
  }
  constructor() {
    for (let i = 0; i < LETTER_COUNT; i++) this.l.cell.setX(i, i);
    this.l.cell.needsUpdate = true;
  }
  setSheet(t: THREE.Texture) {
    this.l.mat.uniforms.sheet.value = t;
  }
  /** `from` is the drum, `to` the middle of the ring, `end` where the word will hang. */
  update(f: Frame, count: number, from: THREE.Vector3, gather: number, end: THREE.Vector3, to: THREE.Vector3, tight: number) {
    const m = this.l.mesh;
    let any = false;
    const turn = f.still ? 0 : f.time * 0.035;
    for (let i = 0; i < LETTER_COUNT; i++) {
      const want = FLAT[i].sutra < count ? 1 : 0;
      if (want && this.k[i] < 0.02) this.flash[i] = 1;
      const e = follow(f.dt * 1000, want ? 620 : 260);
      this.k[i] = f.still ? want : this.k[i] + (want - this.k[i]) * e;
      this.flash[i] *= Math.exp(-f.dt * 1.1);
      const k = this.k[i];
      if (k > 0.004) any = true;
      const a = Math.PI / 2 - (i / LETTER_COUNT) * TAU - turn;
      A.set(Math.cos(a) * RING, to.y + Math.sin(a) * RING + tight * 0.62, -0.2);
      const burst = Math.sin(Math.PI * clamp(k));
      P.copy(from).lerp(A, smooth(clamp(k)));
      // out to the side of the drum first, then up
      P.x += (0.28 + 0.12 * Math.sin(i * 2.4)) * burst;
      P.z += burst * 0.22;
      if (gather > 0) {
        const g = smooth(clamp(gather * 1.5 - (i / LETTER_COUNT) * 0.5));
        const spin = g * (1 - g) * 4;
        P.lerp(end, g);
        P.x += Math.cos(a * 2 + g * 5) * spin * 0.35 + (((i * 0.618) % 1) - 0.5) * 1.7 * g;
        P.y += Math.sin(a * 2 + g * 5) * spin * 0.35;
      }
      // always upright and facing the reader; they only sway
      E.set(0, f.still ? 0 : Math.sin(f.time * 0.6 + i * 1.7) * 0.22 + (1 - smooth(clamp(k))) * Math.sin(i * 3.1) * 0.8, 0);
      const fadeOut = 1 - smooth(clamp((gather - 0.42) / 0.3));
      // the ones that fly up do not cross the header
      const low = smooth(clamp((0.86 - A.copy(P).project(f.camera).y) / 0.14));
      M.compose(P, Q.setFromEuler(E), S.setScalar(low * 0.176 * smooth(clamp(k * 1.6)) * lerp(1, 0.7, gather) * fadeOut + 1e-5));
      m.setMatrixAt(i, M);
      this.l.glow.setX(i, this.flash[i]);
      // the flame waits until its letter is in place, and is the first thing to go
      const lit = smooth(clamp((k - 0.8) / 0.18)) * (1 - tight) * (1 - smooth(clamp(gather * 3.2)));
      const r = RING + 0.135;
      this.fire.set(i, Math.cos(a) * r, to.y + Math.sin(a) * r + tight * 0.62, -0.24, 0.31 + 0.055 * Math.sin(i * 2.3), a - Math.PI / 2, lit * (1 + this.flash[i] * 0.8), i * 0.731, 0);
    }
    m.instanceMatrix.needsUpdate = true;
    this.l.glow.needsUpdate = true;
    m.visible = any && !!this.l.mat.uniforms.sheet.value;
    this.fire.mesh.visible = m.visible && tight < 0.98 && gather < 0.34;
    if (this.fire.mesh.visible) this.fire.update(f);
  }
}
