import * as THREE from "three";
import type { Model } from "./assets";
import { baked } from "./materials";
import { clamp, follow, smooth, type Frame } from "./util";

/*
 * Fire. One shader draws every flame on the page: the four that stand on the
 * clay lamps, and the forty-two about Śiva's trident, one for each letter.
 * And the lamps themselves, which stand in niches in the ochre wall, the way
 * they do beside the doors of old houses.
 */

const VERT = `
attribute vec4 at; attribute vec4 how;   /* where, how tall; angle, strength, seed, lean */
varying vec2 vP; varying float vPow; varying float vSeed; varying float vLean;
void main(){
  vP = position.xy; vPow = how.y; vSeed = how.z; vLean = how.w;
  float c = cos(how.x), s = sin(how.x);
  vec2 q = position.xy * at.w * (0.35 + 0.65*min(1.0, how.y));
  vec4 mv = modelViewMatrix * vec4(at.xyz, 1.0);
  mv.xy += vec2(c*q.x - s*q.y, s*q.x + c*q.y);
  gl_Position = projectionMatrix * mv;
}`;
const FRAG = `
precision highp float;
uniform float uTime, uTongues, uHalo;
varying vec2 vP; varying float vPow; varying float vSeed; varying float vLean;
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
float n1(float x){ float i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f); return mix(h1(i),h1(i+1.0),f); }
/* x: how much flame there is here; y: how hot */
vec2 tongue(vec2 p, float seed, float lean){
  float y = p.y;
  if (y < 0.0 || y > 1.0) return vec2(0.0);
  float t = uTime*1.35 + seed*31.0;
  float sway = (n1(y*2.1 - t*1.5) - 0.5)*0.30*y + (n1(t*0.8 + 9.0) - 0.5)*0.16*y*y;
  float x = p.x - sway - lean*y*y;
  float w = 0.50*pow(y, 0.52)*pow(1.0-y, 1.02);
  float d = abs(x)/max(w, 1e-4);
  float body = smoothstep(1.0, 0.45, d);
  float heat = smoothstep(0.80, 0.0, d) * smoothstep(0.96, 0.24, y);
  return vec2(body, heat);
}
void main(){
  if (vPow < 0.004) discard;
  vec2 f = tongue(vP, vSeed, vLean);
  if (uTongues > 0.5) {
    /* the flames about a bronze have three points */
    vec2 l = vP - vec2(-0.05, 0.02), r = vP - vec2(0.05, 0.02);
    vec2 a = tongue(vec2(0.88*l.x + 0.47*l.y, -0.47*l.x + 0.88*l.y)*1.55, vSeed + 3.0, -0.12);
    vec2 b = tongue(vec2(0.88*r.x - 0.47*r.y, 0.47*r.x + 0.88*r.y)*1.55, vSeed + 7.0, 0.12);
    f = max(f, max(a, b)*0.94);
  }
  float y = clamp(vP.y, 0.0, 1.0);
  vec3 c = mix(vec3(0.80,0.20,0.03), vec3(1.0,0.56,0.13), smoothstep(0.0, 0.62, f.x));
  c = mix(c, vec3(1.0,0.93,0.72), smoothstep(0.10, 0.80, f.y));
  /* about the ring they burn deeper, and redden to their points */
  vec3 deep = mix(vec3(0.52,0.09,0.02), vec3(0.96,0.44,0.08), smoothstep(0.0, 0.75, f.x));
  deep = mix(deep, vec3(1.0,0.80,0.42), smoothstep(0.42, 1.0, f.y)*0.85);
  c = mix(c, deep*mix(1.0, 0.62, smoothstep(0.30, 0.95, y)), uTongues);
  /* close to the wick a flame is thin and blue */
  float foot = smoothstep(0.20, 0.0, y) * (1.0 - uTongues);
  c = mix(c, vec3(0.22,0.26,0.62), foot*0.62);
  float a = f.x * mix(1.0, 0.42, foot);
  float k = min(1.0, vPow);
  vec2 g = (vP - vec2(vLean*0.2, 0.36))*vec2(1.0,0.82);
  float g2 = dot(g, g);
  float halo = uHalo*(exp(-g2*5.5)*0.42 + exp(-g2*1.5)*0.16) * smoothstep(2.3, 0.6, g2) * vPow;
  gl_FragColor = vec4(c*a*k + vec3(1.0,0.56,0.22)*halo, a*k*0.94);
}`;

