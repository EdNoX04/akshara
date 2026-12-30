/*
 * Cuts the site's letters down to what the site shows.
 *
 *   node art/letters/make.mjs      needs HarfBuzz (brew install harfbuzz)
 *
 * An Indian typeface carries hundreds of joined forms, most of which no word
 * here uses. This shapes every word on the site, keeps exactly the forms that
 * come up, then shapes every word again with the small file and stops if a
 * single one comes out differently. Run it after changing Hindi, Tamil or
 * Sanskrit wording; a word it has not seen still shows, only less well joined
 * (art/letters/check.mjs says so when the site is built).
 *
 * Writes public/fonts/, app/fonts.css and lib/letters.json.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { open, shut } from "./woff.mjs";
import { read, site } from "./words.mjs";

function run(cmd, args, steps = false) {
  const r = spawnSync(cmd, args, { env: { ...process.env, LC_ALL: "en_US.UTF-8" }, maxBuffer: 1 << 30, encoding: "utf8" });
  if (r.error || r.status) throw r.error ?? new Error(`${cmd}: ${r.stderr.slice(0, 500)}`);
  return steps ? r.stdout + r.stderr : r.stdout;
}
const tmp = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), "letters-"));
const out = path.join(site, "public/fonts");
const { words, chars } = read();
const hex = (s) => [...s].map((c) => c.codePointAt(0).toString(16)).join(",");
const among = (re) => [...chars].filter((c) => re.test(c)).join("");

const DEVA = /[\u0900-\u097F\u1CD0-\u1CFF\uA8E0-\uA8FF]/, TAML = /[\u0964\u0965\u0B80-\u0BFF]/;
const LATN = /[\u0000-\u00FF\u0131\u0152\u0153\u02BB\u02BC\u02C6\u02DA\u02DC\u0304\u0308\u0329\u2000-\u206F\u20AC\u2122\u2191\u2193\u2212\u2215]/;
const LATX = /[\u0100-\u02BA\u02BD-\u02FF\u1E00-\u1E9F\u1EF2-\u1EFF]/;
const ASCII = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join("");
const IAST = "āĀīĪūŪṛṚṝṜḷḶḹḸēĒōŌṃṂṁṀḥḤṅṄñÑṭṬḍḌṇṆśŚṣṢḻḺṟṞṉṈẏẎ";
/* what a new word is likely to need if nobody runs this again: every plain letter, each cut short, and each with a ra */
const DEVA_SAFE = [..."कखगघङचछजझञटठडढणतथदधनपफबभमयरलळवशषसह"].flatMap((c) => [c, c + "्", c + "्\u200d", c + "्र", "र्" + c, c + "ि", c + "ु", c + "ू", c + "ृ"]);
const DEVA_SIGNS = "ँंःअआइईउऊऋएऐओऔािीुूृॄेैोौ्ॐऽ।॥०१२३४५६७८९़ॅऑॉ\u200c\u200d\u25cc";
const TAML_SAFE = [..."கஙசஞடணதநபமயரலவழளறனஜஶஷஸஹ"].flatMap((c) => ["", "்", "ா", "ி", "ீ", "ு", "ூ", "ெ", "ே", "ை", "ொ", "ோ", "ௌ"].map((v) => c + v));
const TAML_SIGNS = "அஆஇஈஉஊஎஏஐஒஓஔஃ।॥\u200c\u200d\u25cc";

const RANGE = {
  latn: "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-200B,U+200E-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215",
  latx: "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1E00-1E9F,U+1EF2-1EFF",
  deva: "U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+20B9,U+25CC,U+A8E0-A8FF",
  taml: "U+0964-0965,U+0B82-0BFA,U+200C-200D,U+20B9,U+25CC",
};
const CUT = {
  latn: { chars: ASCII + "©·×–—‘’“”…•→↑↓" + among(LATN) },
  latx: { chars: IAST + among(LATX) },
  deva: { chars: DEVA_SIGNS + among(DEVA), words: [...words.filter((w) => DEVA.test(w)), ...DEVA_SAFE], langs: ["hi", "sa"] },
  taml: { chars: TAML_SIGNS + among(TAML), words: [...words.filter((w) => TAML.test(w)), ...TAML_SAFE], langs: ["ta", "sa"] },
};

/* family, its face files, and the stand-in shown until they arrive, sized to match so nothing moves */
const SETS = {
  sa: { family: "Tiro Devanagari Sanskrit", weight: 400, local: "Times New Roman", fit: [67.12, 21.78, 29.34, 112.49], faces: [["tiro-latn", "latn"], ["tiro-latx", "latx"], ["tiro-latn-it", "latn", "italic"], ["tiro-latx-it", "latx", "italic"], ["tiro-sa", "deva"], ["tiro-sa", "deva", "italic"]] },
  // the three Tiros share their Latin
  hi: { family: "Tiro Devanagari Hindi", weight: 400, local: "Times New Roman", fit: [67.12, 21.78, 29.34, 112.49], faces: [["tiro-hi", "deva"], ["tiro-latn", "latn"], ["tiro-latx", "latx"]] },
  ta: { family: "Tiro Tamil", weight: 400, local: "Times New Roman", fit: [67.12, 21.78, 38.76, 112.49], faces: [["tiro-ta", "taml"], ["tiro-latn", "latn"], ["tiro-latx", "latx"]] },
  ui: { family: "Anek Latin", weight: "400 600", local: "Arial", fit: [95.76, 21.28, 0, 93.99], faces: [["anek-latn", "latn"], ["anek-latx", "latx"]] },
  "ui-hi": { family: "Anek Devanagari", weight: "400 600", local: "Arial", fit: [107.65, 73.59, 0, 94.1], faces: [["anek-hi", "deva"]] },
  "ui-ta": { family: "Anek Tamil", weight: "400 600", local: "Arial", fit: [101.88, 44.27, 0, 96.34], faces: [["anek-ta", "taml"]] },
};
/* The language switch names each language in its own letters on every page; it should not cost two whole typefaces. */
SETS.names = { family: "Akshara Names", weight: "400 600", faces: [["anek-hi", "deva", "normal", "हि"], ["anek-ta", "taml", "normal", "த"]] };
/* what each language needs for its first screen */
const FIRST = { en: ["tiro-latn", "anek-latn"], hi: ["tiro-hi", "anek-hi"], ta: ["tiro-ta", "anek-ta"] };

