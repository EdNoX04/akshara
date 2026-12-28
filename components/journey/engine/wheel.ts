import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Model } from "./assets";
import { Spring, TAU, clamp, follow, lerp, ramp, smooth, type Frame } from "./util";

/*
 * Viṣṇu's world: the wheel over an ocean of milk. It stands, then lies down,
 * and twelve books rise out of the milk at the ends of its twelve spokes.
 */

export type Book = { title: string; sub: string; cloth: string };
export type Fonts = { sa: string; ta: string; la: string };

export const BOOKS = 12;
const RADIUS = 2.62;

/** The woven border that both covers carry. */
function cover(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 460;
  const x = c.getContext("2d")!;
  // woven border: two gold lines and a running row of petals
  x.strokeStyle = "rgba(244,205,128,.92)";
  x.lineWidth = 5;
  x.strokeRect(22, 22, 980, 416);
  x.lineWidth = 2;
  x.strokeRect(58, 58, 908, 344);
  x.fillStyle = "rgba(244,205,128,.88)";
  const petal = (cx: number, cy: number, a: number) => {
    x.save();
    x.translate(cx, cy);
    x.rotate(a);
    x.beginPath();
    x.moveTo(0, -9);
    x.quadraticCurveTo(7, 0, 0, 9);
    x.quadraticCurveTo(-7, 0, 0, -9);
    x.fill();
    x.restore();
  };
  for (let i = 0; i <= 38; i++) {
    petal(40 + i * 24.84, 40, i % 2 ? 0.9 : -0.9);
    petal(40 + i * 24.84, 420, i % 2 ? -0.9 : 0.9);
  }
  for (let i = 1; i < 16; i++) {
    petal(40, 40 + i * 23.75, i % 2 ? 0.7 : -0.7);
    petal(984, 40 + i * 23.75, i % 2 ? -0.7 : 0.7);
  }
  return [c, x];
}

function finish(c: HTMLCanvasElement): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** The back: the border, and a lotus worked in the middle. */
function back(): THREE.CanvasTexture {
  const [c, x] = cover();
  x.translate(512, 230);
  x.lineWidth = 3;
  for (const [n, r0, r1, w] of [[16, 62, 128, 17], [8, 22, 74, 19]])
    for (let i = 0; i < n; i++) {
      x.save();
      x.rotate((i / n) * TAU);
      x.beginPath();
      x.moveTo(0, -r0);
      x.quadraticCurveTo(w, -(r0 + r1) / 2, 0, -r1);
      x.quadraticCurveTo(-w, -(r0 + r1) / 2, 0, -r0);
      x.stroke();
      x.restore();
    }
  x.beginPath();
  x.arc(0, 0, 15, 0, TAU);
  x.fill();
  return finish(c);
}

function label(b: Book, script: "dv" | "ta", tamilTitle: boolean, fonts: Fonts): THREE.CanvasTexture {
  const [c, x] = cover();
  // the paper label
  x.fillStyle = "#fbf4e2";
  x.shadowColor = "rgba(0,0,0,.35)";
  x.shadowBlur = 10;
  x.shadowOffsetY = 3;
  x.fillRect(196, 104, 632, 252);
  x.shadowColor = "transparent";
  x.strokeStyle = "#b8892f";
  x.lineWidth = 2.5;
  x.strokeRect(208, 116, 608, 228);
  x.textAlign = "center";
  x.textBaseline = "alphabetic";
  x.fillStyle = "#7a2817";
  const f = script === "ta" || tamilTitle ? fonts.ta : fonts.sa;
  let px = b.sub ? 88 : 98;
  x.font = `${px}px ${f}`;
  const w = x.measureText(b.title).width;
  if (w > 560) {
    px *= 560 / w;
    x.font = `${px}px ${f}`;
  }
  x.fillText(b.title, 512, b.sub ? 236 : 262);
  if (b.sub) {
    let sp = 50;
    x.font = `${sp}px ${fonts.la}`;
    const sw = x.measureText(b.sub).width;
    if (sw > 560) sp *= 560 / sw;
    x.font = `${sp}px ${fonts.la}`;
    x.fillStyle = "#3a2416";
    x.fillText(b.sub, 512, 308);
  }
  return finish(c);
}

