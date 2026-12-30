import { DOTS, RINGS } from "@/components/Alpana";
import { SITE_URL } from "@/lib/site";
import { inScript, type Verse } from "@/lib/verses";
import type { Locale } from "@/lib/copy";

/*
 * A verse as a picture to send: the red ochre wall, the rice-paste drawing on
 * it, the verse in the reader's own script and what it says. Drawn here in the
 * browser, so nothing is sent anywhere until the reader sends it.
 */

export const W = 1080;
export const H = 1350;
const TAU = Math.PI * 2;

/** Words into lines no wider than w, and as even as they can be made. */
function wrap(x: CanvasRenderingContext2D, s: string, w: number) {
  const words = s.split(" ");
  const fill = (max: number) => {
    const out: string[] = [];
    let line = "";
    for (const k of words) {
      const next = line ? `${line} ${k}` : k;
      if (line && x.measureText(next).width > max) {
        out.push(line);
        line = k;
      } else line = next;
    }
    return [...out, line];
  };
  let best = fill(w);
  for (let m = w - 12; m > w * 0.45; m -= 12) {
    const t = fill(m);
    if (t.length > best.length || t.some((l) => x.measureText(l).width > m)) break;
    best = t;
  }
  return best;
}

let wall: Promise<HTMLImageElement> | null = null;
const plaster = () =>
  (wall ??= new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = no;
    i.src = "/textures/plaster.webp";
  }));

export async function drawCard(c: HTMLCanvasElement, v: Verse, ref: string, l: Locale) {
  const css = getComputedStyle(document.documentElement);
  const f = (n: string) => css.getPropertyValue(n).trim();
  const sa = l === "ta" ? `${f("--font-ta")}, ${f("--font-sa")}` : f("--font-sa");
  const say = l === "ta" ? `${f("--font-sa")}, ${f("--font-ta")}` : l === "hi" ? f("--font-hi") : f("--font-sa");
  const ui = `${f("--font-ui")}, ${f("--font-ui-hi")}, ${f("--font-ui-ta")}, sans-serif`;
  const verse = inScript(v, l).split("\n");
  await Promise.all([document.fonts.load(`40px ${sa}`, verse[0]), document.fonts.load(`40px ${say}`, v[l]), document.fonts.load(`500 26px ${ui}`, ref)]).catch(() => {});

  c.width = W;
  c.height = H;
  const x = c.getContext("2d")!;
  x.fillStyle = "#83482d";
  x.fillRect(0, 0, W, H);
  try {
    const p = x.createPattern(await plaster(), "repeat")!;
    x.globalCompositeOperation = "soft-light";
    x.fillStyle = p;
    x.fillRect(0, 0, W, H);
  } catch {}
  x.globalCompositeOperation = "source-over";
  // the lamp is up on the right, and the corners fall away from it
  let g = x.createRadialGradient(W * 0.62, H * 0.12, 60, W * 0.62, H * 0.12, 980);
  g.addColorStop(0, "rgba(222,146,92,0.55)");
  g.addColorStop(1, "rgba(222,146,92,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
  g = x.createRadialGradient(W / 2, H * 0.42, 420, W / 2, H * 0.42, 1050);
  g.addColorStop(0, "rgba(40,16,8,0)");
  g.addColorStop(1, "rgba(40,16,8,0.62)");
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);

  // rice paste
  x.save();
  x.translate(W / 2, 96);
  x.scale(1.62, 1.62);
  x.strokeStyle = x.fillStyle = "#f6e6cc";
  x.lineCap = "round";
  x.lineWidth = 2.5;
  RINGS.forEach((d, i) => {
    x.globalAlpha = 0.34 - i * 0.026;
    x.stroke(new Path2D(d));
  });
  DOTS.forEach(([n, r, s]) => {
    x.globalAlpha = 0.24;
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * TAU;
      x.beginPath();
      x.arc(r * Math.cos(a), r * Math.sin(a), s, 0, TAU);
      x.fill();
    }
  });
  x.restore();

  // the words: as large as they can be and still leave the wall room
  x.textAlign = "center";
  x.textBaseline = "alphabetic";
  const wide = W - 150;
  type Block = { lines: string[]; size: number; lead: number; font: string; ink: string };
  // each half of the verse stays on one line when it can be read at that size
  x.font = `400 100px ${sa}`;
  const whole = Math.floor((wide / Math.max(...verse.map((s) => x.measureText(s).width))) * 100);
  const set = (k: number): Block[] => {
    const one = whole >= 44;
    let a = one ? Math.min(whole, 66) : Math.round((l === "ta" ? 45 : 54) * k);
    // Sanskrit has words as long as a line: the longest one still has to fit
    x.font = `400 ${a}px ${sa}`;
    const longest = Math.max(...verse.flatMap((s) => s.split(" ")).map((s) => x.measureText(s).width));
    if (longest > wide) a = Math.floor((a * wide) / longest);
    const b = Math.round((l === "en" ? 42 : l === "hi" ? 42 : 35) * k);
    x.font = `400 ${a}px ${sa}`;
    const says = one ? verse : verse.flatMap((s) => wrap(x, s, wide));
    x.font = `400 ${b}px ${say}`;
    const means = v[l].split("\n").flatMap((s) => wrap(x, s, wide - 60));
    return [
      { lines: says, size: a, lead: a * (l === "ta" ? 1.62 : 1.6), font: `400 ${a}px ${sa}`, ink: "#ffd992" },
      { lines: means, size: b, lead: b * (l === "en" ? 1.42 : 1.6), font: `400 ${b}px ${say}`, ink: "#fff3df" },
    ];
  };
  const room = H - 330;
  const gap = 88;
  let k = 1.24;
  let blocks = set(k);
  const tall = () => blocks.reduce((s, b) => s + b.lines.length * b.lead, gap);
  while (tall() > room - 190 && k > 0.6) blocks = set((k -= 0.04));
  let y = 150 + (room - tall()) / 2;
  x.shadowColor = "rgba(38,14,6,0.55)";
  x.shadowBlur = 14;
  x.shadowOffsetY = 2;
  blocks.forEach((b, n) => {
    x.font = b.font;
    x.fillStyle = b.ink;
    for (const s of b.lines) {
      x.fillText(s, W / 2, y + b.size * 0.98);
      y += b.lead;
    }
    if (n) return;
    // a lamp's width of thread between the two
    x.save();
    x.shadowBlur = 0;
    x.strokeStyle = x.fillStyle = "#f1c27a";
    x.globalAlpha = 0.85;
    x.lineWidth = 2;
    const m = y + gap / 2 - 4;
    for (const s of [-1, 1]) {
      x.beginPath();
      x.moveTo(W / 2 + s * 22, m);
      x.lineTo(W / 2 + s * 120, m);
      x.stroke();
    }
    x.beginPath();
    x.arc(W / 2, m, 6, 0, TAU);
    x.fill();
    x.restore();
    y += gap;
  });

  x.shadowBlur = 8;
  x.fillStyle = "#fff3df";
  x.font = `500 28px ${ui}`;
  x.fillText(ref, W / 2, y + 62);
  x.shadowBlur = 0;
  x.font = `400 46px ${sa}`;
  x.fillStyle = "#ffd992";
  x.fillText(l === "ta" ? "அக்ஷர" : "अक्षर", W / 2, H - 104);
  x.globalAlpha = 0.86;
  x.fillStyle = "#fff3df";
  x.font = `400 25px ${ui}`;
  x.fillText(new URL(SITE_URL).host.replace(/^www\./, ""), W / 2, H - 58);
  x.globalAlpha = 1;
}
