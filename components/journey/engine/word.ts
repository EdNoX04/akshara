import * as THREE from "three";
import { clamp, follow, lerp, ramp, smooth, type Frame } from "./util";

/*
 * The word, in gold leaf over a relief on the wall. art/blender/word.py traced
 * it once for each of seven lamps and once for the light of the room; here they
 * are added together, in proportions worked out for every pixel from where the
 * lamp is. So the highlights and the shadows are real ones, and they move.
 */

export type Script = "dv" | "ta";
export type Leaf = { map: Record<string, THREE.Texture>; size: [number, number] };

const LAMPS = [0, 1, 2, 3, 4, 5, 6];
const FILES = [...LAMPS.map((i) => `gold-${i}`), "gold-sky", "wall-0", "wall-1", "wall-2", "tint", "mask"];
/** Every picture is this wide in the page's units; its own shape gives the height. */
export const WIDE = 2.7;

export async function loadLeaf(script: Script, fine: boolean): Promise<Leaf> {
  const loader = new THREE.TextureLoader();
  const map: Leaf["map"] = {};
  await Promise.all(
    FILES.map(async (f) => {
      const t = await loader.loadAsync(`/word/${script}-${f}-${fine ? "l" : "s"}.webp`);
      if (!f.startsWith("wall") && f !== "tint") t.format = THREE.RedFormat;
      t.colorSpace = THREE.NoColorSpace;
      t.anisotropy = 4;
      map[f] = t;
    })
  );
  const { width, height } = map.mask.image as HTMLImageElement;
  return { map, size: [WIDE, (WIDE * height) / width] };
}

const VERT = "varying vec2 at; uniform vec2 size; void main(){ at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy*size, 0.0, 1.0); }";