/** A small woven pattern, used as a bump map for the cloth. */
function weave(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d")!;
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 16; j++) {
      const v = (i + j) % 2 ? 205 : 110;
      x.fillStyle = `rgb(${v},${v},${v})`;
      x.fillRect(i * 4, j * 4, 4, 4);
      x.fillStyle = "rgba(0,0,0,.35)";
      if ((i + j) % 2) x.fillRect(i * 4, j * 4 + 3, 4, 1);
      else x.fillRect(i * 4 + 3, j * 4, 1, 4);
    }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(9, 4);
  return t;
}

const MILK = {
  name: "Milk",
  uniforms: {
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    uTime: { value: 0 },
    uEye: { value: new THREE.Vector3() },
    uDrops: { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, 0, -99, 0)) },
    uCalm: { value: 1 },
  },
  vertexShader: `
    uniform mat4 textureMatrix; varying vec4 vRef; varying vec3 vWorld;
    void main(){ vRef = textureMatrix * vec4(position,1.0); vec4 w = modelMatrix * vec4(position,1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uTime, uCalm; uniform vec3 uEye; uniform vec4 uDrops[10];
    varying vec4 vRef; varying vec3 vWorld;
    vec2 wave(vec2 p, vec2 d, float k, float s, float a){ return d * cos(dot(p,d)*k + uTime*s) * a * k; }
    void main(){
      vec2 p = vWorld.xz;
      vec2 g = vec2(0.0);
      g += wave(p, normalize(vec2(1.0,0.35)), 1.7, 0.62, 0.020);
      g += wave(p, normalize(vec2(-0.6,1.0)), 2.6, 0.80, 0.012);
      g += wave(p, normalize(vec2(0.2,-1.0)), 4.3, 1.05, 0.006);
      g += wave(p, normalize(vec2(-1.0,-0.45)), 7.1, 1.4, 0.0028);
      g += wave(p, normalize(vec2(0.8,-0.7)), 11.0, 1.9, 0.0012);
      for (int i=0;i<10;i++){
        vec4 d = uDrops[i];
        float age = uTime - d.z;
        if (age < 0.0 || age > 7.0) continue;
        vec2 q = p - d.xy; float r = length(q) + 1e-4;
        float front = age*1.15;
        float env = exp(-pow((r-front)*2.1,2.0)) * exp(-age*0.62) * d.w;
        g += (q/r) * cos((r-front)*15.0) * env * 0.32;
      }
      g *= uCalm;
      float dist = length(vWorld - uEye);
      vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
      vec3 v = normalize(uEye - vWorld);
      float fres = 0.10 + 0.90*pow(1.0 - max(dot(n,v),0.0), 3.2);
      /* the reflection of whatever stands on it, bent by the ripples */
      vec2 uvr = vRef.xy / vRef.w + n.xz * vec2(0.11, 0.075);
      vec4 re = texture2D(tDiffuse, uvr);
      vec3 rc = re.rgb / max(re.a, 0.001);
      rc = clamp((rc*(2.51*rc+0.03))/(rc*(2.43*rc+0.59)+0.14), 0.0, 1.0);
      rc = pow(rc, vec3(1.0/2.2));
      vec3 L = normalize(vec3(-0.45, 0.62, 0.35));
      float li = dot(n, L);
      float base = 0.62/length(vec3(0.45,0.62,0.35));
      vec3 milk = vec3(0.968,0.958,0.940);
      milk += (li-base) * vec3(0.52,0.56,0.62) * 1.25;
      vec3 h = normalize(L+v);
      milk += pow(max(dot(n,h),0.0), 140.0) * vec3(0.20,0.17,0.10);
      milk = mix(milk, rc, clamp(re.a,0.0,1.0) * clamp(fres*0.95+0.07, 0.0, 0.72));
      /* it meets the sky without a line */
      vec3 sky = vec3(0.957,0.946,0.928);
      float far = smoothstep(7.0, 30.0, dist);
      gl_FragColor = vec4(mix(min(milk, vec3(1.0)), sky, far), 1.0);
    }`,
};

