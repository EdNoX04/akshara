import * as THREE from "three";
import { redRoom } from "@/components/journey/engine/light";

/*
 * "Like pearls on a thread." A strand hung across the opening of the story:
 * pearls with a small gold bead between each. It is a real hanging chain, so
 * it settles into its own curve, swings when the page goes by and gives way to
 * the pointer. The thread that is drawn down the page starts at its last pearl.
 */

const G = 2600;
const H = 1 / 120;

type Node = { x: number; y: number; px: number; py: number; r: number };

export class Pearls {
  private r: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private cam = new THREE.OrthographicCamera(0, 1, 0, -1, -400, 400);
  private pearl: THREE.InstancedMesh;
  private gold: THREE.InstancedMesh;
  private shade: THREE.InstancedMesh;
  private nodes: Node[] = [];
  private gap = 4;
  private raf = 0;
  private last = 0;
  private left = 0;
  private W = 1;
  private Ht = 1;
  private mouse = { x: -999, y: -999, vx: 0, vy: 0 };
  private y0 = 0;
  private seen = true;
  private still = matchMedia("(prefers-reduced-motion: reduce)");
  private ro: ResizeObserver;
  private io: IntersectionObserver;
  private m = new THREE.Matrix4();

  constructor(private canvas: HTMLCanvasElement, private host: HTMLElement, private pin: HTMLElement, private words: HTMLElement) {
    this.r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    this.r.toneMapping = THREE.ACESFilmicToneMapping;
    this.r.toneMappingExposure = 1.06;
    this.scene.environment = redRoom(this.r);
    const sun = new THREE.DirectionalLight("#fff4e2", 2.3);
    sun.position.set(-260, 380, 640);
    this.scene.add(sun);
    const MAX = 70;
    const ball = new THREE.SphereGeometry(1, 48, 32);
    this.pearl = new THREE.InstancedMesh(ball, new THREE.MeshPhysicalMaterial({ color: "#eadfd3", roughness: 0.2, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.17, sheen: 0.5, sheenRoughness: 0.4, sheenColor: new THREE.Color("#ffd9cf"), iridescence: 0.8, iridescenceIOR: 1.45, iridescenceThicknessMinimum: 180, iridescenceThicknessMaximum: 420, envMapIntensity: 1.35 }), MAX);
    this.gold = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshStandardMaterial({ color: "#e9ad55", metalness: 1, roughness: 0.24 }), MAX);
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const x = c.getContext("2d")!;
    const g = x.createRadialGradient(32, 32, 2, 32, 32, 32);
    g.addColorStop(0, "rgba(34,12,4,0.62)");
    g.addColorStop(0.45, "rgba(34,12,4,0.34)");
    g.addColorStop(1, "rgba(34,12,4,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    this.shade = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, depthTest: false, toneMapped: false }), MAX);
    this.shade.renderOrder = -1;
    const tint = new THREE.Color();
    for (let i = 0; i < MAX; i++) this.pearl.setColorAt(i, tint.set(["#ffffff", "#fff0ea", "#fff7e6", "#fff4f2", "#f7f3ee"][(i * 7) % 5]));
    for (const k of [this.shade, this.gold, this.pearl]) {
      k.frustumCulled = false;
      this.scene.add(k);
    }
    this.lay();
    this.ro = new ResizeObserver(() => this.lay());
    this.ro.observe(host);
    this.io = new IntersectionObserver(([e]) => {
      this.seen = e.isIntersecting;
      this.wake();
    });
    this.io.observe(host);
    addEventListener("pointermove", this.move, { passive: true });
    document.addEventListener("visibilitychange", this.wake);
    this.still.addEventListener("change", this.wake);
  }

  /** String the pearls between the corner of the page and the place where the thread begins. */
  private lay() {
    const o = this.host.getBoundingClientRect();
    if (Math.abs(o.width - this.W) < 1 && Math.abs(o.height - this.Ht) < 1 && this.nodes.length) return;
    this.W = o.width;
    this.Ht = o.height;
    this.y0 = scrollY;
    this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.r.setSize(this.W, this.Ht, false);
    this.cam.right = this.W;
    this.cam.bottom = -this.Ht;
    this.cam.updateProjectionMatrix();
    const p = this.pin.getBoundingClientRect();
    const w = this.words.getBoundingClientRect();
    const wide = this.W >= 1000;
    const B = { x: p.left - o.left + p.width / 2, y: p.top - o.top + p.height / 2 };
    const A = wide ? { x: this.W + 46, y: 74 } : { x: this.W + 26, y: w.bottom - o.top + 8 };
    const big = Math.max(8.5, Math.min(23, this.W * 0.0158 + 2));
    this.gap = big * 0.34;
    const far = Math.hypot(A.x - B.x, A.y - B.y) * (wide ? 1.05 : 1.035);
    // from the thread's first small pearl, growing to the middle
    const rs: number[] = [];
    let run = 0;
    for (let i = 0; run < far && i < 69; i++) {
      const r = big * (0.42 + 0.58 * Math.sin(Math.min(1, run / far / 0.55) * (Math.PI / 2)));
      rs.push(r);
      run += r * 2 + this.gap * 2;
    }
    const k = far / run;
    this.gap *= k;
    this.nodes = rs.map((r, i) => {
      const t = i / (rs.length - 1);
      const x = B.x + (A.x - B.x) * t;
      const y = B.y + (A.y - B.y) * t + Math.sin(t * Math.PI) * 40;
      return { x, y, px: x, py: y, r: r * k };
    });
    for (let i = 0; i < 900; i++) this.step(0.985); // already hanging when it is first seen
    this.wake();
  }

