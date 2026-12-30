import * as THREE from "three";
import { loadModel, loadTexture } from "./assets";
import { Backdrop } from "./backdrop";
import { SUTRAS } from "../sutras";
import { Lamps } from "./fire";
import { Drift, Garland, letterSheet } from "./glyphs";
import { Word, loadLeaf } from "./word";
import { rooms } from "./light";
import { Lotus, Phone } from "./lotus";
import { palette } from "./materials";
import { Ash, Trident, SCALE, drumSound } from "./trident";
import { clamp, follow, lerp, ramp, smooth, type Frame } from "./util";
import { TOUR } from "../tour";
import { Milk, Wheel, type Book, type Fonts } from "./wheel";

/*
 * The director. The page is a line of beats (sections marked data-beat); T is
 * where the reader stands on that line, 2 on the third beat, 2.5 half-way to
 * the fourth. Everything on the stage is a function of T, so scrolling back
 * plays it backwards, and any length of text in any language keeps its place.
 */

export type Locale = "en" | "hi" | "ta";
type World = "red" | "white" | "black";

export type StageText = { books: (Book & { tamil?: boolean })[] };
export type StageEvents = {
  onReady?: () => void;
  onFail?: () => void;
  onBook?: (i: number) => void;
  onSutra?: (n: number) => void;
  onWorld?: (w: World) => void;
  onBeat?: (i: number) => void;
  onTour?: (i: number) => void;
};

/** What the camera frames at each beat, and where on the screen it sits. */
type Zone = "word" | "name" | "feel" | "side" | "left" | "wheel" | "wide" | "drum";
type Shot = { at: [number, number, number]; w: number; h: number; az: number; el: number; zone: Zone };

const LOTUS_Y = -3.5;
const SHOTS: Shot[] = [
  /* 0 title    */ { at: [0, -0.52, 0], w: 2.62, h: 1.8, az: 0, el: 0, zone: "word" },
  /* 1 sutra    */ { at: [0, LOTUS_Y + 0.42, 0], w: 1.5, h: 1.75, az: -0.35, el: 0.1, zone: "side" },
  /* 2 original */ { at: [0, LOTUS_Y + 0.34, 0], w: 2.1, h: 1.7, az: -0.22, el: 0.34, zone: "side" },
  /* 3 meaning  */ { at: [0, LOTUS_Y + 0.26, 0], w: 2.35, h: 1.9, az: -0.1, el: 0.66, zone: "side" },
  /* 4 note     */ { at: [0, LOTUS_Y + 0.12, 0], w: 2.55, h: 2.55, az: 0, el: 1.12, zone: "side" },
  /* 5 phone    */ { at: [0, LOTUS_Y + 0.98, 0], w: 1.9, h: 2.2, az: 0, el: 0.1, zone: "side" },
  /* 6 vishnu   */ { at: [0, 1.9, 0], w: 4.0, h: 4.1, az: -0.32, el: 0.035, zone: "side" },
  /* 7 wheel    */ { at: [0, 0.3, 0.45], w: 5.5, h: 2.7, az: 0, el: 0.37, zone: "wheel" },
  /* 8 list     */ { at: [0, 1.4, -1], w: 8, h: 5, az: 0.12, el: 0.16, zone: "wide" },
  /* 9 feelings */ { at: [0, 0.3, 0], w: 1.75, h: 1.6, az: 0.3, el: 0.3, zone: "feel" },
  /* 10 shiva   */ { at: [0, 0.98 * SCALE, 0], w: 1.75 * SCALE, h: 2.05 * SCALE, az: 0.26, el: -0.07, zone: "side" },
  /* 11 drum    */ { at: [0.2 * SCALE, 0.24 * SCALE, 0], w: 0.98 * SCALE, h: 0.86 * SCALE, az: -0.12, el: 0.05, zone: "drum" },
  /* 12 words   */ { at: [0, 1.7, 0], w: 3.5, h: 4.05, az: -0.1, el: 0.05, zone: "left" },
  /* 13 akshara */ { at: [0, 0.72, 0], w: 2.62, h: 1.7, az: 0, el: 0, zone: "name" },
  /* 14 stage   */ { at: [0, -1.2, 0], w: 5, h: 4.4, az: 0, el: 0, zone: "wide" },
  /* 15 launch  */ { at: [0, -3.4, 0], w: 1.45, h: 1.95, az: 0.0, el: 0.02, zone: "side" },
];
const WORD_Y = 1.24; // where the word hangs in the black world
const PHONE2_Y = -3.4;
const RING_AT = new THREE.Vector3();

function zone(z: Zone, mobile: boolean, aspect: number) {
  if (mobile)
    switch (z) {
      case "word": return { x: 0.5, y: 0.29, w: 0.96, h: 0.4 };
      case "name": return { x: 0.5, y: 0.29, w: 0.9, h: 0.4 };
      case "wheel": return { x: 0.5, y: 0.45, w: 1.22, h: 0.4 };
      case "feel": return { x: 0.5, y: 0.19, w: 0.62, h: 0.2 };
      case "wide": return { x: 0.5, y: 0.45, w: 0.86, h: 0.42 };
      case "drum": return { x: 0.5, y: 0.3, w: 0.8, h: 0.4 };
      default: return { x: 0.5, y: 0.285, w: 0.9, h: 0.44 };
    }
  switch (z) {
    case "word": return { x: 0.5, y: 0.355, w: 0.7, h: 0.6 };
    case "name": return { x: 0.5, y: 0.33, w: 0.58, h: 0.5 };
    case "wheel": return { x: 0.5, y: 0.47, w: 0.74, h: 0.5 };
    case "wide": return { x: 0.5, y: 0.52, w: 0.8, h: 0.6 };
    case "left": return { x: 0.29, y: 0.52, w: 0.52, h: 0.88 };
    case "drum": return { x: aspect < 1.5 ? 0.745 : 0.68, y: 0.5, w: 0.5, h: 0.6 };
    default: return { x: 0.71, y: 0.52, w: 0.5, h: 0.84 };
  }
}

