/*
 * Opening and closing web font files, with nothing but Node.
 *   open(buffer)  .woff or .woff2  ->  .ttf
 *   shut(buffer)  .ttf  ->  .woff2
 * After https://www.w3.org/TR/WOFF2/
 */
import zlib from "node:zlib";

const TAGS = "cmap head hhea hmtx maxp name OS/2 post cvt  fpgm glyf loca prep CFF  VORG EBDT EBLC gasp hdmx kern LTSH PCLT VDMX vhea vmtx BASE GDEF GPOS GSUB EBSC JSTF MATH CBDT CBLC COLR CPAL SVG  sbix acnt avar bdat bloc bsln cvar fdsc feat fmtx fvar gvar hsty just lcar mort morx opbd prop trak Zapf Silf Glat Gloc Feat Sill".match(/.{4} ?/g).map((t) => t.slice(0, 4));
const pad4 = (n) => (n + 3) & ~3;

/** Tables ({tag: Buffer}) into a .ttf. */
function sfnt(flavor, tables) {
  const tags = Object.keys(tables).sort();
  const n = tags.length, lg = Math.floor(Math.log2(n));
  const head = Buffer.alloc(12 + 16 * n);
  head.writeUInt32BE(flavor, 0);
  head.writeUInt16BE(n, 4);
  head.writeUInt16BE(16 << lg, 6);
  head.writeUInt16BE(lg, 8);
  head.writeUInt16BE(16 * n - (16 << lg), 10);
  const out = [head];
  let at = head.length;
  tags.forEach((t, i) => {
    const b = Buffer.concat([tables[t], Buffer.alloc(pad4(tables[t].length) - tables[t].length)]);
    let sum = 0;
    for (let k = 0; k < b.length; k += 4) sum = (sum + b.readUInt32BE(k)) >>> 0;
    head.write(t, 12 + 16 * i, "latin1");
    head.writeUInt32BE(sum, 16 + 16 * i);
    head.writeUInt32BE(at, 20 + 16 * i);
    head.writeUInt32BE(tables[t].length, 24 + 16 * i);
    out.push(b);
    at += b.length;
  });
  return Buffer.concat(out);
}

export function open(b) {
  const sig = b.toString("latin1", 0, 4);
  if (sig === "wOFF") {
    const n = b.readUInt16BE(12), t = {};
    for (let i = 0; i < n; i++) {
      const o = 44 + 20 * i, at = b.readUInt32BE(o + 4), c = b.readUInt32BE(o + 8), len = b.readUInt32BE(o + 12);
      const raw = b.subarray(at, at + c);
      t[b.toString("latin1", o, o + 4)] = c < len ? zlib.inflateSync(raw) : raw;
    }
    return sfnt(b.readUInt32BE(4), t);
  }
  if (sig !== "wOF2") throw new Error("not a web font");
  let p = 48;
  const base128 = () => { let v = 0, x; do { x = b[p++]; v = v * 128 + (x & 127); } while (x & 128); return v; };
  const dir = [];
  for (let i = 0; i < b.readUInt16BE(12); i++) {
    const f = b[p++], tag = (f & 63) === 63 ? b.toString("latin1", p, (p += 4)) : TAGS[f & 63], ver = f >> 6;
    const len = base128(), changed = tag === "glyf" || tag === "loca" ? ver !== 3 : ver !== 0;
    dir.push({ tag, len, changed, size: changed ? base128() : len });
  }
  const data = zlib.brotliDecompressSync(b.subarray(p, p + b.readUInt32BE(20)));
  const t = {};
  let at = 0;
  for (const d of dir) { d.data = data.subarray(at, (at += d.size)); if (!d.changed) t[d.tag] = d.data; }
  const g = dir.find((d) => d.tag === "glyf");
  if (g?.changed) Object.assign(t, unglyf(g.data));
  if (dir.some((d) => d.tag === "hmtx" && d.changed)) throw new Error("hmtx is stored in the short form");
  t.head = Buffer.from(t.head);
  if (g?.changed) t.head.writeUInt16BE(t.loca.length === 2 * (t.maxp.readUInt16BE(4) + 1) ? 0 : 1, 50);
  return sfnt(b.readUInt32BE(4), t);
}

