/*
 * The outline of the golden word, placed exactly where the 3D one stands, for
 * the page to draw before the 3D has arrived. Writes lib/word.json.
 *   node art/glyphs/outline.mjs
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
const site = path.resolve(decodeURIComponent(new URL("../..", import.meta.url).pathname));
const WIDE = Number(/WIDE = ([\d.]+)/.exec(fs.readFileSync(`${site}/components/journey/engine/word.ts`, "utf8"))[1]);
const out = {};
for (const s of ["dv", "ta"]) {
  const g = JSON.parse(fs.readFileSync(`${site}/art/glyphs/word-${s}.json`));
  const segs = g.glyphs.flatMap((x) => x.segs);
  const pts = [];
  let from = [0, 0];
  for (const [c, ...p] of segs) {
    if (c === "Q") for (let k = 1; k <= 16; k++) { const t = k / 16, m = 1 - t; pts.push([0, 1].map((i) => m * m * from[i] + 2 * m * t * p[0][i] + t * t * p[1][i])); }
    else pts.push(...p);
    if (p.length) from = p.at(-1);
  }
  const X = pts.map((p) => p[0]), Y = pts.map((p) => p[1]);
  // where the word really is in its picture
  const { data, info } = await sharp(`${site}/public/word/${s}-mask-l.webp`).greyscale().raw().toBuffer({ resolveWithObject: true });
  let l = 1e9, r = 0, t = 1e9, b = 0;
  for (let i = 0; i < data.length; i += info.channels) if (data[i] > 127) { const x = (i / info.channels) % info.width, y = Math.floor(i / info.channels / info.width); l = Math.min(l, x); r = Math.max(r, x + 1); t = Math.min(t, y); b = Math.max(b, y + 1); }
  const w = WIDE, h = (WIDE * info.height) / info.width, u = w / info.width, v = u;
  const kx = ((r - l) * u) / (Math.max(...X) - Math.min(...X)), ky = ((b - t) * v) / (Math.max(...Y) - Math.min(...Y));
  console.log(s, "size", w, h, "picture", info.width, info.height, "box", l, r, t, b, "scales", kx.toFixed(6), ky.toFixed(6));
  const f = (n) => String(Math.round(n)); // thousandths of a unit
  const at = ([x, y]) => `${f(((x - Math.min(...X)) * kx + l * u) * 1000)} ${f(((Math.max(...Y) - y) * ky + t * v) * 1000)}`;
  out[s] = { w, h, d: segs.map(([c, ...p]) => c + p.map(at).join(" ")).join("") };
}
fs.writeFileSync(`${site}/lib/word.json`, JSON.stringify(out) + "\n");