export class Milk {
  mesh: Reflector;
  private drops: THREE.Vector4[];
  private at = 0;
  private lastX = 0;
  private lastZ = 0;
  private plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private hit = new THREE.Vector3();
  constructor(res: number) {
    this.mesh = new Reflector(new THREE.PlaneGeometry(320, 320), { textureWidth: res, textureHeight: res, clipBias: 0.001, multisample: 0, shader: MILK as never });
    this.mesh.rotation.x = -Math.PI / 2;
    this.drops = this.u.uDrops.value;
  }
  get u() {
    return (this.mesh.material as THREE.ShaderMaterial).uniforms;
  }
  drop(x: number, z: number, t: number, size = 1) {
    this.drops[this.at].set(x, z, t, size);
    this.at = (this.at + 1) % this.drops.length;
  }
  /** Ripples follow the pointer across the surface. */
  update(f: Frame) {
    this.u.uTime.value = f.still ? 0 : f.time;
    this.u.uEye.value.copy(f.camera.position);
    if (f.still) return;
    if (f.ray.ray.intersectPlane(this.plane, this.hit) && this.hit.length() < 9) {
      const d = Math.hypot(this.hit.x - this.lastX, this.hit.z - this.lastZ);
      if (d > 0.5 && Math.hypot(f.pvx, f.pvy) > 0.15) {
        this.lastX = this.hit.x;
        this.lastZ = this.hit.z;
        this.drop(this.hit.x, this.hit.z, f.time, 0.42);
      }
    }
  }
}

export class Wheel {
  group = new THREE.Group();
  /** Lies down as it tips back. */
  private tip = new THREE.Group();
  private spin = new THREE.Group();
  private ring = new THREE.Group();
  private books: { g: THREE.Group; face: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>; rise: Spring; out: boolean }[] = [];
  /** Turn of the ring, in books; whole numbers bring a book to the front. */
  turn = 0;
  vel = 0;
  private goal: number | null = null;
  dragging = false;
  private front = -1;
  onFront: (i: number) => void = () => {};
  onSplash: (x: number, z: number) => void = () => {};