/** The outlines, out of the seven streams WOFF2 keeps them in. */
function unglyf(d) {
  const n = d.readUInt16BE(4), short = d.readUInt16BE(6) === 0, opt = d.readUInt16BE(2) & 1;
  const sizes = Array.from({ length: 7 }, (_, i) => d.readUInt32BE(8 + 4 * i));
  let o = 36;
  const S = sizes.map((s) => { const x = { b: d.subarray(o, o + s), p: 0 }; o += s; return x; });
  const [cont, pts, flags, glyph, comp, bbox, ins] = S;
  const overlap = opt ? d.subarray(o) : null;
  const u8 = (s) => s.b[s.p++], i16 = (s) => { const v = s.b.readInt16BE(s.p); s.p += 2; return v; };
  const u255 = (s) => { const c = u8(s); return c === 253 ? (u8(s) << 8) | u8(s) : c === 255 ? u8(s) + 253 : c === 254 ? u8(s) + 506 : c; };
  const take = (s, k) => s.b.subarray(s.p, (s.p += k));
  const map = bbox.b.subarray(0, 4 * ((n + 31) >> 5));
  bbox.p = map.length;
  const out = [], loca = [0];
  let at = 0;
  for (let i = 0; i < n; i++) {
    const nc = i16(cont), hasBox = map[i >> 3] & (0x80 >> (i & 7));
    let g = Buffer.alloc(0);
    if (nc < 0) {
      const start = comp.p;
      let more = true, instr = false;
      while (more) {
        const f = comp.b.readUInt16BE(comp.p);
        comp.p += 4 + (f & 1 ? 4 : 2) + (f & 8 ? 2 : f & 0x40 ? 4 : f & 0x80 ? 8 : 0);
        more = !!(f & 0x20);
        instr ||= !!(f & 0x100);
      }
      const h = Buffer.alloc(2);
      h.writeInt16BE(-1);
      const parts = [h, take(bbox, 8), comp.b.subarray(start, comp.p)];
      if (instr) { const k = u255(glyph), l = Buffer.alloc(2); l.writeUInt16BE(k); parts.push(l, take(ins, k)); }
      g = Buffer.concat(parts);
    } else if (nc > 0) {
      const ends = [];
      let total = 0;
      for (let k = 0; k < nc; k++) { total += u255(pts); ends.push(total - 1); }
      let x = 0, y = 0;
      const P = [];
      for (let k = 0; k < total; k++) {
        const f = u8(flags), on = !(f & 128), v = f & 127;
        let dx, dy;
        const sg = (bit, m) => (bit & 1 ? m : -m);
        if (v < 10) { dx = 0; dy = sg(v, ((v & 14) << 7) + u8(glyph)); }
        else if (v < 20) { dx = sg(v, (((v - 10) & 14) << 7) + u8(glyph)); dy = 0; }
        else if (v < 84) { const b0 = v - 20, b1 = u8(glyph); dx = sg(v, 1 + (b0 & 48) + (b1 >> 4)); dy = sg(v >> 1, 1 + ((b0 & 12) << 2) + (b1 & 15)); }
        else if (v < 120) { const b0 = v - 84, b1 = u8(glyph), b2 = u8(glyph); dx = sg(v, 1 + (Math.floor(b0 / 12) << 8) + b1); dy = sg(v >> 1, 1 + ((b0 % 12) >> 2 << 8) + b2); }
        else if (v < 124) { const b1 = u8(glyph), b2 = u8(glyph), b3 = u8(glyph); dx = sg(v, (b1 << 4) + (b2 >> 4)); dy = sg(v >> 1, ((b2 & 15) << 8) + b3); }
        else { const a = u8(glyph), b1 = u8(glyph), c = u8(glyph), e = u8(glyph); dx = sg(v, (a << 8) + b1); dy = sg(v >> 1, (c << 8) + e); }
        P.push([dx, dy, on]);
      }
      const k = u255(glyph), instr = take(ins, k);
      let box;
      if (hasBox) box = take(bbox, 8);
      else {
        let a = Infinity, c = Infinity, e = -Infinity, h = -Infinity;
        for (const [dx, dy] of P) { x += dx; y += dy; a = Math.min(a, x); e = Math.max(e, x); c = Math.min(c, y); h = Math.max(h, y); }
        box = Buffer.alloc(8);
        [a, c, e, h].forEach((v, j) => box.writeInt16BE(v, 2 * j));
      }
      const h = Buffer.alloc(2 + 0), e = Buffer.alloc(2 * nc + 2);
      h.writeInt16BE(nc);
      ends.forEach((v, j) => e.writeUInt16BE(v, 2 * j));
      e.writeUInt16BE(k, 2 * nc);
      const F = [], X = [], Y = [];
      const lap = overlap && overlap[i >> 3] & (0x80 >> (i & 7));
      P.forEach(([dx, dy, on], j) => {
        let f = on ? 1 : 0;
        if (!j && lap) f |= 0x40;
        if (!dx) f |= 16; else if (Math.abs(dx) < 256) { f |= 2 | (dx > 0 ? 16 : 0); X.push(Math.abs(dx)); } else X.push((dx >> 8) & 255, dx & 255);
        if (!dy) f |= 32; else if (Math.abs(dy) < 256) { f |= 4 | (dy > 0 ? 32 : 0); Y.push(Math.abs(dy)); } else Y.push((dy >> 8) & 255, dy & 255);
        F.push(f);
      });
      g = Buffer.concat([h, box, e, instr, Buffer.from(F), Buffer.from(X), Buffer.from(Y)]);
    }
    g = Buffer.concat([g, Buffer.alloc(pad4(g.length) - g.length)]);
    out.push(g);
    loca.push((at += g.length));
  }
  const small = short && at < 131072;
  const l = Buffer.alloc(loca.length * (small ? 2 : 4));
  loca.forEach((v, j) => (small ? l.writeUInt16BE(v / 2, 2 * j) : l.writeUInt32BE(v, 4 * j)));
  return { glyf: Buffer.concat(out), loca: l };
}