export class Stage {
  private renderer: THREE.WebGLRenderer;
  private camera = new THREE.PerspectiveCamera(30, 1, 0.05, 400);
  private back = new Backdrop();
  private scenes: Record<World, THREE.Scene> = { red: new THREE.Scene(), white: new THREE.Scene(), black: new THREE.Scene() };
  private lamps: Record<World, THREE.PointLight>;
  private word?: Word;
  private word2?: Word;
  private lotus?: Lotus;
  private lily?: Lotus;
  private phone?: Phone;
  private phone2?: Phone;
  /** Which page of the app the phone shows, how far through that section the reader is, and how near the camera has come. */
  private tour = 0;
  private tourAt = 0;
  private near5 = 0;
  private night = 0;
  private wheel?: Wheel;
  private milk?: Milk;
  private trident?: Trident;
  private garland = new Garland();
  private hearth?: Lamps;
  private hearthOn = false;
  private dim = false;
  private settled = false;
  private lit = false;
  private picked = -1;
  private drift: Drift;
  private ash: Ash;
  private beats: { el: HTMLElement; a: number; b: number }[] = [];
  private fades: { el: HTMLElement; beat: number; at: number[] | null; last: string }[] = [];
  private T = 0;
  private want = 0;
  private first = true;
  private scrollY = 0;
  private lastY = 0;
  private sv = 0;
  private raf = 0;
  private last = 0;
  private time = 0;
  private W = 1;
  private H = 1;
  private dpr = 1;
  private dprMax = 1;
  private slow = 0;
  private fast = 0;
  private mouse = { x: 0, y: 0.1, sx: 0, sy: 0.1, vx: 0, vy: 0, at: -99 };
  private ray = new THREE.Raycaster();
  private ndc = new THREE.Vector2();
  private world: World | null = null;
  private beat = -1;
  private under = "";
  private mist = document.querySelector<HTMLElement>(".mist");
  private bloomed = 0;
  private lilyBloom = 0;
  private sutra = 0;
  private struckAt = -9;
  private dead = false;
  private still: boolean;
  private mobile = false;
  private sheets: Partial<Record<"dv" | "ta", THREE.Texture>> = {};
  private screens = new Map<string, THREE.Texture>();
  private text: StageText | null = null;
  private fonts: Fonts;
  private v = new THREE.Vector3();
  private v2 = new THREE.Vector3();
  private ro: ResizeObserver;
  private mq: MediaQueryList;
  private entered = 0;

  constructor(private canvas: HTMLCanvasElement, private locale: Locale, text: StageText, private ev: StageEvents) {
    this.text = text;
    this.mq = matchMedia("(prefers-reduced-motion: reduce)");
    this.still = this.mq.matches;
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" }));
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.02;
    r.autoClear = false;
    r.localClippingEnabled = true;
    r.setClearColor(0x000000, 0);
    r.info.autoReset = true;

    const css = getComputedStyle(document.documentElement);
    this.fonts = { sa: css.getPropertyValue("--f-sa") || "serif", ta: css.getPropertyValue("--f-ta") || "serif", la: css.getPropertyValue("--f-la") || "serif" };

    const env = rooms(r);
    const lamp = (c: string) => {
      const l = new THREE.PointLight(c, 0, 14, 1.6);
      return l;
    };
    this.lamps = { red: lamp("#ffd6a0"), white: lamp("#fff0d8"), black: lamp("#cfdcff") };
    for (const w of ["red", "white", "black"] as World[]) {
      this.scenes[w].environment = env[w];
      this.scenes[w].add(this.lamps[w]);
    }
    const sun = (w: World, c: string, k: number, at: [number, number, number]) => {
      const l = new THREE.DirectionalLight(c, k);
      l.position.set(...at);
      this.scenes[w].add(l);
    };
    sun("red", "#fff0d6", 2.1, [-3, 5, 5]);
    sun("red", "#ffb27a", 1.3, [4, -1, -3]);
    sun("white", "#fff6e6", 1.9, [-4, 7, 5]);
    sun("black", "#dbe5ff", 2.3, [5, 5, 3]);
    sun("black", "#8fa6e0", 1.6, [-5, 2, -3]);

    this.drift = new Drift(innerWidth < 760 ? 110 : 240, 2.4, -7.2);
    this.scenes.red.add(this.drift.mesh);
    this.ash = new Ash(innerWidth < 760 ? 260 : 620);
    this.scenes.black.add(this.ash.points, this.garland.mesh, this.garland.fire.mesh);

    this.measure = this.measure.bind(this);
    this.tick = this.tick.bind(this);
    this.ro = new ResizeObserver(this.measure);
    this.ro.observe(document.body);
    addEventListener("resize", this.measure);
    addEventListener("scroll", this.onScroll, { passive: true });
    addEventListener("pointermove", this.onMove, { passive: true });
    addEventListener("pointerdown", this.onDown, { passive: true });
    document.addEventListener("visibilitychange", this.wake);
    this.mq.addEventListener("change", this.onStill);
    this.measure();
    void this.load();
    this.wake();
  }

  /* ---------------------------------------------------------- loading */

  private script() {
    return this.locale === "ta" ? "ta" : "dv";
  }

