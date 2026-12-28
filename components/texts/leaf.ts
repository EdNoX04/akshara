/* A palm leaf, drawn on a plain canvas: the skin of the 3D leaves, and the flat one on the story page. */

export const L = 6.6;
export const W = 0.74;
export const HOLE = 0.62; // from the left end to the hole the cord goes through
export const PX = [2640, 296] as const;

export function seeded(n: number) {
  let a = n * 7919 + 13;
  return () => ((a = (a * 16807) % 2147483647) - 1) / 2147483646;
}

export type LeafText = { lines: string[]; font: string; folio?: string; /** how much of the leaf's length the letters may use */ room?: number };

/** Breaks a line at the space nearest its middle: a narrow screen shows only the near half of a leaf. */
export function halves(l: string): string[] {
  const at = [...l.matchAll(/ /g)].map((m) => m.index).sort((a, b) => Math.abs(a - l.length / 2) - Math.abs(b - l.length / 2))[0];
  return at ? [l.slice(0, at), l.slice(at + 1)] : [l];
}

/** One leaf: dried palm, its fibres, two holes, and letters cut in and blacked. Also used flat on the story page. */
export function drawLeaf(c: HTMLCanvasElement, text: LeafText, seed: number, [w, h]: readonly [number, number] = PX) {
  const r = seeded(seed);
  c.width = w;
  c.height = h;
  const x = c.getContext("2d")!;
  const g = x.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#b98a4c");
  g.addColorStop(0.12, "#d3aa6a");
  g.addColorStop(0.5, "#dcb87c");
  g.addColorStop(0.9, "#cda262");
  g.addColorStop(1, "#a87a3f");
  x.fillStyle = g;
  x.fillRect(0, 0, w, h);
  // the fibres run the length of the leaf
  for (let i = 0; i < h * 1.5; i++) {
    const y = r() * h;
    x.strokeStyle = r() > 0.5 ? `rgba(92,56,20,${0.03 + r() * 0.11})` : `rgba(255,232,184,${0.03 + r() * 0.12})`;
    x.lineWidth = 0.5 + r() * 1.3;
    x.beginPath();
    x.moveTo(0, y);
    x.bezierCurveTo(w * 0.3, y + (r() - 0.5) * 5, w * 0.7, y + (r() - 0.5) * 5, w, y + (r() - 0.5) * 4);
    x.stroke();
  }
  // age: brown at the ends, and a few stains
  for (const [x0, x1] of [[0, w * 0.075], [w, w * 0.94]]) {
    const e = x.createLinearGradient(x0, 0, x1, 0);
    e.addColorStop(0, "rgba(74,40,14,.62)");
    e.addColorStop(1, "rgba(74,40,14,0)");
    x.fillStyle = e;
    x.fillRect(0, 0, w, h);
  }
  for (let i = 0; i < 7; i++) {
    const cx = r() * w, cy = r() * h, rad = h * (0.15 + r() * 0.5);
    const s = x.createRadialGradient(cx, cy, 0, cx, cy, rad);
    s.addColorStop(0, `rgba(88,48,16,${0.05 + r() * 0.12})`);
    s.addColorStop(1, "rgba(88,48,16,0)");
    x.fillStyle = s;
    x.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  }
  const hole = [(HOLE / L) * w, w - (HOLE / L) * w * 1.35];
  // margins ruled beside the holes
  x.strokeStyle = "rgba(120,44,22,.75)";
  x.lineWidth = Math.max(1.5, h * 0.009);
  for (const hx of hole) for (const o of [-h * 0.3, h * 0.3]) {
    x.beginPath();
    x.moveTo(hx + o, h * 0.09);
    x.lineTo(hx + o + (r() - 0.5) * 3, h * 0.91);
    x.stroke();
  }
  for (const hx of hole) {
    x.fillStyle = "rgba(74,40,14,.4)";
    x.beginPath();
    x.arc(hx, h / 2, h * 0.074, 0, 7);
    x.fill();
    x.fillStyle = "#1b0d05";
    x.beginPath();
    x.arc(hx, h / 2, h * 0.05, 0, 7);
    x.fill();
  }
  // the letters: a light edge below, then the black rubbed into the cut
  const a = hole[0] + h * (text.lines.length > 1 ? 0.74 : 0.44), b = Math.min(hole[1] - h * 0.44, text.room ? hole[0] + h * 0.74 + text.room * w : w);
  const n = text.lines.length;
  let size = Math.min(h * (n > 2 ? 0.2 : n > 1 ? 0.27 : 0.36), 200);
  x.font = `400 ${size}px ${text.font}`;
  const wide = Math.max(...text.lines.map((l) => x.measureText(l).width));
  if (wide > b - a) size *= (b - a) / wide;
  x.font = `400 ${size}px ${text.font}`;
  x.textBaseline = "alphabetic";
  text.lines.forEach((l, i) => {
    const y = h * ((i + 0.5) / n) * 0.84 + h * 0.08 + size * 0.3;
    x.fillStyle = "rgba(255,238,200,.5)";
    x.fillText(l, a + size * 0.02, y + size * 0.035);
    x.fillStyle = "#2a1407";
    x.fillText(l, a, y);
  });
  if (text.folio) {
    x.font = `400 ${h * 0.2}px ${text.font}`;
    x.textAlign = "center";
    x.fillStyle = "#6d2413";
    x.fillText(text.folio, hole[0] * 0.42, h * 0.57);
    x.textAlign = "left";
  }
}

