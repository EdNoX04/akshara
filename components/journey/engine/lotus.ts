import * as THREE from "three";
import type { Model } from "./assets";
import { TAU, clamp, lerp, ramp, smooth, type Frame } from "./util";

/*
 * The lotus. Its heart comes from Blender; its petals are bent here, in the
 * vertex shader, from bud to bloom, so that each ring can open on its own and
 * each petal can lean away from the pointer. It starts as cast bronze and
 * comes alive as it opens.
 */

// per ring: count, turn; then bud and bloom values for
// tilt (deg), length, width, cup, bend, radius, height, tip curl
const RINGS = [
  { n: 10, off: 0.0, bud: [24, 0.78, 0.165, 2.7, 0.48, 0.11, 0.0, 0.5], open: [82, 1.02, 0.36, 0.95, -0.02, 0.13, -0.05, -0.32] },
  { n: 10, off: 0.5, bud: [22, 0.8, 0.155, 2.9, 0.44, 0.1, 0.01, 0.5], open: [62, 0.96, 0.35, 1.15, 0.06, 0.13, -0.01, -0.12] },
  { n: 8, off: 0.2, bud: [20, 0.76, 0.16, 3.2, 0.4, 0.085, 0.02, 0.5], open: [43, 0.84, 0.31, 1.5, 0.12, 0.13, 0.02, 0.06] },
  { n: 8, off: 0.7, bud: [17, 0.68, 0.13, 3.6, 0.33, 0.07, 0.03, 0.5], open: [25, 0.68, 0.26, 1.9, 0.16, 0.13, 0.03, 0.14] },
];
const BRONZE_STEM = new THREE.Color("#5b3a16");
const GREEN_STEM = new THREE.Color("#3f5a26");
const BRONZE_CUP = new THREE.Color("#7a4a1c");
const GREEN_CUP = new THREE.Color("#d8c98a");
const NU = 14;
const NV = 26;

function petalGeometry() {
  const uvs: number[] = [];
  const meta: number[] = [];
  const pos: number[] = [];
  const index: number[] = [];
  let base = 0;
  RINGS.forEach((r, ri) => {
    for (let k = 0; k < r.n; k++) {
      const th = ((k + r.off) / r.n) * TAU;
      const seed = (Math.sin((ri * 13 + k) * 127.1) * 43758.5453) % 1;
      for (let j = 0; j <= NV; j++)
        for (let i = 0; i <= NU; i++) {
          uvs.push(-1 + (2 * i) / NU, j / NV);
          meta.push(ri, th, Math.abs(seed));
          pos.push(0, 0, 0);
        }
      for (let j = 0; j < NV; j++)
        for (let i = 0; i < NU; i++) {
          const a = base + j * (NU + 1) + i;
          index.push(a, a + 1, a + NU + 2, a, a + NU + 2, a + NU + 1);
        }
      base += (NU + 1) * (NV + 1);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(0), 3));
  g.setAttribute("leaf", new THREE.Float32BufferAttribute(uvs, 2));
  g.setAttribute("meta", new THREE.Float32BufferAttribute(meta, 3));
  g.setIndex(index);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.4, 0), 2);
  return g;
}