  private async load() {
    const red = palette("red");
    try {
      const s = this.script();
      const leaf = await loadLeaf(s, this.fine());
      if (this.dead) return;
      const w = (this.word = new Word(0.62, 2.1));
      w.setScript(s);
      w.add(s, leaf);
      this.scenes.red.add(w.group);
      document.documentElement.toggleAttribute("data-gold", true);
      this.ev.onReady?.();

      await document.fonts.ready;
      await this.sheet();
      const [heart, body] = await Promise.all([loadModel("/models/lotus.akm"), loadModel("/models/phone.akm")]);
      if (this.dead) return;
      this.lotus = new Lotus(heart, red);
      this.lotus.group.position.y = LOTUS_Y;
      this.phone = new Phone(body, red);
      // it comes up out of the flower's heart, so nothing of it shows below that
      this.phone.above(LOTUS_Y + 0.1);
      this.scenes.red.add(this.lotus.group, this.phone.group);
      void this.loadScreens();

      const white = palette("white");
      const cakra = await loadModel("/models/cakra.akm");
      if (this.dead) return;
      const CLOTHS = ["#7d1a14", "#23356b", "#b07c1c", "#3f5a2a", "#5b3626", "#a23f22", "#1f5a58", "#6b1f4a", "#8a5a12", "#2d2f5e", "#7a2a1c", "#46602f"];
      this.wheel = new Wheel(cakra, white, CLOTHS);
      this.wheel.onFront = (i) => this.ev.onBook?.(i);
      this.milk = new Milk(innerWidth < 760 ? 512 : 1024);
      this.wheel.onSplash = (x, z) => this.milk?.drop(x, z, this.time, 0.9);
      this.lily = new Lotus(heart, white, false);
      this.lily.group.scale.setScalar(0.62);
      this.scenes.white.add(this.wheel.group, this.milk.mesh, this.lily.group);
      await this.labels();

      const black = palette("black");
      const tri = await loadModel("/models/trisula.akm");
      if (this.dead) return;
      // the word is lit as if by fire, not by the moon
      for (const k of ["gold", "bronze"]) {
        const m = black[k] as THREE.MeshStandardMaterial;
        m.envMap = this.scenes.red.environment;
        m.envMapIntensity = 1;
      }
      this.trident = new Trident(tri, black);
      this.scenes.black.add(this.trident.group);
      const w2 = (this.word2 = new Word(0.42, 2.3));
      w2.setScript(s);
      w2.add(s, leaf);
      w2.group.position.y = WORD_Y;
      this.scenes.black.add(w2.group);
      this.phone2 = new Phone(body, black);
      this.scenes.black.add(this.phone2.group);
      this.applyScreens();
      this.hearth = new Lamps(await loadModel("/models/dipa.akm"), this.scenes.red.environment);
      if (this.dead) return;
      this.hearth.measure();
      document.documentElement.toggleAttribute("data-hearth", true);
      // compile the shaders now, not in the middle of a scroll
      for (const k of ["red", "white", "black"] as World[]) {
        try {
          await this.renderer.compileAsync(this.scenes[k], this.camera);
        } catch {}
      }
      try {
        await this.renderer.compileAsync(this.hearth.scene, this.hearth.camera);
      } catch {}
      // the other pages of the app come last of all
      this.settled = true;
      await this.loadScreens();
    } catch (e) {
      console.error(e);
      if (!this.word) this.ev.onFail?.();
    }
  }

  private async sheet() {
    const s = this.script();
    if (!this.sheets[s]) {
      const f = s === "ta" ? this.fonts.ta : this.fonts.sa;
      try {
        await document.fonts.load(`80px ${f}`, s === "ta" ? "அக்ஷர" : "अक्षर");
      } catch {}
      this.sheets[s] = letterSheet(s, f);
    }
    this.garland.setSheet(this.sheets[s]!);
  }

  private async labels() {
    if (!this.wheel || !this.text) return;
    const s = this.script();
    try {
      await Promise.all([document.fonts.load(`80px ${this.fonts.sa}`, "अ"), document.fonts.load(`80px ${this.fonts.ta}`, "அ"), document.fonts.load(`40px ${this.fonts.la}`, "aṣ")]);
    } catch {}
    this.wheel.setLabels(this.text.books, s, this.text.books.map((b) => !!b.tamil), this.fonts);
  }

  private async loadScreens() {
    const l = this.locale;
    for (const k of ["reader", "today", ...(this.settled ? (["night", "characters"] as const) : [])]) {
      const key = `${k}-${l}`;
      if (!this.screens.has(key))
        try {
          this.screens.set(key, await loadTexture(`/app/${key}.webp`, this.renderer));
        } catch {}
    }
    this.applyScreens();
  }
  private applyScreens() {
    const a = this.screens.get(`reader-${this.locale}`);
    const b = this.screens.get(`today-${this.locale}`);
    if (a) this.phone?.setPages(TOUR.map((k) => this.screens.get(`${k}-${this.locale}`)));
    if (b) this.phone2?.setScreen(b);
  }

  /** A page of the app was asked for by name: go to the part of the scroll where it is shown. */
  turnTo(n: number) {
    const b = this.beats[5];
    if (!b) return;
    if (b.b - b.a < innerHeight * 0.8) {
      this.tour = this.picked = n;
      this.ev.onTour?.(n);
    } else scrollTo({ top: lerp(b.a, b.b, (n + 0.5) / TOUR.length) - innerHeight / 2, behavior: this.still ? "auto" : "smooth" });
    this.wake();
  }

  async setLocale(l: Locale, text: StageText) {
    this.text = text;
    if (l === this.locale) return;
    this.locale = l;
    const s = this.script();
    void this.loadScreens();
    void this.labels();
    void this.sheet();
    if (this.word && !this.word.has(s)) {
      try {
        const leaf = await loadLeaf(s, this.fine());
        this.word?.add(s, leaf);
        this.word2?.add(s, leaf);
      } catch {}
    }
    const now = this.script();
    for (const w of [this.word, this.word2]) if (w?.has(now)) w.setScript(now);
  }
  /** Is the word drawn large enough to need the finer pictures? */
  private fine() {
    return this.H * this.dpr * (this.mobile ? 0.5 : 0.85) > 980;
  }

  /* ---------------------------------------------------------- controls */