export class Fire {
  mesh: THREE.InstancedMesh | THREE.Mesh;
  private at: THREE.InstancedBufferAttribute;
  private how: THREE.InstancedBufferAttribute;
  private u;
  constructor(n: number, tongues: boolean, halo: number) {
    const g = new THREE.InstancedBufferGeometry();
    g.instanceCount = n;
    g.setAttribute("position", new THREE.Float32BufferAttribute([-1.5, -1.1, 0, 1.5, -1.1, 0, 1.5, 1.9, 0, -1.5, 1.9, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.at = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    this.how = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    g.setAttribute("at", this.at);
    g.setAttribute("how", this.how);
    this.u = { uTime: { value: 0 }, uTongues: { value: tongues ? 1 : 0 }, uHalo: { value: halo } };
    this.mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, toneMapped: false,
        blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation,
      })
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
  }
  set(i: number, x: number, y: number, z: number, tall: number, angle: number, power: number, seed: number, lean: number) {
    this.at.setXYZW(i, x, y, z, tall);
    this.how.setXYZW(i, angle, power, seed, lean);
  }
  update(f: Frame) {
    this.u.uTime.value = f.still ? 3.3 : f.time;
    this.at.needsUpdate = this.how.needsUpdate = true;
  }
}

const FOV = 16;
const TILT = 0.30;      // looked down on a little, so that the oil shows
const TURN = -0.62;     // the lip comes towards the reader
const WIDE = 1.44;      // the lamp's width, in half-widths of its niche
const TIP = new THREE.Vector3(0.585, 0.352, 0);

/**
 * The lamps are pinned to the page: each stands where the page keeps a place
 * for it (an element marked data-lamp), so they keep to the text beside them
 * in any language and on any screen.
 */
export class Lamps {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 400);
  /** For the wall: centre and half-width of each niche, and how brightly it burns; and where the flame is. */
  niche = [0, 1, 2, 3].map(() => new THREE.Vector4());
  flame = [0, 1, 2, 3].map(() => new THREE.Vector3());
  count = 0;
  /** How far the lamps have taken over from the daylight. */
  dusk = 0;
  private fire = new Fire(4, false, 1);
  private bodies: THREE.Group[] = [];
  private glow: THREE.PointLight[] = [];
  private power = [0, 0, 0, 0];
  private flare = [0, 0, 0, 0];
  private places: { x: number; y: number; w: number; lit: boolean; now: boolean }[] = [];
  private lean = 0;
  private v = new THREE.Vector3();

  constructor(m: Model, env: THREE.Texture | null) {
    this.scene.environment = env;
    this.scene.environmentIntensity = 0.62;
    const mats: Record<string, THREE.Material> = {
      clay: baked({ color: "#b8623a", deep: "#3c1409", rough: 0.8, worn: 0.35, grain: [0.0012, 90] }),
      oil: new THREE.MeshStandardMaterial({ color: "#6b3408", roughness: 0.06, metalness: 0, envMapIntensity: 1.5 }),
      wick: baked({ color: "#d9c6a4", deep: "#3a2614", rough: 0.92, worn: 0.2 }),
    };
    const key = new THREE.DirectionalLight("#ffe2bd", 1.5);
    key.position.set(-3, 5, 6);
    this.scene.add(key, this.fire.mesh);
    for (let i = 0; i < 4; i++) {
      const g = new THREE.Group();
      for (const k in m) g.add(new THREE.Mesh(m[k].geometry, mats[m[k].mat]));
      const l = new THREE.PointLight("#ffb566", 0, 3.2, 1.6);
      this.glow.push(l);
      this.bodies.push(g);
      this.scene.add(g, l);
    }
  }