  constructor(m: Model, mats: Record<string, THREE.Material>, cloths: string[]) {
    for (const k in m) this.spin.add(new THREE.Mesh(m[k].geometry, mats[m[k].mat]));
    this.tip.add(this.spin);
    this.tip.scale.setScalar(3.15);
    this.group.add(this.tip, this.ring);
    const box = new RoundedBoxGeometry(1.16, 0.5, 0.13, 4, 0.03);
    const pages = new THREE.BoxGeometry(1.1, 0.46, 0.09);
    const bump = weave();
    const cordG = new THREE.TorusGeometry(1, 0.045, 8, 48);
    const cordM = new THREE.MeshStandardMaterial({ color: "#e9c988", roughness: 0.75 });
    const beadM = mats.gold;
    const paper = new THREE.MeshStandardMaterial({ color: "#f1e2bf", roughness: 0.9 });
    const rear = new THREE.MeshStandardMaterial({ map: back(), transparent: true, roughness: 0.8, envMapIntensity: 0.8, polygonOffset: true, polygonOffsetFactor: -2 });
    for (let i = 0; i < BOOKS; i++) {
      const g = new THREE.Group();
      const cloth = new THREE.MeshStandardMaterial({ color: cloths[i], roughness: 0.78, bumpMap: bump, bumpScale: 0.6, envMapIntensity: 0.75 });
      g.add(new THREE.Mesh(box, cloth), new THREE.Mesh(pages, paper));
      const face = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1 * (460 / 1024)), new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.8, envMapIntensity: 0.8, polygonOffset: true, polygonOffsetFactor: -2 }));
      face.position.z = 0.0665;
      const behind = new THREE.Mesh(face.geometry, rear);
      behind.position.z = -0.0665;
      behind.rotation.y = Math.PI;
      g.add(face, behind);
      // the cord that ties it, with a bead
      for (const x of [0.47]) {
        const c = new THREE.Mesh(cordG, cordM);
        c.scale.set(0.082, 0.268, 0.2);
        c.rotation.y = Math.PI / 2;
        c.position.x = x;
        g.add(c);
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.026, 20, 14), beadM);
        b.position.set(x, 0, 0.088);
        g.add(b);
      }
      this.ring.add(g);
      this.books.push({ g, face, rise: new Spring(30, 6), out: false });
    }
  }

  setLabels(books: Book[], script: "dv" | "ta", tamil: boolean[], fonts: Fonts) {
    books.forEach((b, i) => {
      const m = this.books[i].face.material;
      m.map?.dispose();
      m.map = label(b, script, tamil[i], fonts);
      m.needsUpdate = true;
    });
  }

  step(d: number) {
    this.goal = Math.round(this.goal ?? this.turn) + d;
    this.vel = 0;
  }
  show(i: number) {
    const cur = Math.round(this.turn);
    let d = (((i - cur) % BOOKS) + BOOKS) % BOOKS;
    if (d > BOOKS / 2) d -= BOOKS;
    this.goal = cur + d;
    this.vel = 0;
  }
  release() {
    this.dragging = false;
    this.goal = Math.round(this.turn + this.vel * 0.35);
  }

  /** `lie` 0 standing, 1 flat; `up` 0..1 raises the books; `sink` takes it all away. */
  update(f: Frame, lie: number, up: number, sink: number, roll: number) {
    this.group.visible = sink < 0.999;
    if (!this.group.visible) return;
    const l = smooth(clamp(lie));
    if (this.goal !== null && !this.dragging) {
      this.turn += (this.goal - this.turn) * (f.still ? 1 : follow(f.dt * 1000, 190));
      if (Math.abs(this.goal - this.turn) < 0.002) {
        this.turn = this.goal;
        this.goal = null;
      }
    }
    const a = (this.turn / BOOKS) * TAU;
    // standing it faces you and rolls with the scroll; lying it turns with the books
    this.tip.rotation.x = -Math.PI * 0.5 * l;
    this.tip.position.y = lerp(1.98, 0.42, l) - sink * 2.6;
    this.spin.rotation.z = roll * (1 - l) + (f.still ? 0 : f.time * 0.14 * (1 - l)) - a * l;
    this.ring.rotation.y = -a;
    for (let i = 0; i < BOOKS; i++) {
      const b = this.books[i];
      const th = (i / BOOKS) * TAU;
      const near = Math.cos(th - a);
      const want = up * 1.5 - (1 - near) * 0.24 > 0.18 ? 1 : 0;
      if (want && !b.out && b.rise.x < 0.1) this.onSplash(Math.sin(th - a) * RADIUS, Math.cos(th - a) * RADIUS);
      b.out = !!want;
      if (f.still) b.rise.x = want;
      else b.rise.step(f.dt, want);
      const r = b.rise.x;
      const lead = Math.pow(Math.max(0, near), 10);
      const R = RADIUS + lead * 0.42;
      b.g.position.set(Math.sin(th) * R, lerp(-0.45, 0.36, r) + lead * 0.07 - sink * 1.6 + (f.still ? 0 : Math.sin(f.time * 0.8 + i * 1.3) * 0.012), Math.cos(th) * R);
      b.g.rotation.set(-0.06 - (1 - r) * 0.5, th, 0);
      b.g.scale.setScalar(1 + lead * 0.16);
      b.g.visible = r > 0.02;
    }
    const front = ((Math.round(this.turn) % BOOKS) + BOOKS) % BOOKS;
    if (front !== this.front) {
      this.front = front;
      this.onFront(front);
    }
  }
}
