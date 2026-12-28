import * as THREE from "three";
import { rooms } from "@/components/journey/engine/light";
import { clamp, follow, lerp, ramp } from "@/components/journey/engine/util";
import { HOLE, L, PX, W, drawLeaf, halves, seeded, type LeafText } from "./leaf";

/*
 * A palm-leaf book on its cord. Every leaf turns on the string through its left
 * hole. The book is shut at the top of the page; as the reader scrolls the cover
 * swings down, the leaves open like a fan, and each one comes level in its turn,
 * is read, and swings down to hang with the ones already answered.
 *
 * `s` is the place in the story: -1 shut, 0 to n-1 the leaves, n finished.
 */

/** The cover: a board of dark wood, painted with a running lotus creeper. */
function drawCover(c: HTMLCanvasElement) {
  const [w, h] = PX;
  const r = seeded(99);
  c.width = w;
  c.height = h;
  const x = c.getContext("2d")!;
  x.fillStyle = "#5f2317";
  x.fillRect(0, 0, w, h);
  for (let i = 0; i < 500; i++) {
    x.strokeStyle = `rgba(${r() > 0.5 ? "20,6,3" : "160,84,54"},${r() * 0.16})`;
    const y = r() * h;
    x.beginPath();
    x.moveTo(r() * w, y);
    x.lineTo(r() * w, y + (r() - 0.5) * 6);
    x.stroke();
  }
  const gold = "#e2b765";
  x.strokeStyle = gold;
  x.lineWidth = 5;
  x.strokeRect(20, 20, w - 40, h - 40);
  x.lineWidth = 2;
  x.strokeRect(34, 34, w - 68, h - 68);
  // the creeper
  const step = 236, y0 = h / 2;
  x.lineWidth = 4;
  x.beginPath();
  for (let i = 0; i <= w - 120; i += 6) {
    const y = y0 + Math.sin((i / step) * Math.PI) * h * 0.17;
    if (i) x.lineTo(60 + i, y);
    else x.moveTo(60, y);
  }
  x.stroke();
  for (let k = 0; k * step < w - 330; k++) {
    const cx = 60 + (k + 0.5) * step, up = k % 2 ? 1 : -1, cy = y0 + up * h * 0.03;
    for (let p = -3; p <= 3; p++) {
      x.save();
      x.translate(cx, cy - up * h * 0.1);
      x.rotate((up > 0 ? 0 : Math.PI) + p * 0.42);
      x.beginPath();
      x.moveTo(0, 0);
      x.quadraticCurveTo(17, h * 0.13, 0, h * 0.24);
      x.quadraticCurveTo(-17, h * 0.13, 0, 0);
      x.fillStyle = p % 2 ? "#f1ddb0" : "#c9563a";
      x.fill();
      x.lineWidth = 2;
      x.stroke();
      x.restore();
    }
    x.fillStyle = gold;
    x.beginPath();
    x.arc(cx, cy - up * h * 0.1, 11, 0, 7);
    x.fill();
  }
  x.fillStyle = "#1a0805";
  for (const hx of [(HOLE / L) * w]) {
    x.beginPath();
    x.arc(hx, h / 2, h * 0.06, 0, 7);
    x.fill();
  }
}

function slab(thick: number, seed: number, curl: number) {
  const g = new THREE.BoxGeometry(L, W, thick, 72, 6, 1);
  const r = seeded(seed);
  const p = g.attributes.position as THREE.BufferAttribute;
  const ph = r() * 6, amp = curl * (0.6 + r() * 0.8), tw = (r() - 0.5) * curl * 0.9;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), u = x / L + 0.5;
    const end = Math.min(u, 1 - u) * L;
    // ends a little narrower and worn round
    const pinch = 1 - 0.14 * Math.exp(-end * 9) - 0.02 * Math.sin(u * 9 + ph) * (curl > 0 ? 1 : 0);
    p.setY(i, y * pinch);
    // it is held flat at the cord and lifts towards its free end
    p.setZ(i, p.getZ(i) + amp * u * u * Math.sin(u * 2.4 + ph * 0.3) + tw * (y / W) * u * 2);
  }
  g.translate(L / 2 - HOLE, 0, 0); // turn about the hole
  g.computeVertexNormals();
  return g;
}

export class Pothi {
  private r: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(26, 1, 0.1, 60);
  private book = new THREE.Group();
  private leaves: THREE.Mesh[] = [];
  private bands: THREE.Mesh[] = [];
  /** where the book is now: -1 shut, 0 the first leaf, and so on */
  s = -1;
  /** how far down the screen the title's words reach, 0 to 1: the shut book lies below them */
  low = 0;
  private mx = 0;
  private my = 0;
  private raf = 0;
  private last = 0;
  private portrait = false;
  private maps: THREE.Texture[] = [];
  private onSize = () => this.size();
  private onMove = (e: PointerEvent) => {
    this.mx = (e.clientX / innerWidth) * 2 - 1;
    this.my = 1 - (e.clientY / innerHeight) * 2;
  };
  private px = 0;
  private py = 0;

