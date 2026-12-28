import * as THREE from "three";

/*
 * Reads the .akm models written by art/blender/live.py. art/blender/akm.py
 * describes the format: positions (uint16, scaled to the part's bounds),
 * normals (int8), baked shadow and wear (uint8) and indices, each stored as
 * differences in byte planes.
 */

export type Part = { geometry: THREE.BufferGeometry; mat: string; pivot: THREE.Vector3 };
export type Model = Record<string, Part>;

type Head = { parts: { name: string; mat: string; pivot: number[]; lo: number[]; span: number[]; verts: number; index: number }[] };

export async function loadModel(url: string): Promise<Model> {
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`${url}: ${res.status}`);
  const buf = await new Response(res.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const headLen = new DataView(buf).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, headLen))) as Head;
  const b = new Uint8Array(buf);
  let o = 4 + headLen;
  const out: Model = {};
  for (const p of head.parts) {
    const n = p.verts;
    const pos = new Float32Array(n * 3);
    for (let c = 0; c < 3; c++) {
      const k = p.span[c] / 65535;
      for (let i = 0, v = 0; i < n; i++) {
        v = (v + b[o + i] + (b[o + n + i] << 8)) & 0xffff;
        pos[i * 3 + c] = p.lo[c] + v * k;
      }
      o += n * 2;
    }
    const nor = new Int8Array(n * 4);
    for (let c = 0; c < 3; c++, o += n) for (let i = 0, v = 0; i < n; i++) nor[i * 4 + c] = v = (v + b[o + i]) & 0xff;
    const baked = new Uint8Array(n * 4);
    for (let c = 0; c < 2; c++, o += n) for (let i = 0, v = 0; i < n; i++) baked[i * 4 + c] = v = (v + b[o + i]) & 0xff;
    const m = p.index;
    const idx = new Uint32Array(m);
    for (let i = 0, v = 0; i < m; i++) {
      const z = (b[o + i] | (b[o + m + i] << 8) | (b[o + 2 * m + i] << 16) | (b[o + 3 * m + i] << 24)) >>> 0;
      idx[i] = v += (z >>> 1) ^ -(z & 1);
    }
    o += m * 4;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.BufferAttribute(nor, 4, true));
    g.setAttribute("baked", new THREE.BufferAttribute(baked, 4, true));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    out[p.name] = { geometry: g, mat: p.mat, pivot: new THREE.Vector3(...(p.pivot as [number, number, number])) };
  }
  return out;
}

export function loadTexture(url: string, renderer: THREE.WebGLRenderer): Promise<THREE.Texture> {
  return new Promise((ok, no) => {
    new THREE.TextureLoader().load(
      url,
      (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        ok(t);
      },
      undefined,
      () => no(new Error(url))
    );
  });
}