  /** Where on the page the lamps stand, in page pixels. */
  measure() {
    this.places = Array.from(document.querySelectorAll<HTMLElement>("[data-lamp]")).slice(0, 4).map((e) => {
      const r = e.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 + scrollY, w: r.width, lit: e.dataset.lamp !== "next", now: e.dataset.lamp === "now" };
    });
  }

  /** `on` runs 0..1 as the reader arrives; the lamps catch one after another. */
  update(f: Frame, on: number, W: number, H: number, top: number) {
    this.count = 0;
    if (!this.places.length || on <= 0) {
      this.power.fill(0);
      this.dusk = 0;
      return false;
    }
    // one unit is half a niche
    const hw = this.places[0].w / 2;
    const dist = H / hw / 2 / Math.tan((FOV * Math.PI) / 360);
    this.camera.aspect = W / H;
    this.camera.position.set(0, 0, dist);
    this.camera.near = dist * 0.5;
    this.camera.far = dist * 1.6;
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
    // the flames lean from a passing hand, and from the page going by
    const push = f.still ? 0 : clamp(f.pvx * 0.05, -0.34, 0.34);
    this.lean += (push - this.lean) * follow(f.dt * 1000, 150);
    let any = false;
    this.places.forEach((p, i) => {
      const x = (p.x - W / 2) / hw;
      const y = (H / 2 - (p.y - top)) / hw;
      const seen = Math.abs(y) < H / hw / 2 + 2.6;
      const g = this.bodies[i];
      g.visible = seen;
      const want = p.lit && on > 0.34 + i * 0.3 ? 1 : 0;
      if (want && this.power[i] < 0.03) this.flare[i] = 1;
      this.flare[i] *= Math.exp(-f.dt * 2.6);
      this.power[i] = f.still ? (p.lit ? 1 : 0) : this.power[i] + (want - this.power[i]) * follow(f.dt * 1000, want ? 420 : 160);
      const s = 1.12 * WIDE;
      g.scale.setScalar(s);
      const near = f.still ? 0 : Math.exp(-(((f.px * W) / 2 / hw - x) ** 2 + ((f.py * H) / 2 / hw - y) ** 2) * 0.12);
      g.position.set(x - 0.16, y - 0.93, 0);
      g.rotation.set(TILT, TURN + (f.still ? 0 : f.px * 0.1), 0, "XYZ");
      g.updateMatrixWorld();
      this.v.copy(TIP).applyMatrix4(g.matrixWorld);
      const flick = f.still ? 1 : 1 + 0.05 * Math.sin(f.time * 9.1 + i * 2) * Math.sin(f.time * 3.7 + i) + (p.now ? 0.05 : 0.02) * Math.sin(f.time * 17 + i * 5);
      const k = this.power[i] * flick * (1 + this.flare[i] * 0.45);
      const lean = this.lean * (0.3 + near) + (f.still ? 0 : clamp(-f.sv * 0.02, -0.2, 0.2));
      this.fire.set(i, this.v.x, this.v.y - 0.03, this.v.z, 0.98 * (p.now ? 1.06 : 1) * (0.92 + 0.08 * flick) * (1 + this.flare[i] * 0.25), 0, seen ? k : 0, 0.37 + i * 1.91, lean);
      this.glow[i].position.set(this.v.x - 0.02, this.v.y + 0.42, this.v.z + 0.12);
      this.glow[i].intensity = seen ? 2.6 * k : 0;
      // the same, for the shader that draws the wall (units: screen heights, from the middle)
      const u = hw / H;
      this.niche[i].set(x * u, y * u, u, smooth(clamp(this.power[i])) * flick * (1 + this.flare[i] * 0.3));
      this.flame[i].set((this.v.x + lean * 0.3) * u, (this.v.y + 0.34) * u, 0);
      if (seen) any = true;
    });
    this.count = this.places.length;
    this.dusk = smooth(clamp(Math.max(...this.power)));
    this.fire.update(f);
    return any;
  }
}