  /** Which beat's text is on screen, read by the page for its own controls. */
  get position() {
    return this.T;
  }
  strike() {
    if (this.time - this.struckAt < 0.12) return;
    this.struckAt = this.time;
    this.garland.struck = this.sutra >= SUTRAS.length ? 1 : Math.max(this.garland.struck, this.sutra) + 1;
    if (this.sutra >= SUTRAS.length) this.replay = true;
    this.trident?.strike();
    drumSound(this.garland.struck);
    this.wake();
  }
  private replay = false;
  stepBook(d: number) {
    this.wheel?.step(d);
  }
  showBook(i: number) {
    this.wheel?.show(i);
  }
  dragStart() {
    if (this.wheel) {
      this.wheel.dragging = true;
      this.wheel.vel = 0;
    }
  }
  drag(dx: number, dt: number) {
    if (!this.wheel) return;
    const k = -dx / Math.max(260, this.W * 0.22);
    this.wheel.turn += k;
    this.wheel.vel = lerp(this.wheel.vel, k / Math.max(0.008, dt), 0.4);
  }
  dragEnd() {
    this.wheel?.release();
  }
  /** A feeling was chosen: the lily on the milk opens afresh, and rings spread. */
  feel() {
    this.lilyBloom = 1.1;
    this.milk?.drop(0, 0, this.time, 1.6);
  }

  /* ---------------------------------------------------------- input */

  private onScroll = () => {
    this.scrollY = scrollY;
    this.wake();
  };
  private onMove = (e: PointerEvent) => {
    this.mouse.x = (e.clientX / this.W) * 2 - 1;
    this.mouse.y = 1 - (e.clientY / this.H) * 2;
    this.mouse.at = this.time;
  };
  private onDown = (e: PointerEvent) => {
    this.onMove(e);
    this.mouse.sx = this.mouse.x;
    this.mouse.sy = this.mouse.y;
    const t = e.target as HTMLElement | null;
    if (t?.closest("a,button,input,summary,[data-drag]")) return;
    if (this.still) return;
    const f = this.frame(0);
    if (this.T < 0.6) this.word?.tap(f);
    else if (this.T > 12.6 && this.T < 13.6) this.word2?.tap(f);
    else if (this.T > 10.55 && this.T < 11.6 && this.trident) {
      this.v.copy(this.trident.heart).project(this.camera);
      if (Math.hypot((this.v.x - f.px) * f.aspect, this.v.y - f.py) < 0.5) this.strike();
    }
  };
  private onStill = () => {
    this.still = this.mq.matches;
    this.wake();
  };

  /* ---------------------------------------------------------- layout */

  private measure() {
    if (this.dead) return;
    this.W = this.canvas.clientWidth || innerWidth;
    this.H = this.canvas.clientHeight || innerHeight;
    this.mobile = this.W / this.H < 0.86 || this.W < 760;
    const cap = this.mobile ? 2 : Math.min(2, Math.sqrt(4.6e6 / (this.W * this.H)));
    const d = Math.min(devicePixelRatio || 1, cap);
    if (Math.abs(d - this.dprMax) > 0.01) {
      this.dprMax = d;
      this.dpr = d;
    }
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(this.W, this.H, false);
    this.scrollY = scrollY;
    const vh = innerHeight;
    // a pinned panel that is taller than the window (small phone, large text)
    // is let go, so that all of it can be reached by scrolling
    for (const el of document.querySelectorAll<HTMLElement>("[data-hold]")) {
      el.classList.remove("loose");
      const panel = el.firstElementChild;
      const first = panel?.firstElementChild;
      if (panel && first && first.getBoundingClientRect().top - panel.getBoundingClientRect().top < 56) el.classList.add("loose");
    }
    this.beats = Array.from(document.querySelectorAll<HTMLElement>("[data-beat]")).map((el) => {
      const r = el.getBoundingClientRect();
      const top = r.top + scrollY;
      // data-lead: the beat is reached at the section's start, and the rest of
      // its height is the road to the next one (the drum plays along it)
      if (el.dataset.lead !== undefined) return { el, a: top + vh / 2, b: top + vh / 2 };
      const c = top + r.height / 2;
      if (el.dataset.hold !== undefined) return { el, a: top + vh / 2, b: top + r.height - vh / 2 };
      // a beat taller than the window holds its place while it is read
      const slack = Math.max(0, (r.height - vh) / 2 + (r.height > vh * 1.15 ? vh * 0.18 : 0));
      return { el, a: c - slack, b: c + slack };
    });
    this.hearth?.measure();
    const order = this.beats.map((x) => x.el);
    this.fades = Array.from(document.querySelectorAll<HTMLElement>("[data-fade]")).map((el) => {
      const at = el.dataset.fade?.includes(",") ? el.dataset.fade.split(",").map(Number) : null;
      return { el, beat: order.indexOf(el.closest<HTMLElement>("[data-beat]")!), at, last: "" };
    });
    this.wake();
  }

  /** Keyboard focus moved to something: bring its beat to rest, so that it is not half faded. */
  reveal(el: Element) {
    const b = this.beats.find((x) => x.el.contains(el));
    if (!b || b.el.dataset.lead !== undefined) return;
    const c = scrollY + innerHeight / 2;
    if (c < b.a - 40 || c > b.b + 40) scrollTo({ top: clamp(c, b.a, b.b) - innerHeight / 2 });
  }

  private at(y: number) {
    const c = y + innerHeight / 2;
    const b = this.beats;
    if (!b.length) return 0;
    if (c <= b[0].b) return 0;
    for (let i = 0; i < b.length; i++) {
      if (c <= b[i].b) return c >= b[i].a ? i : i - 1 + clamp((c - b[i - 1].b) / Math.max(1, b[i].a - b[i - 1].b));
    }
    return b.length - 1;
  }

  /* ---------------------------------------------------------- the loop */