const HEAD = `
attribute vec2 leaf; attribute vec3 meta;
uniform vec4 ringA[4]; uniform vec4 ringB[4]; uniform float ringC[4];
uniform float uTime; uniform vec3 uPush;
varying vec2 vLeaf; varying float vRing; varying float vSeed;
vec3 petal(vec2 q, int ri, float th, float seed){
  vec4 A = ringA[ri]; vec4 B = ringB[ri];
  float tilt = A.x + (seed-0.5)*0.10 + sin(uTime*0.55 + seed*6.28 + th)*0.012;
  /* petals near the pointer lean away and open a little further */
  vec2 dir = vec2(cos(th), sin(th));
  float near = max(0.0, dot(dir, uPush.xy));
  tilt += near * near * uPush.z * 0.34;
  float len = A.y*(0.96+seed*0.08), wid = A.z, cup = A.w, bend = B.x, r0 = B.y, y0 = B.z, tip = B.w;
  float u = q.x, v = q.y;
  /* a bud's petal is pointed; as it opens it fills out, broad above the middle
     with a round end and a small point */
  float shut = wid * (0.40*(1.0-v) + 0.9*sin(3.14159*pow(v,0.70))) * pow(max(1.0-v,0.0),0.26);
  float full = wid * mix(0.36, 1.02, smoothstep(0.0,0.58,v)) * pow(max(1.0-pow(v,3.4),0.0),0.60);
  float w = mix(shut, full, smoothstep(0.1, 0.9, ringC[ri]));
  float x = u*w, y = v*len;
  float z = cup*x*x + bend*v*v*len - 0.010*exp(-pow(u*3.4,2.0))*sin(3.14159*v);
  z += tip*pow(max(0.0,v-0.62),2.0)*len;
  /* each petal of a bud lies over the next, like the blades of a pinwheel */
  z += u*0.016*(1.0-ringC[ri])*smoothstep(0.0,0.3,v);
  z += sin(v*9.0+seed*20.0)*0.006*u*u*smoothstep(0.2,0.8,v);
  float ct = cos(tilt), st = sin(tilt);
  vec3 rad = vec3(dir.x, 0.0, -dir.y), side = vec3(-dir.y, 0.0, -dir.x), up = vec3(0.0,1.0,0.0);
  vec3 axis = up*ct + rad*st, inner = -rad*ct + up*st;
  return rad*r0 + up*y0 + axis*y + side*x + inner*z;
}`;