const FRAG = `
precision highp float;
varying vec2 at;
uniform sampler2D g0, g1, g2, g3, g4, g5, g6, gs, w0, w1, w2, tint, mask;
uniform vec2 size;
uniform vec3 lamp;        /* where it is, in front of the wall */
uniform float power, room, laid, fade;
uniform vec4 wave;        /* a tap: where, how far it has spread, how strong it still is */

const float X[7] = float[7](-2.1, -1.35, -0.65, 0.0, 0.65, 1.35, 2.1);
float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float open(sampler2D t){ float v = texture2D(t, at).r; v *= v; return v*v*16.0; }
/* AgX, after Troy Sobotka and Benjamin Wrensch: bright gold goes pale, as it does to the eye, not yellow */
vec3 film(vec3 c){
  const mat3 A = mat3(0.842479062253094, 0.0423282422610123, 0.0423756549057051, 0.0784335999999992, 0.878468636469772, 0.0784336, 0.0792237451477643, 0.0791661274605434, 0.879142973793104);
  const mat3 B = mat3(1.19687900512017, -0.0528968517574562, -0.0529716355144438, -0.0980208811401368, 1.15190312990417, -0.0980434501171241, -0.0990297440797205, -0.0989611768448433, 1.15107367264116);
  c = clamp((log2(max(A*c, 1e-10)) + 12.47393)/16.499999, 0.0, 1.0);
  vec3 c2 = c*c, c4 = c2*c2;
  c = 15.5*c4*c2 - 40.14*c4*c + 31.96*c4 - 6.868*c2*c + 0.4298*c2 + 0.1191*c - 0.00232;
  c = pow(max(c, 0.0), vec3(1.55));
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  return clamp(B*(l + 1.14*(c - l)), 0.0, 1.0);
}

void main(){
  vec2 p = (at-0.5)*size;
  vec3 v = lamp - vec3(p, 0.0);
  float near = 1.0 / (0.45 + dot(v, v)*0.55);
  float x = clamp(v.x*1.45/lamp.z, X[0], X[6]);
  float k[7];
  for (int i = 0; i < 7; i++) {
    float a = i > 0 ? (x - X[i-1])/(X[i]-X[i-1]) : 1.0;
    float b = i < 6 ? (X[i+1] - x)/(X[i+1]-X[i]) : 1.0;
    float t = clamp(min(a, b), 0.0, 1.0);
    k[i] = t*t*(3.0-2.0*t);
  }
  float key = open(g0)*k[0] + open(g1)*k[1] + open(g2)*k[2] + open(g3)*k[3] + open(g4)*k[4] + open(g5)*k[5] + open(g6)*k[6];
  float sky = open(gs);
  vec3 a = texture2D(w0, at).rgb, b = texture2D(w1, at).rgb, c = texture2D(w2, at).rgb;
  float dark = (dot(a, vec3(k[0],k[1],k[2])) + dot(b, vec3(k[3],k[4],k[5])) + c.r*k[6])*1.25;
  float L = power*near;

  /* the shadow it throws on the wall */
  float shade = (dark*L + c.g*1.25*room) / max(L + room, 1e-3);
  float m = texture2D(mask, at).r;

  /* the gold */
  vec3 hue = texture2D(tint, at).rgb*4.0;
  float shine = key*L + sky*room;
  float ring = wave.w * exp(-pow((distance(p, wave.xy) - wave.z)/0.10, 2.0));
  shine *= 1.0 + 2.6*ring;
  vec3 gold = hue*shine*vec3(0.385,0.350,0.330);

  /* before the leaf: red clay, burnished, which takes the light softly */
  float soft = pow(clamp(shine*0.22, 0.0, 1.6), 0.62);
  vec3 clay = vec3(0.40, 0.095, 0.045)*(0.10 + 0.85*soft);

  /* leaf goes on square by square, from the left, and its edges tear */
  vec2 q = p/0.155 + vec2(noise(p*5.0), noise(p*5.0+7.0))*0.35;
  vec2 cell = floor(q);
  float when = (cell.x*0.155 + size.x*0.5)/size.x*0.70 + hash(cell+3.0)*0.16;
  float torn = noise(p*34.0)*0.6 + noise(p*90.0)*0.4;
  float on = clamp((laid - when)/0.13, 0.0, 1.0);
  float leaf = smoothstep(torn-0.10, torn+0.10, on*1.25-0.12);
  float fresh = leaf*(1.0-smoothstep(0.0, 1.0, (laid - when)/0.34));
  vec3 col = mix(clay, gold*(1.0+1.5*fresh), leaf);

  col = film(col);
  float s = pow(clamp(shade, 0.0, 1.0), 0.62);
  /* gold throws a little light back on the wall beside it */
  vec3 back = vec3(0.20,0.10,0.03)*max(shade-1.0, 0.0)*1.6*(1.0-m);
  float edge = smoothstep(0.0, 0.035, min(min(at.x, 1.0-at.x), min(at.y, 1.0-at.y)));
  s = mix(1.0, s, edge*fade);
  gl_FragColor = vec4((col*m + back*edge)*fade, mix(s, 0.0, m*fade));
}`;

export class Word {
  group = new THREE.Group();
  /** The lamp, for the wall behind to be lit by it too: x and y on the word's plane, and its strength. */
  lamp = new THREE.Vector3(-1.6, 0.9, 1.0);
  power = 0;
  private sets: Partial<Record<Script, Leaf>> = {};
  private script: Script = "dv";
  private mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private laid = 0;
  private wave = 9;
  private v = new THREE.Vector3();
  private plane = new THREE.Plane();
  private to = new THREE.Vector3();
  private held = 0;