  private wake = () => {
    if (this.dead || document.hidden || this.raf) return;
    this.last = 0;
    this.raf = requestAnimationFrame(this.tick);
  };

  private frame(dt: number): Frame {
    return {
      T: this.T, time: this.time, dt, px: this.mouse.sx, py: this.mouse.sy, pvx: this.mouse.vx, pvy: this.mouse.vy, sv: this.sv,
      aspect: this.W / this.H, mobile: this.mobile, still: this.still, camera: this.camera, ray: this.ray, held: this.time - this.mouse.at < 5,
    };
  }

  private shoot(T: number, f: Frame) {
    const i = Math.min(SHOTS.length - 1, Math.floor(T));
    const j = Math.min(SHOTS.length - 1, i + 1);
    // at the drum the camera stays for all fourteen strokes, then walks on
    const raw = i === 11 ? clamp((T - 11.52) / 0.48) : T - i;
    const k = lerp(raw, smooth(raw), 0.75);
    const a = SHOTS[i];
    const b = SHOTS[j];
    const fov = (30 * Math.PI) / 180;
    const fit = (s: Shot) => {
      const z = zone(s.zone, this.mobile, f.aspect);
      return { z, hv: Math.max(s.h / z.h, s.w / (z.w * f.aspect)) };
    };
    const fa = fit(a);
    const fb = fit(b);
    let hv = Math.exp(lerp(Math.log(fa.hv), Math.log(fb.hv), k));
    this.v.set(lerp(a.at[0], b.at[0], k), lerp(a.at[1], b.at[1], k), lerp(a.at[2], b.at[2], k));
    let az = lerp(a.az, b.az, k);
    // a tall screen looks down on the wheel from higher up, to fill its height
    const lift = (s: Shot) => s.el + (this.mobile && s.zone === "wheel" ? 0.1 : 0);
    let el = lerp(lift(a), lift(b), k);
    let x = lerp(fa.z.x, fb.z.x, k);
    let y = lerp(fa.z.y, fb.z.y, k);

    // the phone, first on its flower, then near enough to read
    let hv5 = fa.hv;
    let y5 = fa.z.y;
    if (i === 5) {
      const q = this.near5;
      const close = this.mobile ? Math.max(0.985 / f.aspect, 2.09) : Math.max(1.5 / 0.84, 0.95 / (0.44 * f.aspect));
      hv5 = Math.exp(lerp(Math.log(fa.hv), Math.log(close), q));
      y5 = lerp(fa.z.y, this.mobile ? 0.088 + 0.73 / close : 0.53, q);
      if (T === 5) {
        hv = hv5;
        y = y5;
        el = lerp(a.el, 0.02, q);
      }
    }
    // out of the red world: through the phone's own page, where it is empty
    if (T > 5 && T < 5.5) {
      const p = ramp(T, 5.06, 5.46);
      hv = Math.exp(lerp(Math.log(hv5), Math.log(0.5), p));
      this.v.set(0, LOTUS_Y + lerp(0.98, 0.66, p), lerp(0, 0.2, p));
      az = 0;
      el = lerp(lerp(a.el, 0.02, this.near5), 0, p);
      x = lerp(fa.z.x, 0.5, p);
      y = lerp(y5, 0.5, p);
    } else if (T >= 5.5 && T < 6) {
      const p = ramp(T, 5.5, 6);
      hv = fb.hv * lerp(1.35, 1, p);
      this.v.set(...b.at);
      az = lerp(-0.75, b.az, p);
      el = b.el;
      x = fb.z.x;
      y = fb.z.y;
    } else if (T >= 9 && T < 9.36) {
      hv = fa.hv * lerp(1, 1.12, ramp(T, 9, 9.36));
      this.v.set(...a.at);
      az = a.az;
      el = a.el;
      x = fa.z.x;
      y = fa.z.y;
    } else if (T >= 9.36 && T < 10) {
      const p = ramp(T, 9.36, 10);
      hv = fb.hv * lerp(1.3, 1, p);
      this.v.set(b.at[0], b.at[1] - 0.5 * (1 - p), b.at[2]);
      az = lerp(0.75, b.az, p);
      el = lerp(-0.16, b.el, p);
      x = fb.z.x;
      y = fb.z.y;
    }

    if (!this.still) {
      az += f.px * 0.075;
      el += -f.py * 0.035 + 0.004 * Math.sin(f.time * 0.4);
    }
    const r = hv / 2 / Math.tan(fov / 2);
    this.camera.position.set(this.v.x + Math.sin(az) * Math.cos(el) * r, this.v.y + Math.sin(el) * r, this.v.z + Math.cos(az) * Math.cos(el) * r);
    if (T >= 5.5 && T < 9.36) this.camera.position.y = Math.max(0.22, this.camera.position.y);
    this.camera.lookAt(this.v);
    this.camera.aspect = f.aspect;
    this.camera.near = Math.max(0.02, r * 0.02);
    this.camera.setViewOffset(this.W, this.H, (0.5 - x) * this.W, (0.5 - y) * this.H, this.W, this.H);
    this.camera.updateMatrixWorld(true);
    this.back.u.uCentre.value.set(x, 1 - y);
  }