const list = path.join(tmp, "words.txt");
const shape = (font, ws, lang, extra = []) => {
  fs.writeFileSync(list, ws.join("\n") + "\n");
  return run("hb-shape", [font, `--text-file=${list}`, `--language=${lang}`, "--no-glyph-names", ...extra], extra.includes("--trace")).trimEnd().split("\n");
};

function cut(name, kind, only) {
  const src = fs.readFileSync(path.join(site, "art/letters/source", `${name}.woff2`));
  const big = path.join(tmp, `${name}.ttf`), small = path.join(tmp, `${name}-small.ttf`);
  fs.writeFileSync(big, open(src));
  const { chars, words, langs } = only ? { chars: only, words: [only], langs: CUT[kind].langs } : CUT[kind];
  const args = [big, "-o", small, "--no-hinting", "--layout-features+=tnum", `--unicodes=${hex([...new Set(chars)].join(""))}`];
  if (words) {
    const g = new Set();
    for (const l of langs) for (const f of ["", "tnum"]) for (const line of shape(big, words, l, ["--no-positions", "--no-clusters", "--trace", ...(f ? [`--features=${f}`] : [])])) {
      // --trace also gives the shapes a join passes through on its way
      const at = line.lastIndexOf("[");
      if (at >= 0) for (const n of line.slice(at).match(/\d+/g) ?? []) if (+n) g.add(+n);
    }
    args.push("--no-layout-closure", `--gids=${[...g].sort((a, b) => a - b).join(",")}`);
  }
  run("hb-subset", args);
  if (words) {
    // glyph numbers change, so compare what can be seen: how many, how wide, where; and the same number for the same shape
    for (const l of langs) {
      const a = shape(big, words, l), b = shape(small, words, l), same = new Map();
      a.forEach((x, i) => {
        const p = x.match(/[^[\]|]+/g) ?? [], q = b[i].match(/[^[\]|]+/g) ?? [];
        const ok = p.length === q.length && p.every((s, k) => {
          const [, n, rest] = /^(\d+)(.*)$/.exec(s), [, m, more] = /^(\d+)(.*)$/.exec(q[k]);
          if (!same.has(n)) same.set(n, m);
          return rest === more && same.get(n) === m && (+n === 0) === (+m === 0);
        });
        if (!ok) throw new Error(`${name}: "${words[i]}" (${l}) comes out differently\n  ${x}\n  ${b[i]}`);
      });
    }
  }
  const file = shut(fs.readFileSync(small));
  const id = crypto.createHash("sha256").update(file).digest("hex").slice(0, 8);
  return { file, as: `${name}${only ? "-name" : ""}-${id}.woff2`, was: src.length };
}

const made = {};
const key = (n, only) => n + (only ? "-name" : "");
for (const s of Object.values(SETS)) for (const [n, kind, , only] of s.faces) made[key(n, only)] ??= cut(n, kind, only);
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
for (const [n, m] of Object.entries(made)) {
  fs.writeFileSync(path.join(out, m.as), m.file);
  console.log(n.padEnd(14), String(m.was).padStart(7), "->", String(m.file.length).padStart(7));
}
let css = "/* Written by art/letters/make.mjs. Do not edit by hand. */\n";
for (const s of Object.values(SETS)) {
  for (const [n, kind, style = "normal", only] of s.faces)
    css += `@font-face { font-family: "${s.family}"; font-style: ${style}; font-weight: ${s.weight}; font-display: swap; src: url("/fonts/${made[key(n, only)].as}") format("woff2"); unicode-range: ${RANGE[kind]}; }\n`;
  if (!s.fit) continue;
  const [a, d, g, z] = s.fit;
  css += `@font-face { font-family: "${s.family} Fallback"; src: local("${s.local}"); ascent-override: ${a}%; descent-override: ${d}%; line-gap-override: ${g}%; size-adjust: ${z}%; }\n`;
}
css += `:root {\n${Object.entries(SETS).filter(([, s]) => s.fit).map(([k, s]) => `  --font-${k}: "${s.family}", "${s.family} Fallback";`).join("\n")}\n}\n`;
fs.writeFileSync(path.join(site, "app/fonts.css"), css);
fs.writeFileSync(path.join(site, "lib/letters.json"), JSON.stringify(Object.fromEntries(Object.entries(FIRST).map(([l, f]) => [l, f.map((n) => `/fonts/${made[n].as}`)])), null, 2) + "\n");
fs.writeFileSync(path.join(site, "art/letters/seen.txt"), words.join("\n") + "\n");
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`${words.length} words, every one the same in the small files`);