export function shut(f) {
  const n = f.readUInt16BE(4), t = [];
  for (let i = 0; i < n; i++) {
    const o = 12 + 16 * i, tag = f.toString("latin1", o, o + 4), at = f.readUInt32BE(o + 8), len = f.readUInt32BE(o + 12);
    t.push({ tag, data: f.subarray(at, at + len) });
  }
  // loca has to come right after glyf
  t.sort((a, b) => (a.tag === "loca" ? "glyf~" : a.tag) < (b.tag === "loca" ? "glyf~" : b.tag) ? -1 : 1);
  const b128 = (v) => { const out = [v & 127]; while ((v = Math.floor(v / 128))) out.unshift((v & 127) | 128); return out; };
  const dir = [];
  for (const { tag, data } of t) {
    const k = TAGS.indexOf(tag), ver = tag === "glyf" || tag === "loca" ? 3 : 0;
    dir.push((ver << 6) | (k < 0 ? 63 : k), ...(k < 0 ? Buffer.from(tag, "latin1") : []), ...b128(data.length));
  }
  const raw = Buffer.concat(t.map((x) => x.data));
  const C = zlib.constants;
  const body = zlib.brotliCompressSync(raw, { params: { [C.BROTLI_PARAM_MODE]: C.BROTLI_MODE_FONT, [C.BROTLI_PARAM_QUALITY]: 11, [C.BROTLI_PARAM_LGWIN]: 24, [C.BROTLI_PARAM_SIZE_HINT]: raw.length } });
  const h = Buffer.alloc(48);
  h.write("wOF2", 0, "latin1");
  h.writeUInt32BE(f.readUInt32BE(0), 4);
  const len = pad4(48 + dir.length + body.length);
  h.writeUInt32BE(len, 8);
  h.writeUInt16BE(n, 12);
  h.writeUInt32BE(12 + 16 * n + t.reduce((s, x) => s + pad4(x.data.length), 0), 16);
  h.writeUInt32BE(body.length, 20);
  h.writeUInt16BE(1, 24);
  const all = Buffer.concat([h, Buffer.from(dir), body]);
  return Buffer.concat([all, Buffer.alloc(len - all.length)]);
}