  constructor(private canvas: HTMLCanvasElement, private texts: LeafText[], private target: () => number, private still: boolean) {
    const r = (this.r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" }));
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.12;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    this.scene.environment = rooms(r).white;
    this.scene.environmentIntensity = 0.62;
    const sun = new THREE.DirectionalLight("#fff0d8", 2.6);
    sun.position.set(-3.5, 5.5, 7);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.radius = 7;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.02;
    Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6, near: 1, far: 22 });
    this.scene.add(sun);
    // the page itself, which only takes the shadows
    const page = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), new THREE.ShadowMaterial({ color: "#5a3420", opacity: 0.24 }));
    page.position.z = -1.05;
    page.receiveShadow = true;
    this.scene.add(page, this.book);

    const tex = (draw: (c: HTMLCanvasElement) => void) => {
      const c = document.createElement("canvas");
      draw(c);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = r.capabilities.getMaxAnisotropy();
      this.maps.push(t);
      return t;
    };
    const edge = new THREE.MeshStandardMaterial({ color: "#8d6533", roughness: 0.9 });
    const leaf = (map: THREE.Texture, rough = 0.62) => {
      const m = new THREE.MeshStandardMaterial({ map, roughness: rough, side: THREE.FrontSide });
      return [edge, edge, edge, edge, m, m];
    };
    const wood = new THREE.MeshStandardMaterial({ color: "#3c140c", roughness: 0.5 });
    const coverTex = tex(drawCover);
    const add = (g: THREE.BufferGeometry, m: THREE.Material[]) => {
      const o = new THREE.Mesh(g, m);
      o.castShadow = o.receiveShadow = true;
      this.leaves.push(o);
      this.book.add(o);
    };
    const front = new THREE.MeshStandardMaterial({ map: coverTex, roughness: 0.38 });
    add(slab(0.05, 1, 0), [wood, wood, wood, wood, front, front]);
    if (canvas.clientWidth / canvas.clientHeight < 0.85) this.texts = texts = texts.map((t) => ({ ...t, lines: t.lines.flatMap(halves), room: 0.255 }));
    texts.forEach((t, i) => add(slab(0.012, i + 2, 0.05), leaf(tex((c) => drawLeaf(c, t, i + 3)))));
    const rest = [0, 1].map((k) => leaf(tex((c) => drawLeaf(c, { ...texts[(k * 2 + 1) % texts.length], folio: undefined }, 40 + k))));
    for (let i = 0; i < 9; i++) add(slab(0.012, i + 20, 0.05), rest[i % 2]);
    add(slab(0.05, 60, 0), [wood, wood, wood, wood, front, front]);

    // the cord: a knot at the hole, and two turns round the shut book
    const cord = new THREE.MeshStandardMaterial({ color: "#b5432c", roughness: 0.85 });
    const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(0.052, 0.021, 90, 10, 2, 3), cord);
    knot.position.z = 0.13;
    knot.castShadow = true;
    const drop = new THREE.CatmullRomCurve3([[0, 0, 0.12], [-0.09, -0.16, 0.16], [-0.05, -0.42, 0.13], [-0.13, -0.78, 0.15]].map((p) => new THREE.Vector3(...(p as [number, number, number]))));
    const tail = new THREE.Mesh(new THREE.TubeGeometry(drop, 40, 0.017, 8), cord);
    tail.castShadow = true;
    const drop2 = new THREE.CatmullRomCurve3([[0, 0, 0.12], [0.07, -0.2, 0.17], [0.03, -0.5, 0.14], [0.06, -0.66, 0.16]].map((p) => new THREE.Vector3(...(p as [number, number, number]))));
    this.book.add(knot, tail, new THREE.Mesh(new THREE.TubeGeometry(drop2, 40, 0.017, 8), cord));
    const y = W / 2 + 0.03, z0 = 0.075, z1 = -0.62;
    for (const bx of [1.35, 1.42, 3.95, 4.02]) {
      const lean = (bx % 1) * 0.05;
      const loop = new THREE.CatmullRomCurve3([[-lean, y, z0], [0, 0, z0 + 0.012], [lean, -y, z0], [lean, -y, z1], [0, 0, z1], [-lean, y, z1]].map((p) => new THREE.Vector3(...(p as [number, number, number]))), true, "catmullrom", 0.12);
      const b = new THREE.Mesh(new THREE.TubeGeometry(loop, 90, 0.02, 8, true), cord);
      b.position.x = bx;
      b.castShadow = true;
      this.bands.push(b);
      this.book.add(b);
    }
    this.s = target();
    this.size();
    addEventListener("resize", this.onSize);
    if (!still) addEventListener("pointermove", this.onMove, { passive: true });
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  private size() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    this.portrait = w / h < 0.85;
    this.r.setPixelRatio(Math.min(devicePixelRatio, w > 1600 ? 1.5 : 2));
    this.r.setSize(w, h, false);
    this.cam.aspect = w / h;
    this.cam.position.set(0, 0, 10);
    this.cam.updateProjectionMatrix();
  }

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    const dt = Math.min(now - this.last, 60);
    this.last = now;
    const box = this.canvas.getBoundingClientRect();
    if (box.bottom < -40 || box.top > innerHeight + 40 || document.hidden) return;
    const to = this.target();
    this.s = this.still ? Math.round(to) : lerp(this.s, to, follow(dt, 110));
    this.px = lerp(this.px, this.mx, follow(dt, 300));
    this.py = lerp(this.py, this.my, follow(dt, 300));
    this.pose(this.s, this.still ? 0 : now / 1000);
    this.r.render(this.scene, this.cam);
  };

  private pose(s: number, t: number) {
    const n = this.texts.length;
    const H = 2 * Math.tan((13 * Math.PI) / 180) * 10; // what the camera sees at z = 0
    const wide = H * this.cam.aspect;
    const p = this.portrait;
    const open = ramp(s, -0.92, -0.1) * (1 - ramp(s, n - 0.35, n + 0.25));
    const shut = 1 - ramp(s, -1, -0.15);
    const size = p ? 0.78 : clamp((wide * 0.93) / L, 0.5, 1.12);
    // shut, it lies at an angle under the title; open, it hangs from the page's left edge
    const gone = ramp(s, n - 0.6, n - 0.05);
    const x0 = p ? -wide * 0.36 : -wide / 2 + wide * 0.052 + 0.05;
    const x1 = p ? -wide * 0.5 : -L * 0.5 * size + HOLE * size + wide * 0.13;
    this.book.scale.setScalar(size * lerp(1, p ? 0.62 : 0.94, shut));
    this.book.position.set(lerp(x0, x1, shut), lerp(p ? H * 0.255 : H * 0.17, p ? -H * Math.max(0.31, this.low - 0.36) : -H * 0.235, shut) + gone * H * 0.5, 0);
    this.book.rotation.set(shut * (-0.52 + this.py * 0.08), shut * (-0.34 + this.px * 0.16) + (1 - shut) * this.px * 0.025, shut * (p ? 0.1 : 0.035) + Math.sin(t * 0.5) * 0.004);
    this.book.position.y += Math.sin(t * 0.8) * 0.03 * shut;

    this.leaves.forEach((m, i) => {
      const k = i - 1; // the front cover is leaf -1
      const u = k - s;
      const last = i === this.leaves.length - 1;
      const sway = Math.sin(t * 0.9 + i * 1.3) * 0.006;
      if (u > 0 || last) {
        // still to come: fanned out above, the back board last of all
        const a = Math.min(u, 13);
        m.rotation.z = open * (0.115 * a + 0.018 * Math.sin(i * 2.1)) + sway * open;
        m.position.set(0, 0, -0.045 * Math.max(u, 0) * lerp(1, 0.9, open));
        m.rotation.y = 0;
      } else {
        // read: it swings down on the cord, a little past, and comes to rest
        const d = clamp(-u);
        const e = d * d * (3 - 2 * d);
        const over = Math.sin(d * Math.PI) * 0.5 * d;
        m.rotation.z = -(Math.PI / 2 - 0.03 * (k % 3) + 0.02) * Math.min(1, e + over * 0.16) + sway * 1.6;
        m.rotation.y = -Math.sin(d * Math.PI) * 0.35;
        m.position.set(p ? -e * 0.72 : 0, 0, 0.02 + 0.022 * (k + 1) + Math.sin(d * Math.PI) * 0.25);
      }
    });
    // the cord round the book slips off its free end
    const off = ramp(s, -0.98, -0.6);
    this.bands.forEach((b, i) => {
      b.visible = off < 0.99;
      b.position.x = [1.35, 1.42, 3.95, 4.02][i] + off * (5.5 - i * 0.3);
      b.rotation.z = off * (i % 2 ? 0.5 : -0.4);
      b.scale.setScalar(1 + off * 0.35);
    });
    this.canvas.style.opacity = String(1 - ramp(s, n - 0.55, n - 0.15));
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    removeEventListener("resize", this.onSize);
    removeEventListener("pointermove", this.onMove);
    this.maps.forEach((m) => m.dispose());
    this.scene.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        for (const m of [o.material].flat()) m.dispose();
      }
    });
    this.r.dispose();
  }
}