  private step(keep = 0.9965) {
    const n = this.nodes;
    const last = n.length - 1;
    const m = this.mouse;
    const reach = n[last].r + 46;
    for (let i = 1; i < last; i++) {
      const a = n[i];
      let vx = (a.x - a.px) * keep;
      let vy = (a.y - a.py) * keep;
      const dx = a.x - m.x;
      const dy = a.y - m.y;
      const d = Math.hypot(dx, dy);
      if (d < reach && d > 0.1) {
        const k = (1 - d / reach) * 0.5;
        vx += (dx / d) * k + m.vx * k * 0.05;
        vy += (dy / d) * k + m.vy * k * 0.05;
      }
      a.px = a.x;
      a.py = a.y;
      a.x += vx;
      a.y += vy + G * H * H;
    }
    for (let k = 0; k < 26; k++)
      for (let i = 0; i < last; i++) {
        const a = n[i];
        const b = n[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 1;
        const e = ((d - (a.r + b.r + this.gap * 2)) / d) * 0.5;
        const wa = i === 0 ? 0 : i + 1 === last ? 2 : 1;
        const wb = i + 1 === last ? 0 : i === 0 ? 2 : 1;
        a.x += dx * e * wa;
        a.y += dy * e * wa;
        b.x -= dx * e * wb;
        b.y -= dy * e * wb;
      }
  }

  private draw() {
    const n = this.nodes;
    for (let i = 0; i < n.length; i++) {
      const a = n[i];
      this.pearl.setMatrixAt(i, this.m.makeScale(a.r, a.r, a.r).setPosition(a.x, -a.y, 0));
      this.shade.setMatrixAt(i, this.m.makeScale(a.r * 1.75, a.r * 1.75, 1).setPosition(a.x + a.r * 0.62, -a.y - a.r * 0.95, -200));
      const b = n[Math.min(n.length - 1, i + 1)];
      const g = i === n.length - 1 ? 0.001 : this.gap * 1.04;
      const t = (a.r + this.gap) / (a.r + b.r + this.gap * 2);
      this.gold.setMatrixAt(i, this.m.makeScale(g, g, g).setPosition(a.x + (b.x - a.x) * t, -(a.y + (b.y - a.y) * t), 0));
    }
    for (const k of [this.pearl, this.gold, this.shade]) {
      k.count = n.length;
      k.instanceMatrix.needsUpdate = true;
    }
    this.r.render(this.scene, this.cam);
  }

  private move = (e: PointerEvent) => {
    const o = this.canvas.getBoundingClientRect();
    const x = e.clientX - o.left;
    const y = e.clientY - o.top;
    this.mouse.vx = x - this.mouse.x;
    this.mouse.vy = y - this.mouse.y;
    this.mouse.x = x;
    this.mouse.y = y;
  };

  private wake = () => {
    if (this.raf || !this.seen || document.hidden) return;
    this.last = 0;
    this.raf = requestAnimationFrame(this.tick);
  };
  private tick = (now: number) => {
    this.raf = 0;
    if (!this.seen || document.hidden) return;
    if (this.still.matches) return this.draw();
    const dt = this.last ? Math.min(now - this.last, 50) / 1000 : H;
    this.last = now;
    // the page moves; the strand is slow to follow
    const dy = Math.max(-60, Math.min(60, scrollY - this.y0));
    this.y0 = scrollY;
    if (dy)
      for (let i = 1; i < this.nodes.length - 1; i++) {
        const k = Math.sin((i / this.nodes.length) * Math.PI);
        this.nodes[i].py -= dy * 0.028 * k;
        this.nodes[i].px += dy * 0.03 * k;
      }
    // and never hangs quite dead
    const t = now / 1000;
    for (let i = 1; i < this.nodes.length - 1; i++) this.nodes[i].px -= Math.sin(t * 0.9 + i * 0.13) * 0.0022;
    for (this.left += dt; this.left > H; this.left -= H) this.step();
    this.mouse.vx *= 0.8;
    this.mouse.vy *= 0.8;
    this.draw();
    this.raf = requestAnimationFrame(this.tick);
  };

  dispose() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = -1;
    this.ro.disconnect();
    this.io.disconnect();
    removeEventListener("pointermove", this.move);
    document.removeEventListener("visibilitychange", this.wake);
    this.still.removeEventListener("change", this.wake);
    this.r.dispose();
  }
}
