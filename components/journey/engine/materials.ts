import * as THREE from "three";

/*
 * Every solid thing uses the same recipe: a standard material, plus the shadow
 * and wear that Blender baked into each vertex. Hollows darken and dull, worn
 * edges brighten and polish, which is what makes cast metal look cast.
 */

type Opts = {
  color: string;
  /** Colour in the hollows. */
  deep?: string;
  metal?: number;
  rough?: number;
  /** How much wear polishes the edges. */
  worn?: number;
  env?: number;
  side?: THREE.Side;
  /** Fine unevenness: how strong, and how small. Hammer marks, brush lines, weave. */
  grain?: [number, number];
};

export function baked(o: Opts): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    color: o.color,
    metalness: o.metal ?? 0,
    roughness: o.rough ?? 0.5,
    envMapIntensity: o.env ?? 1,
    side: o.side ?? THREE.FrontSide,
  });
  const deep = new THREE.Color(o.deep ?? o.color).multiplyScalar(o.deep ? 1 : 0.3);
  const worn = o.worn ?? 0.5;
  const grain = o.grain;
  m.onBeforeCompile = (s) => {
    s.uniforms.uDeep = { value: deep };
    s.uniforms.uWorn = { value: worn };
    s.uniforms.uGrain = { value: new THREE.Vector2(...(grain ?? [0, 1])) };
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec4 baked;\nvarying vec2 vBaked;\nvarying vec3 vAt;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvBaked = baked.xy;\nvAt = position;");
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec2 vBaked; varying vec3 vAt; uniform vec3 uDeep; uniform float uWorn; uniform vec2 uGrain;
        float gh(vec3 p){ p = fract(p*vec3(0.1031,0.1030,0.0973)); p += dot(p, p.yxz+33.33); return fract((p.x+p.y)*p.z); }
        float gn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
          return mix(mix(mix(gh(i),gh(i+vec3(1,0,0)),f.x),mix(gh(i+vec3(0,1,0)),gh(i+vec3(1,1,0)),f.x),f.y),
                     mix(mix(gh(i+vec3(0,0,1)),gh(i+vec3(1,0,1)),f.x),mix(gh(i+vec3(0,1,1)),gh(i+vec3(1,1,1)),f.x),f.y),f.z); }`
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float bAo = vBaked.x;
        float bEdge = smoothstep(0.5, 0.72, vBaked.y);
        float bHollow = clamp((1.0 - bAo) * 1.05 + smoothstep(0.5, 0.34, vBaked.y) * 0.55, 0.0, 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, uDeep, bHollow * 0.82);
        diffuseColor.rgb *= 1.0 + bEdge * 0.35 * uWorn;
        #ifdef GRAIN
          /* handling leaves the metal uneven: duller here, brighter there */
          float gPatch = gn(vAt*uGrain.y*0.09) * 0.65 + gn(vAt*uGrain.y*0.31) * 0.35;
          diffuseColor.rgb *= 0.86 + 0.24*gPatch;
        #endif`
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        #ifdef GRAIN
          vec3 gP = vAt*uGrain.y;
          float g0 = gn(gP) + 0.5*gn(gP*2.7);
          vec3 gS = dFdx(vViewPosition), gT = dFdy(vViewPosition);
          vec3 gA = cross(gT, normal), gB = cross(normal, gS);
          float gDet = dot(gS, gA);
          vec3 gG = sign(gDet) * (dFdx(g0)*gA + dFdy(g0)*gB);
          normal = normalize(abs(gDet)*normal + gG*uGrain.x);
        #endif`
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
        roughnessFactor += bHollow * 0.28 - bEdge * 0.12 * uWorn;
        #ifdef GRAIN
          roughnessFactor += (gPatch - 0.5) * 0.22;
        #endif
        roughnessFactor = clamp(roughnessFactor, 0.05, 1.0);`
      )
      .replace(
        "#include <aomap_fragment>",
        `#include <aomap_fragment>
        float bShade = mix(0.12, 1.0, bAo);
        reflectedLight.indirectDiffuse *= bShade;
        reflectedLight.indirectSpecular *= bShade * bShade;
        reflectedLight.directSpecular *= mix(0.4, 1.0, bAo);`
      );
  };
  if (grain) m.defines = { ...m.defines, GRAIN: "" };
  m.customProgramCacheKey = () => (grain ? "baked-grain" : "baked");
  return m;
}

/** The metals and stuffs, by the names the Blender script gives them. */
export function palette(kind: "red" | "white" | "black", fine = true): Record<string, THREE.Material> {
  const env = 1;
  const g = (a: number, b: number): { grain?: [number, number] } => (fine ? { grain: [a, b] } : {});
  return {
    gold: baked({ color: "#f6bd63", deep: "#5a2208", metal: 1, rough: kind === "white" ? 0.2 : 0.27, worn: 0.6, env: kind === "black" ? 1.75 : env, ...g(0.0006, 46) }),
    bronze: baked({ color: "#d79a55", deep: "#3a1707", metal: 1, rough: 0.3, worn: 0.8, env }),
    brass: baked({ color: "#d9a55a", deep: "#33200c", metal: 1, rough: 0.27, worn: 0.8, env, ...g(0.0005, 120) }),
    steel: baked({ color: "#cfd2d9", deep: "#1b1c22", metal: 1, rough: 0.25, worn: 0.7, env, ...g(0.00075, 58) }),
    skin: baked({ color: "#e4d8c0", deep: "#7c6547", metal: 0, rough: 0.78, worn: 0.2, env, side: THREE.DoubleSide, ...g(0.0011, 70) }),
    rope: baked({ color: "#e6dcc8", deep: "#5d4d38", metal: 0, rough: 0.9, worn: 0.3, env }),
    cloth: baked({ color: "#b5161a", deep: "#2c0304", metal: 0, rough: 0.72, worn: 0.3, env, side: THREE.DoubleSide, ...g(0.0008, 300) }),
    kumkum: baked({ color: "#c1121f", deep: "#6d0710", metal: 0, rough: 0.75, worn: 0, env }),
    marigold: baked({ color: "#ff7a05", deep: "#8f2500", metal: 0, rough: 0.72, worn: 0.5, env, side: THREE.DoubleSide }),
    marigold2: baked({ color: "#ffb41a", deep: "#a04a00", metal: 0, rough: 0.72, worn: 0.5, env, side: THREE.DoubleSide }),
    leaf: baked({ color: "#4f7a2a", deep: "#16290c", metal: 0, rough: 0.5, worn: 0.3, env, side: THREE.DoubleSide }),
    "lacquer-red": baked({ color: "#c01d14", deep: "#3a0504", metal: 0, rough: 0.16, worn: 0.3, env: env * 1.2 }),
    "lacquer-yellow": baked({ color: "#f0b01c", deep: "#6e4206", metal: 0, rough: 0.16, worn: 0.3, env: env * 1.2 }),
    "lacquer-green": baked({ color: "#1d5a2f", deep: "#07200f", metal: 0, rough: 0.16, worn: 0.3, env: env * 1.2 }),
    "lacquer-black": baked({ color: "#120c0a", deep: "#000000", metal: 0, rough: 0.2, worn: 0, env }),
    ash: baked({ color: "#f2efe9", deep: "#aaa6a0", metal: 0, rough: 0.95, worn: 0, env }),
    pod: baked({ color: "#dcae35", deep: "#5e7a24", metal: 0, rough: 0.55, worn: 0.6, env }),
    seed: baked({ color: "#8a5a1d", deep: "#3b2409", metal: 0, rough: 0.5, worn: 0.4, env }),
    stamen: baked({ color: "#ffd166", deep: "#c26a17", metal: 0, rough: 0.5, worn: 0.6, env }),
    titanium: baked({ color: "#d8c7ae", deep: "#3a322a", metal: 1, rough: 0.32, worn: 0.4, env }),
    glass: new THREE.MeshStandardMaterial({ color: "#070505", metalness: 0, roughness: 0.08 }),
    backglass: baked({ color: "#6d1712", deep: "#220504", metal: 0.2, rough: 0.35, worn: 0.2, env }),
  };
}