  private tick(now: number) {
    this.raf = 0;
    if (this.dead || document.hidden) return;
    const ms = this.last ? now - this.last : 16.7;
    this.last = now;
    const dt = Math.min(ms, 64) / 1000;
    this.time += dt;
    this.adapt(ms);

    // where are we
    this.scrollY = scrollY;
    this.want = this.at(this.scrollY);
    if (this.still) this.want = Math.round(this.want);
    if (this.first || this.still || Math.abs(this.want - this.T) > 2.6) {
      this.T = this.want; // a jump, not a journey
      this.first = false;
    } else this.T += (this.want - this.T) * follow(ms, 130);
    if (Math.abs(this.want - this.T) < 0.0004) this.T = this.want;
    const T = this.T;
    // the phone's own section: which page, and how near
    const five = this.beats[5];
    if (five) {
      const span = five.b - five.a;
      const long = span > innerHeight * 0.8;
      this.tourAt = long ? clamp((this.scrollY + innerHeight / 2 - five.a) / span) : this.want >= 5 ? 1 : 0;
      const n = long ? Math.min(TOUR.length - 1, Math.floor(this.tourAt * TOUR.length)) : Math.max(0, this.picked);
      if (n !== this.tour) {
        this.tour = n;
        this.ev.onTour?.(n);
      }
      const near = this.want < 4.98 ? 0 : long && !this.still ? ramp(this.tourAt, 0.015, 0.16) : 1;
      this.near5 = this.still || Math.abs(this.want - 5) > 1.5 ? near : this.near5 + (near - this.near5) * follow(ms, 170);
      const dark = TOUR[this.tour] === "night" && T > 4.7 && T < 5.3 ? 1 : 0;
      this.night += (dark - this.night) * (this.still ? 1 : follow(ms, 300));
    }
    const v = (this.scrollY - this.lastY) / this.H / Math.max(dt, 0.004);
    this.lastY = this.scrollY;
    this.sv += (clamp(v, -8, 8) - this.sv) * follow(ms, 90);

    const m = this.mouse;
    const e = follow(ms, 110);
    const px = m.sx;
    const py = m.sy;
    m.sx += (m.x - m.sx) * e;
    m.sy += (m.y - m.sy) * e;
    m.vx = (m.sx - px) / dt;
    m.vy = (m.sy - py) / dt;

    const world: World = T < 5.5 ? "red" : T < 9.36 ? "white" : "black";
    const f = this.frame(dt);
    this.shoot(T, f);
    this.ndc.set(m.sx, m.sy);
    this.ray.setFromCamera(this.ndc, this.camera);
    this.pose(T, world, f);
    this.draw(T, world);
    this.dom(T, world);
    this.raf = requestAnimationFrame(this.tick);
  }

  private pose(T: number, world: World, f: Frame) {
    // the pointer carries a light a little in front of whatever is on stage
    const lamp = this.lamps[world];
    this.v2.copy(this.ray.ray.direction).multiplyScalar(this.camera.position.distanceTo(this.v) * 0.72).add(this.camera.position);
    lamp.position.lerp(this.v2, this.still ? 1 : follow(f.dt * 1000, 120));
    lamp.intensity = this.still ? 0 : world === "white" ? 2 : 7;
    this.entered = Math.min(1, this.entered + f.dt * 0.7);

    // the four lamps in their niches
    this.hearthOn = !!this.hearth && T > 13.05 && this.hearth.update(f, clamp((T - 13.5) / 0.5) + (T > 13.05 ? 0.001 : 0), this.W, this.H, this.scrollY);

    if (world === "red") {
      if (this.drift.mesh.parent !== this.scenes.red) this.scenes.red.add(this.drift.mesh);
      if (this.word) {
        this.word.group.position.y = ramp(T, 0.25, 1) * 0.6;
        this.word.group.visible = T < 1.6;
        if (this.word.group.visible) this.word.update(f, 1 - ramp(T, 0.12, 0.44));
      }
      this.drift.update(f, ramp(T, 0.45, 0.95) * (0.9 - 0.45 * ramp(T, 1, 2)) * (1 - ramp(T, 5.1, 5.35)), this.mobile ? 0 : ramp(T, 0.4, 0.9));
      if (this.lotus) {
        const goal = clamp(T - 1, 0, 3) * 1.18 + ramp(T, 3.6, 4.3) * 0.5;
        this.bloomed = this.still ? goal : this.bloomed + (goal - this.bloomed) * follow(f.dt * 1000, 260);
        const g = this.lotus.group;
        g.visible = T > 0.15;
        g.rotation.y = this.still ? 0 : Math.sin(f.time * 0.12) * 0.12 + (T - 1) * 0.16;
        g.position.y = LOTUS_Y - ramp(T, 4.35, 5) * 0.34;
        if (g.visible) this.lotus.update(f, this.bloomed, clamp(this.bloomed / 3.1), ramp(T, 3.4, 4.8), ramp(T, 4.15, 4.75));
      }
      if (this.phone) {
        const u = ramp(T, 4.3, 4.94);
        const g = this.phone.group;
        g.visible = u > 0.002;
        const push = ramp(T, 5.08, 5.47);
        g.position.set(0, LOTUS_Y + lerp(-0.42, 0.98, u), 0);
        g.scale.setScalar(lerp(0.5, 1, u));
        const idle = this.still ? 0 : 1 - push;
        this.phone.turnTo(this.tour, f.dt * 1000, this.still);
        const q = this.near5; // near, it turns its face to the reader and sways less
        g.rotation.set((lerp(-0.05, -0.015, q) + f.py * lerp(0.1, 0.05, q) * idle) * (1 - push), (lerp(-0.26, -0.13, q) + this.phone.kick * 0.09 + (1 - u) * 2.4 + f.px * lerp(0.24, 0.12, q) * idle) * (1 - push), 0.012 * Math.sin(f.time * 0.7) * idle * (1 - 0.6 * q));
      }
    } else if (world === "white") {
      const lie = ramp(T, 6.28, 6.86);
      const sink = ramp(T, 7.34, 7.86);
      this.wheel?.update(f, lie, ramp(T, 6.62, 6.96), sink, -(T - 5.5) * 1.7);
      if (this.lily) {
        const up = ramp(T, 8.12, 8.66);
        this.lily.group.visible = up > 0.001;
        this.lilyBloom = Math.max(0, this.lilyBloom - f.dt * 0.75);
        const dip = smooth(clamp(this.lilyBloom));
        this.lily.group.position.y = lerp(-0.7, 0.03, up) + (this.still ? 0 : Math.sin(f.time * 0.9) * 0.012);
        this.lily.group.rotation.set(this.still ? 0 : Math.sin(f.time * 0.6) * 0.025, this.still ? 0 : f.time * 0.05, this.still ? 0 : Math.cos(f.time * 0.5) * 0.025);
        if (this.lily.group.visible) this.lily.update(f, 3.9 * (0.3 + 0.7 * up) * (1 - dip * 0.55), 1, 0.4 + dip * 0.6);
      }
      this.milk?.update(f);
    } else {
      const rise = ramp(T, 9.3, 9.86);
      const gather = ramp(T, 12.3, 12.95);
      const gone = ramp(T, 12.28, 12.8);
      if (this.trident) {
        const g = this.trident.group;
        g.visible = gone < 0.999;
        g.position.y = lerp(-0.9, 0, rise) - gone * 3.9;
        g.rotation.y = this.still ? 0 : Math.sin(f.time * 0.21) * 0.05 + (T - 10) * 0.05;
        this.trident.update(f);
        const by = Math.floor(clamp((T - 11.03) / 0.53) * SUTRAS.length + 0.001);
        if (T < 10.6) {
          this.garland.struck = 0;
          this.replay = false;
        }
        if (this.replay && T > 11.6) this.replay = false;
        const n = this.replay ? this.garland.struck : Math.max(by, this.garland.struck);
        if (n !== this.sutra) {
          // the scroll plays the drum too, silently
          if (n > this.sutra && this.time - this.struckAt > 0.25) this.trident.strike(0.55);
          this.sutra = n;
          this.ev.onSutra?.(n);
        }
        this.garland.update(f, n, this.trident.heart, gather, this.v2.set(0, 0.72, 0), RING_AT.set(0, 1.98 - gone * 1.2, 0), ramp(T, 10.6, 11) * (1 - ramp(T, 11.4, 12)));
      }
      const dawn = ramp(T, 14.25, 14.8);
      if (dawn > 0 && this.drift.mesh.parent !== this.scenes.black) this.scenes.black.add(this.drift.mesh);
      this.drift.update(f, dawn * 0.55, this.mobile ? 0 : 1);
      this.ash.update(f, rise * (1 - ramp(T, 13.05, 13.5)), this.dpr);
      if (this.word2) {
        const come = ramp(T, 12.5, 12.84);
        const g = this.word2.group;
        g.visible = come > 0.002 && T < 13.5;
        g.position.y = WORD_Y + clamp((T - 12.99) / 0.5) * 4.8;
        g.scale.setScalar(lerp(0.86, 1, come));
        g.position.z = lerp(-1.4, 0, come);
        if (g.visible) this.word2.update(f, 1 - ramp(T, 13.4, 14), ramp(T, 12.5, 12.9));
      }
      if (this.phone2) {
        const u = ramp(T, 14.02, 14.62);
        const g = this.phone2.group;
        g.visible = u > 0.002;
        g.position.set(0, PHONE2_Y - (1 - u) * 1.3, 0);
        g.rotation.set(-0.04 + (this.still ? 0 : f.py * 0.12), -0.34 + (1 - u) * 1.6 + (this.still ? 0 : f.px * 0.3), 0.02);
      }
    }
  }