export class Lotus {
  group = new THREE.Group();
  private heart = new THREE.Group();
  private u = {
    ringA: { value: RINGS.map(() => new THREE.Vector4()) },
    ringB: { value: RINGS.map(() => new THREE.Vector4()) },
    ringC: { value: [0, 0, 0, 0] },
    uTime: { value: 0 },
    uPush: { value: new THREE.Vector3() },
    uAlive: { value: 0 },
    uGlow: { value: 0 },
  };
  private stem: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  private cup: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  private v = new THREE.Vector3();
  constructor(m: Model, mats: Record<string, THREE.Material>, withStem = true) {
    const mat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.4, metalness: 1, side: THREE.DoubleSide });
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader
        .replace("#include <common>", `#include <common>\n${HEAD}`)
        .replace(
          "#include <beginnormal_vertex>",
          `int ri = int(meta.x + 0.5);
          vec3 pp = petal(leaf, ri, meta.y, meta.z);
          vec2 lu = vec2(leaf.x > 0.9 ? leaf.x-0.05 : leaf.x+0.05, leaf.y);
          vec2 lv = vec2(leaf.x, leaf.y > 0.9 ? leaf.y-0.03 : leaf.y+0.03);
          vec3 du = (petal(lu, ri, meta.y, meta.z)-pp) * (leaf.x > 0.9 ? -1.0 : 1.0);
          vec3 dv = (petal(lv, ri, meta.y, meta.z)-pp) * (leaf.y > 0.9 ? -1.0 : 1.0);
          vec3 objectNormal = normalize(cross(du, dv) + vec3(1e-6));
          vLeaf = leaf; vRing = meta.x; vSeed = meta.z;`
        )
        .replace("#include <begin_vertex>", "vec3 transformed = pp;");
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vLeaf; varying float vRing; varying float vSeed; uniform float uAlive, uGlow;")
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
          /* life runs up each petal from the base, ring by ring */
          float life = smoothstep(0.0, 1.0, clamp(uAlive*2.6 - vRing*0.28 - vLeaf.y*0.9 - abs(vLeaf.x)*0.15, 0.0, 1.0));
          float vein = 0.5+0.5*cos((vLeaf.x*(1.0+0.35*(1.0-vLeaf.y)))*46.0);
          vein = pow(vein, 5.0) * (1.0-smoothstep(0.75,1.0,vLeaf.y)) * smoothstep(0.02,0.2,vLeaf.y);
          float tipc = smoothstep(0.30, 1.0, vLeaf.y + abs(vLeaf.x)*0.16);
          vec3 flesh = mix(vec3(0.90,0.80,0.52), vec3(0.90,0.60,0.58), smoothstep(0.0,0.40,vLeaf.y));
          flesh = mix(flesh, vec3(0.76,0.25,0.37), smoothstep(0.22,0.70,vLeaf.y + abs(vLeaf.x)*0.20)*0.72);
          flesh = mix(flesh, vec3(0.60,0.045,0.15), pow(tipc, 1.7)*0.92);
          /* a lotus petal is streaked along its length, finely, and never evenly */
          float streak = 0.5 + 0.5*sin(vLeaf.x*31.0 + 3.0*sin(vLeaf.x*7.0 + vSeed*20.0));
          flesh *= mix(vec3(1.0), vec3(0.93,0.80,0.83), streak*0.55*smoothstep(0.12,0.5,vLeaf.y));
          flesh *= mix(vec3(1.0), vec3(0.88,0.70,0.75), vein*0.52);
          vec3 bronzed = mix(vec3(0.56,0.31,0.12), vec3(0.23,0.09,0.03), vein*0.55 + (1.0-smoothstep(0.0,0.35,vLeaf.y))*0.5);
          diffuseColor.rgb = mix(bronzed, flesh, life);
          /* the ring above shades the one below it, most where they lie close */
          float over = vRing > 2.5 ? 0.34 : 0.62;
          float pAo = mix(0.22, 1.0, smoothstep(0.0, over, vLeaf.y + 0.10*abs(vLeaf.x)));
          pAo *= 1.0 - 0.62*(1.0-life)*smoothstep(0.15, 1.0, vLeaf.x);   /* the edge tucked under is in shade */`
        )
        .replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
          { /* the veins stand up a little */
            float vh = vein*0.00035*life;
            vec3 vS = dFdx(vViewPosition), vT = dFdy(vViewPosition);
            vec3 vA = cross(vT, normal), vB = cross(normal, vS);
            float vD = dot(vS, vA);
            normal = normalize(abs(vD)*normal + sign(vD)*(dFdx(vh)*vA + dFdy(vh)*vB));
          }`
        )
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(0.4, 0.52, life);")
        .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor = mix(1.0, 0.0, life);")
        .replace(
          "#include <aomap_fragment>",
          `#include <aomap_fragment>
          reflectedLight.indirectDiffuse *= pAo;
          reflectedLight.directDiffuse *= mix(0.34, 1.0, pAo);
          reflectedLight.indirectSpecular *= pAo * mix(0.72, 0.45, life);
          reflectedLight.directSpecular *= mix(0.45, 1.0, life);`
        )
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
          /* light held in the petal, strongest near the heart */
          totalEmissiveRadiance += flesh * life * (0.045 + 0.30*uGlow*(1.0-smoothstep(0.0,0.7,vLeaf.y)));`
        );
    };
    const petals = new THREE.Mesh(petalGeometry(), mat);
    petals.frustumCulled = false;
    this.group.add(petals);
    for (const k of ["pod", "seeds", "stamens"]) this.heart.add(new THREE.Mesh(m[k].geometry, mats[m[k].mat]));
    this.group.add(this.heart);
    const path = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.03, -0.8, 0.02), new THREE.Vector3(-0.09, -2.2, 0), new THREE.Vector3(0.12, -5, -0.2)]);
    this.stem = new THREE.Mesh(new THREE.TubeGeometry(path, 60, 0.042, 14), new THREE.MeshStandardMaterial({ color: "#4a3a12", roughness: 0.45, metalness: 0.75 }));
    this.stem.visible = withStem;
    // a lotus stalk is rough with small prickles, and reddens towards the flower
    const sp = this.stem.geometry.getAttribute("uv");
    const tint = new Float32Array(sp.count * 3);
    for (let i = 0; i < sp.count; i++) {
      const t = sp.getX(i);
      const n = 0.86 + 0.14 * Math.sin(t * 190 + sp.getY(i) * 12.6) * Math.sin(t * 47);
      const red = Math.pow(1 - clamp(t * 7), 2);
      tint.set([n * (1 + red * 0.75), n * (1 - red * 0.2), n * (1 - red * 0.1)], i * 3);
    }
    this.stem.geometry.setAttribute("color", new THREE.BufferAttribute(tint, 3));
    this.stem.material.vertexColors = true;
    const N = 420;
    const prick = new THREE.InstancedMesh(new THREE.ConeGeometry(0.0042, 0.017, 6), this.stem.material, N);
    const frames = path.computeFrenetFrames(200);
    const m4 = new THREE.Matrix4();
    const q4 = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const out = new THREE.Vector3();
    const one = new THREE.Vector3();
    for (let i = 0; i < N; i++) {
      const t = 0.02 + 0.62 * ((i + 0.5) / N);
      const a = i * 2.39996;
      const k = Math.round(t * 200);
      out.copy(frames.normals[k]).multiplyScalar(Math.cos(a)).addScaledVector(frames.binormals[k], Math.sin(a));
      q4.setFromUnitVectors(up, out);
      m4.compose(path.getPointAt(t).addScaledVector(out, 0.047), q4, one.setScalar(0.7 + 0.6 * Math.abs(Math.sin(i * 7.3))));
      prick.setMatrixAt(i, m4);
    }
    this.stem.add(prick);
    // the receptacle the petals grow from, so an open ring never shows a hole
    const prof = [[0, -0.15], [0.05, -0.14], [0.1, -0.1], [0.145, -0.045], [0.15, 0], [0.135, 0.045], [0.1, 0.085], [0, 0.1]].map(([x, y]) => new THREE.Vector2(x, y));
    this.cup = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), new THREE.MeshStandardMaterial({ color: "#6b4418", roughness: 0.4, metalness: 1 }));
    this.group.add(this.stem, this.cup);
  }

  /** `bloom` runs 0..4: one unit for each ring, outermost first. `part`: the inner rings make way for something. */
  update(f: Frame, bloom: number, alive: number, glow: number, part = 0) {
    RINGS.forEach((r, i) => {
      const b = ramp(bloom, i * 0.86, i * 0.86 + 1.42);
      const v = r.bud.map((a, k) => lerp(a, r.open[k], b));
      this.u.ringA.value[i].set(((v[0] + part * [0, 3, 10, 22][i]) * Math.PI) / 180, v[1], v[2], v[3]);
      this.u.ringB.value[i].set(v[4], v[5], v[6], v[7]);
      this.u.ringC.value[i] = b;
    });
    const open = clamp(bloom / 4);
    this.heart.scale.setScalar(lerp(0.55, 1.15, open));
    this.heart.position.y = lerp(0.1, 0.12, open);
    const quick = smooth(clamp(alive * 1.6));
    this.stem.material.color.copy(BRONZE_STEM).lerp(GREEN_STEM, quick);
    this.stem.material.metalness = lerp(0.8, 0, quick);
    this.stem.material.roughness = lerp(0.4, 0.62, quick);
    this.cup.scale.setScalar(lerp(0.74, 1, smooth(clamp(open * 3))));
    this.cup.material.color.copy(BRONZE_CUP).lerp(GREEN_CUP, quick);
    this.cup.material.metalness = 1 - quick;
    this.cup.material.roughness = lerp(0.35, 0.6, quick);
    this.u.uTime.value = f.still ? 0 : f.time;
    this.u.uAlive.value = alive;
    this.u.uGlow.value = glow;
    if (!f.still) {
      this.v.setFromMatrixPosition(this.group.matrixWorld).project(f.camera);
      const dx = (f.px - this.v.x) * f.aspect;
      const dy = f.py - this.v.y;
      const d = Math.hypot(dx, dy);
      const s = d < 1.1 ? 1 - d / 1.1 : 0;
      const p = this.u.uPush.value;
      const rot = this.group.rotation.y;
      const a = Math.atan2(dy, dx) - rot;
      const e = Math.min(1, f.dt * 5);
      p.x += (Math.cos(a) - p.x) * e;
      p.y += (Math.sin(a) - p.y) * e;
      p.z += (s * open - p.z) * e;
    }
  }
}

/** The phone, with the app's own screen on it. */
export class Phone {
  group = new THREE.Group();
  private screen: THREE.Mesh<THREE.ShapeGeometry, THREE.MeshBasicMaterial>;
  private shine: THREE.MeshStandardMaterial;
  private turn = { uOver: { value: null as THREE.Texture | null }, uTurn: { value: 0 } };
  private pages: (THREE.Texture | undefined)[] = [];
  private page = 0;
  private to = 0;
  /** A nudge from the page that has just turned, for whoever moves the phone. */
  kick = 0;
  constructor(m: Model, mats: Record<string, THREE.Material>) {
    for (const k in m) this.group.add(new THREE.Mesh(m[k].geometry, mats[m[k].mat]));
    const w = 0.679;
    const h = 1.46;
    const r = 0.108;
    const s = new THREE.Shape();
    s.moveTo(-w / 2 + r, -h / 2);
    s.lineTo(w / 2 - r, -h / 2);
    s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
    s.lineTo(w / 2, h / 2 - r);
    s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
    s.lineTo(-w / 2 + r, h / 2);
    s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
    s.lineTo(-w / 2, -h / 2 + r);
    s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
    const g = new THREE.ShapeGeometry(s, 20);
    const p = g.getAttribute("position");
    const uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      uv[i * 2] = p.getX(i) / w + 0.5;
      uv[i * 2 + 1] = p.getY(i) / h + 0.5;
    }
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    const face = new THREE.MeshBasicMaterial({ color: "#fbf3e3", toneMapped: false });
    // a page of the app slides in over the last one, as it does on an iPhone
    face.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.turn);
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform sampler2D uOver; uniform float uTurn;")
        .replace("#include <map_fragment>", `#ifdef USE_MAP
          vec4 page = texture2D(map, vec2(min(1.0, vMapUv.x + 0.28*uTurn), vMapUv.y));
          if (uTurn > 0.0) {
            float e = 1.0 - uTurn, d = e - vMapUv.x;
            page.rgb *= 1.0 - uTurn*(0.12 + 0.30*exp(-max(d, 0.0)*16.0));
            if (d < 0.0) page = texture2D(uOver, vec2(-d, vMapUv.y));
          }
          diffuseColor *= page;
        #endif`);
    };
    this.screen = new THREE.Mesh(g, face);
    this.screen.position.z = 0.0466;
    this.shine = new THREE.MeshStandardMaterial({ color: "#000", metalness: 0, roughness: 0.3, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false });
    const glass = new THREE.Mesh(g, this.shine);
    glass.position.z = 0.0474;
    const pill = new THREE.Mesh(new THREE.CapsuleGeometry(0.0205, 0.082, 6, 18), new THREE.MeshBasicMaterial({ color: "#000" }));
    pill.rotation.z = Math.PI / 2;
    pill.scale.z = 0.02;
    pill.position.set(0, h / 2 - 0.047, 0.0471);
    this.group.add(this.screen, glass, pill);
  }
  /** Show only what is higher than y. */
  above(y: number) {
    const p = [new THREE.Plane(new THREE.Vector3(0, 1, 0), -y)];
    this.group.traverse((o) => {
      if (o instanceof THREE.Mesh) (o.material as THREE.Material).clippingPlanes = p;
    });
  }
  /** All the pages it can show; those not loaded yet are left out. */
  setPages(p: (THREE.Texture | undefined)[]) {
    this.pages = p;
    this.turn.uTurn.value = 0;
    const now = p[this.to] ?? p[0];
    if (now) this.setScreen(now);
    this.page = p[this.to] ? this.to : 0;
  }
  /** Go to a page. True while one is turning. */
  turnTo(n: number, ms: number, still = false) {
    this.to = n;
    this.kick *= Math.exp(-ms / 260);
    const u = this.turn.uTurn;
    const next = this.pages[n];
    if (u.value === 0 && n !== this.page && next) {
      if (still) {
        this.page = n;
        this.setScreen(next);
        return false;
      }
      // forward: the new one comes in over this one; back: this one slides off the older one
      const on = this.pages[this.page]!;
      this.back = n < this.page;
      this.page = n;
      this.p = 0;
      u.value = this.back ? 1 : 1e-4;
      this.turn.uOver.value = this.back ? on : next;
      this.setScreen(this.back ? next : on);
      this.kick = this.back ? 1 : -1;
    }
    if (u.value > 0) {
      this.p = Math.min(1, this.p + ms / 620);
      const e = 1 - (1 - this.p) ** 3.4;
      u.value = Math.max(1e-4, this.back ? 1 - e : e);
      if (this.p >= 1) {
        u.value = 0;
        this.setScreen(this.pages[this.page]!);
      }
      return true;
    }
    return false;
  }
  private back = false;
  private p = 0;
  setScreen(t: THREE.Texture) {
    if (this.screen.material.map === t) return;
    const first = !this.screen.material.map;
    this.screen.material.map = t;
    this.screen.material.color.set("#ffffff");
    if (first) this.screen.material.needsUpdate = true;
  }
}