  /** `room` is how much light there is without the lamp. */
  constructor(private room: number, private strength: number) {
    const u: Record<string, THREE.IUniform> = {
      size: { value: new THREE.Vector2(1, 1) },
      lamp: { value: this.lamp },
      power: { value: 0 },
      room: { value: room },
      laid: { value: 0 },
      fade: { value: 1 },
      wave: { value: new THREE.Vector4(0, 0, 0, 0) },
    };
    for (const n of ["g0", "g1", "g2", "g3", "g4", "g5", "g6", "gs", "w0", "w1", "w2", "tint", "mask"]) u[n] = { value: null };
    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({
        uniforms: u,
        vertexShader: VERT,
        fragmentShader: FRAG,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        // gold is laid over the page; shadow only darkens what is already there
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.SrcAlphaFactor,
        blendSrcAlpha: THREE.ZeroFactor,
        blendDstAlpha: THREE.OneFactor,
      })
    );
    this.mesh.position.y = -0.52;
    this.mesh.renderOrder = -1;
    this.mesh.frustumCulled = false;
    this.group.add(this.mesh);
  }

  has(s: Script) {
    return !!this.sets[s];
  }
  add(s: Script, leaf: Leaf) {
    this.sets[s] = leaf;
    if (s === this.script) this.show();
  }
  setScript(s: Script) {
    if (s === this.script) return;
    this.script = s;
    this.laid = 0;
    this.show();
  }
  private show() {
    const l = this.sets[this.script];
    if (!l) return;
    const u = this.mesh.material.uniforms;
    for (const i of LAMPS) u[`g${i}`].value = l.map[`gold-${i}`];
    u.gs.value = l.map["gold-sky"];
    for (const i of [0, 1, 2]) u[`w${i}`].value = l.map[`wall-${i}`];
    u.tint.value = l.map.tint;
    u.mask.value = l.map.mask;
    u.size.value.set(...l.size);
  }

  /** Where the pointer meets the wall, in the word's own units. */
  private meet(f: Frame, out: THREE.Vector3) {
    this.plane.setFromNormalAndCoplanarPoint(this.v.set(0, 0, 1), this.mesh.getWorldPosition(new THREE.Vector3()));
    if (!f.ray.ray.intersectPlane(this.plane, out)) return false;
    this.mesh.worldToLocal(out);
    return true;
  }

  tap(f: Frame) {
    if (!this.meet(f, this.v)) return;
    const w = this.mesh.material.uniforms.wave.value as THREE.Vector4;
    w.x = this.v.x;
    w.y = this.v.y;
    this.wave = 0;
  }

  /** The leaf goes on by itself, or with the scroll when `fall` (0..1) is given. */
  update(f: Frame, light: number, fall?: number) {
    const u = this.mesh.material.uniforms;
    const ms = f.dt * 1000;
    this.laid = f.still ? 1.3 : fall !== undefined ? fall * 1.3 : Math.min(1.3, this.laid + f.dt * 0.52);
    u.laid.value = this.laid;
    // the lamp: carried by the pointer, or going slowly to and fro by itself
    const t = f.still ? 0 : f.time;
    this.held = f.held ? Math.min(1, this.held + f.dt * 1.5) : Math.max(0, this.held - f.dt * 0.6);
    this.to.set(f.still ? -0.75 : Math.sin(t * 0.42 - 1.1) * 1.25, 0.42 + Math.sin(t * 0.31) * 0.12, 1.0);
    if (this.held > 0 && this.meet(f, this.v)) {
      this.v.set(clamp(this.v.x, -2.2, 2.2), clamp(this.v.y, -1.3, 1.3), 1.0);
      this.to.lerp(this.v, smooth(this.held));
    }
    // it follows the leaf as that is laid
    if (!f.still && fall === undefined && this.laid < 1.05) this.to.x = lerp(-1.5, 1.2, ramp(this.laid, 0, 0.95));
    this.lamp.lerp(this.to, f.still && !this.held ? 1 : follow(ms, 170));
    // a flame is never quite steady
    const flame = f.still ? 1 : 1 + 0.035 * Math.sin(t * 9.1) * Math.sin(t * 2.3) + 0.02 * Math.sin(t * 17.0 + 1.3);
    this.power = this.strength * flame * light * (f.still ? 1 : ramp(this.laid, 0, 0.3) * 0.6 + 0.4);
    u.power.value = this.power;
    u.room.value = this.room;
    u.fade.value = clamp(light * 1.6);
    this.wave += f.dt;
    const w = u.wave.value as THREE.Vector4;
    w.z = this.wave * 1.5;
    w.w = Math.exp(-this.wave * 1.6) * (this.wave < 4 ? 1 : 0);
  }
}