  private draw(T: number, world: World) {
    const r = this.renderer;
    const b = this.back;
    b.u.uWorld.value = world === "red" ? 0 : world === "white" ? 1 : 2;
    b.u.uTime.value = this.still ? 0 : this.time;
    b.u.uAspect.value = this.W / this.H;
    b.u.uPointer.value.set(this.mouse.sx, this.mouse.sy);
    b.u.uDawn.value = this.mobile ? ramp(T, 12.95, 13.75) : ramp(T, 12.55, 13.85);
    // the moon goes out as the ring of fire comes up, and leaves its place to the words
    b.u.uMoon.value = ramp(T, 9.36, 9.7) * (1 - ramp(T, 11.6, 11.92));
    b.u.uMandala.value = world === "red" ? 1 - 0.62 * ramp(T, 0.5, 1.2) : 1 - 0.7 * ramp(T, 13.35, 13.9) + 0.45 * ramp(T, 14.5, 14.9);
    b.u.uQuiet.value.set(
      this.mobile ? 0 : Math.max(ramp(T, 0.55, 0.9) * (1 - ramp(T, 13.5, 14)), ramp(T, 14.5, 14.9)),
      this.mobile ? 1 : 1 - ramp(T, 0.55, 0.9),
    );
    b.u.uDrawn.value = world === "red" ? this.entered : ramp(T, 12.75, 13.7);
    b.u.uPx.value = 1 / (this.H * this.dpr);
    b.u.uNiches.value = this.hearthOn ? this.hearth!.count : 0;
    const dusk = world === "red" ? this.night * 1.35 : this.hearth ? this.hearth.dusk * (1 - ramp(T, 14.55, 15)) : 0;
    b.u.uDusk.value = dusk;
    if (dusk > 0.5 !== this.dim) document.documentElement.toggleAttribute("data-dusk", (this.dim = dusk > 0.5));
    if (this.hearthOn)
      for (let i = 0; i < this.hearth!.count; i++) {
        b.u.uNiche.value[i].copy(this.hearth!.niche[i]);
        b.u.uFlame.value[i].copy(this.hearth!.flame[i]);
      }
    // the lamp that plays on the word lights the wall about it as well
    const w = world === "red" ? this.word : world === "black" ? this.word2 : undefined;
    if (w?.group.visible) {
      this.v2.copy(w.lamp).setZ(0).applyMatrix4(w.group.matrixWorld);
      this.v2.y -= 0.52;
      this.v2.project(this.camera);
      b.u.uLamp.value.set((this.v2.x * this.W) / this.H / 2, this.v2.y / 2, Math.min(1, w.power / 2));
    } else b.u.uLamp.value.set(-0.4, 0.45, 0);
    // where the milk ends and the sky begins, on the screen
    if (world === "white") {
      this.v2.copy(this.camera.position);
      this.camera.getWorldDirection(this.v);
      this.v.y = 0;
      this.v2.addScaledVector(this.v.normalize(), 160); // the sheet of milk is 320 across
      this.v2.y = 0;
      this.v2.project(this.camera);
      b.u.uHorizon.value = clamp(this.v2.y * 0.5 + 0.5, 0, 1);
    }
    r.toneMappingExposure = world === "black" ? 1.02 * lerp(0.0, 1, ramp(T, 9.34, 9.56)) + 0.0001 : world === "white" ? 1.08 : 1.02;
    r.setRenderTarget(null);
    r.clear();
    r.render(b.scene, b.cam);
    if (!this.lit) document.documentElement.toggleAttribute("data-lit", (this.lit = true)); // the page may stop standing in for the wall
    r.clearDepth();
    r.render(this.scenes[world], this.camera);
    if (this.hearthOn && ramp(T, 13.2, 13.7) > 0) {
      r.clearDepth();
      r.render(this.hearth!.scene, this.hearth!.camera);
    }

    // the two crossings between worlds
    const white = T < 5.5 ? ramp(T, 5.4, 5.495) : 1 - ramp(T, 5.505, 5.62);
    const ink = T >= 9.06 && T < 9.36 ? (T - 9.06) / 0.29 : 0;
    if ((world !== "black" && white > 0.002 && T < 6) || ink > 0) {
      const c = b.veil;
      c.uInk.value = ink > 0 ? 1 : 0;
      c.uCover.value = ink > 0 ? clamp(ink) : white;
      c.uDrop.value = clamp((T - 5.44) / 0.2);
      if (ink > 0) c.uColor.value.set(0.045, 0.041, 0.04);
      else c.uColor.value.set(0.985, 0.97, 0.94);
      r.render(b.veilScene, b.cam);
    }
  }

