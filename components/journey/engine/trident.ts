import * as THREE from "three";
import type { Model } from "./assets";
import { Spring, clamp, type Frame } from "./util";

/*
 * Śiva's trident, and the ḍamaru that can be played. A strike twists the drum
 * on its cord; the strikers fly out and meet both skins, as they do in a hand.
 */

export const SCALE = 1.4;

export class Trident {
  group = new THREE.Group();
  private drum = new THREE.Group();
  private left = new THREE.Group();
  private right = new THREE.Group();
  private cloth: THREE.Mesh;
  private twist = new Spring(620, 6.2);
  private hang = new Spring(17, 1.1);
  private side = new Spring(15, 1.1);
  private fling = new Spring(150, 7);
  private wind = new Spring(8, 1.6);
  /** The drum's middle, in world space. */
  heart = new THREE.Vector3();
  private centre: THREE.Vector3;

  constructor(m: Model, mats: Record<string, THREE.Material>) {
    const add = (name: string, to: THREE.Object3D) => {
      const mesh = new THREE.Mesh(m[name].geometry, mats[m[name].mat]);
      to.add(mesh);
      return mesh;
    };
    // dr-… parts are the drum, striker-… its two cords; the rest stands still
    const pivot = m["dr-hide"].pivot;
    this.drum.position.copy(pivot);
    this.left.position.copy(m["striker-l"].pivot).sub(pivot);
    this.right.position.copy(m["striker-r"].pivot).sub(pivot);
    this.drum.add(this.left, this.right);
    for (const k in m) add(k, k.startsWith("dr-") ? this.drum : k.startsWith("striker-l") ? this.left : k.startsWith("striker-r") ? this.right : this.group);
    this.cloth = this.group.children.find((c) => c instanceof THREE.Mesh && c.geometry === m.cloth.geometry) as THREE.Mesh;
    this.cloth.position.copy(m.cloth.pivot);
    m["dr-hide"].geometry.computeBoundingBox();
    this.centre = m["dr-hide"].geometry.boundingBox!.getCenter(new THREE.Vector3());
    this.group.add(this.drum);
    this.group.scale.setScalar(SCALE);
  }

  strike(power = 1) {
    this.twist.v += (Math.random() > 0.5 ? 1 : -1) * 21 * power;
    this.fling.v += 26 * power;
    this.hang.v += (Math.random() - 0.5) * 1.6;
  }

  update(f: Frame) {
    if (f.still) {
      this.twist.x = this.hang.x = this.side.x = this.fling.x = this.wind.x = 0;
    } else {
      this.hang.v += clamp(f.sv, -4, 4) * f.dt * 2.4 + Math.sin(f.time * 1.1) * 0.1 * f.dt;
      this.side.v += clamp(f.pvx, -4, 4) * f.dt * 0.6;
      this.wind.v += (Math.sin(f.time * 0.7) * 0.22 + Math.sin(f.time * 1.9) * 0.1 + clamp(f.sv, -3, 3) * 0.8) * f.dt;
      this.twist.step(f.dt);
      this.hang.step(f.dt);
      this.side.step(f.dt);
      this.fling.step(f.dt);
      this.wind.step(f.dt);
    }
    const t = clamp(this.twist.x, -1.2, 1.2);
    this.drum.rotation.set(clamp(this.hang.x, -0.5, 0.5), t * 0.9, clamp(this.side.x, -0.3, 0.3));
    const out = clamp(Math.abs(this.fling.x), 0, 1.45);
    // they swing across the drum, one each way, towards the skins
    this.left.rotation.z = -out * (0.75 + 0.35 * Math.sign(t || 1));
    this.right.rotation.z = out * (0.75 - 0.35 * Math.sign(t || 1));
    this.cloth.rotation.set(this.wind.x * 0.5, this.wind.x * 0.7, this.wind.x * 0.32);
    this.heart.copy(this.centre).applyMatrix4(this.drum.matrixWorld);
  }
}

/** Ash on the air, drifting down through the moonlight. */
export class Ash {
  points: THREE.Points;
  private u = { uTime: { value: 0 }, uFade: { value: 1 }, uPx: { value: 1 }, uMouse: { value: new THREE.Vector2() } };
  constructor(n: number) {
    const p = new Float32Array(n * 3);
    const s = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      p[i * 3] = (Math.random() - 0.5) * 9;
      p[i * 3 + 1] = Math.random() * 7;
      p[i * 3 + 2] = (Math.random() - 0.62) * 7;
      s[i * 2] = Math.random();
      s[i * 2 + 1] = 0.4 + Math.random();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    g.setAttribute("seed", new THREE.BufferAttribute(s, 2));
    const m = new THREE.ShaderMaterial({
      uniforms: this.u,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      vertexShader: `attribute vec2 seed; uniform float uTime, uPx; uniform vec2 uMouse; varying float vA;
        void main(){ vec3 p = position; float t = uTime*0.07*seed.y;
          p.y = mod(p.y - t*2.2, 7.0) - 2.6;
          p.x += sin(uTime*0.16*seed.y + seed.x*40.0)*0.5 + uMouse.x*0.18*(p.z+3.0)*0.3;
          p.z += cos(uTime*0.13*seed.y + seed.x*23.0)*0.4;
          vec4 v = modelViewMatrix*vec4(p,1.0); gl_Position = projectionMatrix*v;
          gl_PointSize = uPx * (0.9+seed.x*1.9) * 7.0 / max(0.6,-v.z);
          vA = (0.12+0.5*seed.x) * smoothstep(0.5,2.4,-v.z) * smoothstep(13.0,6.0,-v.z); }`,
      fragmentShader: `uniform float uFade; varying float vA; void main(){ float d = length(gl_PointCoord-0.5); gl_FragColor = vec4(0.83,0.85,0.92, vA*uFade*smoothstep(0.5,0.12,d)); }`,
    });
    this.points = new THREE.Points(g, m);
    this.points.frustumCulled = false;
  }
  update(f: Frame, fade: number, dpr: number) {
    this.points.visible = fade > 0.01;
    this.u.uTime.value = f.still ? 0 : f.time;
    this.u.uFade.value = fade;
    this.u.uPx.value = dpr;
    this.u.uMouse.value.set(f.px, f.py);
  }
}

/** The ḍamaru's voice, made on the spot: two skins, one a little higher. */
let ctx: AudioContext | null = null;
export function drumSound(n: number) {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    const c = ctx;
    const hit = (at: number, f0: number, gain: number) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(f0 * 1.75, at);
      o.frequency.exponentialRampToValueAtTime(f0, at + 0.035);
      o.frequency.exponentialRampToValueAtTime(f0 * 0.82, at + 0.3);
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(gain, at + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.34);
      o.connect(g).connect(c.destination);
      o.start(at);
      o.stop(at + 0.36);
      // the slap of the bead on the skin
      const len = Math.floor(c.sampleRate * 0.03);
      const b = c.createBuffer(1, len, c.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      const s = c.createBufferSource();
      s.buffer = b;
      const bp = c.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = f0 * 6;
      bp.Q.value = 0.8;
      const sg = c.createGain();
      sg.gain.value = gain * 0.9;
      s.connect(bp).connect(sg).connect(c.destination);
      s.start(at);
    };
    const now = c.currentTime + 0.01;
    const base = 196 + (n % 3) * 14;
    hit(now, base, 0.4);
    hit(now + 0.085, base * 1.19, 0.32);
    hit(now + 0.17, base, 0.2);
  } catch {
    /* no audio: the drum still moves */
  }
}
