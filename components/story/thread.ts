/*
 * The one line that runs down the story page. It is a single path: it swings from
 * figure to figure, goes round each one the way that figure asks (a voice, a leaf,
 * a page, a phone, a bead), and is drawn as far as the reader has come.
 */

type Box = { x: number; y: number; w: number; h: number };
type Pt = [number, number];

const f = (n: number) => n.toFixed(1);

/** Goes round a rounded box: a full turn and a half, the second pass just inside the first. */
function round(b: Box, r: number, gap = 7): { d: string; from: Pt; to: Pt } {
  const cx = b.x + b.w / 2;
  const pass = (i: number, half: boolean) => {
    const x0 = b.x + i, y0 = b.y + i, x1 = b.x + b.w - i, y1 = b.y + b.h - i, q = Math.max(2, r - i);
    let d = `L${f(x1 - q)} ${f(y0)}Q${f(x1)} ${f(y0)} ${f(x1)} ${f(y0 + q)}L${f(x1)} ${f(y1 - q)}Q${f(x1)} ${f(y1)} ${f(x1 - q)} ${f(y1)}L${f(cx)} ${f(y1)}`;
    if (!half) d += `L${f(x0 + q)} ${f(y1)}Q${f(x0)} ${f(y1)} ${f(x0)} ${f(y1 - q)}L${f(x0)} ${f(y0 + q)}Q${f(x0)} ${f(y0)} ${f(x0 + q)} ${f(y0)}L${f(cx - 14)} ${f(y0)}`;
    return d;
  };
  return { d: `${pass(0, false)}Q${f(cx + 6)} ${f(b.y)} ${f(cx + 14)} ${f(b.y + gap)}${pass(gap, true)}L${f(cx)} ${f(b.y + b.h)}`, from: [cx, b.y], to: [cx, b.y + b.h] };
}

/** A voice: it trembles, swells on each word and dies away. */
function wave(b: Box): { d: string; from: Pt; to: Pt } {
  const cx = b.x + b.w / 2, n = 260;
  let d = "";
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const swell = Math.pow(Math.sin(Math.PI * t), 0.8) * (0.35 + 0.65 * Math.abs(Math.sin(t * Math.PI * 5)));
    d += `L${f(cx + Math.sin(t * Math.PI * 38) * b.w * 0.47 * swell)} ${f(b.y + t * b.h)}`;
  }
  return { d, from: [cx, b.y], to: [cx, b.y + b.h] };
}

/** A loop like the ones a kolam makes round its dots. */
function knot(b: Box): { d: string; from: Pt; to: Pt } {
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2, r = Math.min(b.w, b.h) / 2;
  let d = "";
  const n = 220;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = r * (0.62 + 0.38 * Math.cos(a * 4));
    d += `L${f(cx + Math.sin(a) * k)} ${f(cy - Math.cos(a) * k)}`;
  }
  return { d: `${d}`, from: [cx, cy - r], to: [cx, cy - r] };
}

function bead(b: Box): { d: string; from: Pt; to: Pt } {
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2, r = b.w / 2;
  return { d: `A${f(r)} ${f(r)} 0 1 1 ${f(cx)} ${f(cy + r)}A${f(r)} ${f(r)} 0 1 1 ${f(cx)} ${f(cy - r)}A${f(r)} ${f(r)} 0 0 1 ${f(cx)} ${f(cy + r)}`, from: [cx, cy - r], to: [cx, cy + r] };
}

export function buildThread(root: HTMLElement): { d: string; h: number; w: number } {
  const o = root.getBoundingClientRect();
  const figs = [...root.querySelectorAll<HTMLElement>("[data-fig]")].filter((e) => e.offsetParent !== null);
  let d = "", last: Pt | null = null;
  const side = o.width < 760 ? 13 : o.width <= 900 ? 26 : 0;
  for (const e of figs) {
    const r = e.getBoundingClientRect();
    const b: Box = { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height };
    const kind = e.dataset.fig;
    if (kind === "start") {
      last = [b.x + b.w / 2, b.y + b.h / 2];
      d = `M${f(last[0])} ${f(last[1])}`;
      continue;
    }
    const s = kind === "via" ? { d: `L${f(b.x + b.w / 2)} ${f(b.y + b.h)}`, from: [b.x + b.w / 2, b.y] as Pt, to: [b.x + b.w / 2, b.y + b.h] as Pt } : kind === "wave" ? wave(b) : kind === "bead" ? bead(b) : kind === "knot" ? knot(b) : round(b, kind === "phone" ? 44 : kind === "leaf" ? b.h * 0.24 : 5);
    if (!last) d = `M${f(s.from[0])} ${f(s.from[1])}`;
    else {
      const [x0, y0] = last, [x1, y1] = s.from, gap = y1 - y0;
      if (side && gap > 190) {
        // on a phone it keeps to the margin while there are words to read
        const k = Math.min(90, gap * 0.3), j = Math.min(54, k); // it leaves at once, before the heading below
        const e = kind === "bead" ? Math.min(34, k) : k;
        d += `C${f(x0)} ${f(y0 + j * 0.75)} ${side} ${f(y0 + j * 0.3)} ${side} ${f(y0 + j)}L${side} ${f(y1 - e)}C${side} ${f(y1 - e * 0.4)} ${f(x1)} ${f(y1 - e * 0.7)} ${f(x1)} ${f(y1)}`;
      } else {
        const k = Math.max(20, gap * 0.52);
        d += `C${f(x0)} ${f(y0 + k)} ${f(x1)} ${f(y1 - k)} ${f(x1)} ${f(y1)}`;
      }
    }
    d += s.d;
    last = s.to;
  }
  return { d, h: root.scrollHeight, w: o.width };
}

/** How much of the path to show when the reader's eye is at height y. */
export function reach(path: SVGPathElement) {
  const len = path.getTotalLength();
  const n = Math.min(2400, Math.max(400, Math.round(len / 14)));
  const top: number[] = [];
  let m = -1e9;
  for (let i = 0; i <= n; i++) top.push((m = Math.max(m, path.getPointAtLength((i / n) * len).y)));
  return {
    len,
    at(y: number) {
      let a = 0, b = n;
      while (a < b) {
        const c = (a + b + 1) >> 1;
        if (top[c] <= y) a = c;
        else b = c - 1;
      }
      return (a / n) * len;
    },
  };
}