  private dom(T: number, world: World) {
    // text arrives and leaves with the scroll itself
    const c = this.scrollY + innerHeight / 2;
    const vh = innerHeight;
    let shown = 0;
    let front: HTMLElement | null = null;
    let crossing = false;
    for (const x of this.fades) {
      let o: number;
      if (x.at) o = ramp(T, x.at[0], x.at[1]) * (1 - ramp(T, x.at[2], x.at[3]));
      else {
        const b = this.beats[x.beat];
        if (!b) continue;
        const d = Math.abs(c - clamp(c, b.a, b.b)) / vh;
        o = 1 - smooth(clamp((d - 0.18) / 0.2));
      }
      if (o > shown) {
        shown = o;
        front = x.el;
      }
      if (o > 0.03 && this.W >= 760 && !crossing && !x.el.closest("[data-hold]")) {
        const top = x.el.firstElementChild?.getBoundingClientRect().top ?? 99;
        const foot = x.el.lastElementChild?.getBoundingClientRect().bottom ?? 0;
        crossing = top < 84 && foot > 8;
      }
      const v = o.toFixed(3);
      if (v !== x.last) {
        x.last = v;
        x.el.style.opacity = v;
        x.el.style.pointerEvents = o < 0.25 ? "none" : ""; // still reachable by keyboard, which scrolls it into view
      }
    }
    // phones only: the scene sinks into the page's colour where the words are
    if (this.mist && this.mobile) {
      const at = Math.round(T);
      this.mist.style.opacity = at === 7 || at === 8 || at === 14 ? "0" : shown.toFixed(3);
      // it begins just above the first line, however long the text is in this language
      const first = front?.firstElementChild;
      if (first) this.mist.style.setProperty("--at", `${Math.round(clamp(first.getBoundingClientRect().top, vh * 0.05, vh * (at === 5 ? 0.84 : 0.6)))}px`);
    }
    const tone: World = T < 5.42 ? "red" : T < 9.3 ? "white" : T < 13.45 ? "black" : "red";
    if (tone !== this.world) {
      this.world = tone;
      this.ev.onWorld?.(tone);
    }
    const beat = Math.round(this.want);
    // text on its way out, or the trident reaching up, goes under the header, not through it
    const under = crossing || (T > 10.12 && T < 11.95) ? "1" : "";
    if (under !== this.under) {
      this.under = under;
      document.documentElement.toggleAttribute("data-under", !!under);
    }
    if (beat !== this.beat) {
      this.beat = beat;
      document.documentElement.toggleAttribute("data-own", beat === 0 || beat === this.beats.length - 1);
      this.ev.onBeat?.(beat);
    }
    void world;
  }

  /** Trade sharpness for smoothness when a device cannot keep up. */
  private adapt(ms: number) {
    if (ms > 200) return;
    if (ms > 24) this.slow++;
    else if (ms < 13) this.fast++;
    if (this.slow > 40) {
      this.slow = this.fast = 0;
      if (this.dpr > 0.9) this.resizeTo(Math.max(0.9, this.dpr * 0.84));
    } else if (this.fast > 900) {
      this.slow = this.fast = 0;
      if (this.dpr < this.dprMax) this.resizeTo(Math.min(this.dprMax, this.dpr * 1.12));
    }
  }
  private resizeTo(d: number) {
    this.dpr = d;
    this.renderer.setPixelRatio(d);
    this.renderer.setSize(this.W, this.H, false);
  }

  dispose() {
    this.dead = true;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    document.documentElement.removeAttribute("data-hearth");
    document.documentElement.removeAttribute("data-dusk");
    removeEventListener("resize", this.measure);
    removeEventListener("scroll", this.onScroll);
    removeEventListener("pointermove", this.onMove);
    removeEventListener("pointerdown", this.onDown);
    document.removeEventListener("visibilitychange", this.wake);
    this.mq.removeEventListener("change", this.onStill);
    this.renderer.dispose();
  }
}

