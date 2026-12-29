import * as THREE from "three";

/*
 * Metal only looks like metal when it has something to reflect. Each world has
 * its own room of soft panels, turned into a reflection map once at start-up:
 * a red hall with a warm window, a white morning, and a dark night with a moon.
 */

type Panel = { at: [number, number, number]; size: [number, number]; color: string; power: number };

function room(renderer: THREE.WebGLRenderer, top: string, mid: string, low: string, level: number, panels: Panel[]) {
  const s = new THREE.Scene();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(20, 48, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        a: { value: new THREE.Color(top) },
        b: { value: new THREE.Color(mid) },
        c: { value: new THREE.Color(low) },
        k: { value: level },
      },
      vertexShader: "varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader:
        "varying vec3 d; uniform vec3 a,b,c; uniform float k; void main(){ float h = normalize(d).y; vec3 col = h > 0.0 ? mix(b,a,pow(h,0.6)) : mix(b,c,pow(-h,0.5)); gl_FragColor = vec4(col*k,1.0); }",
    })
  );
  s.add(dome);
  for (const p of panels) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(p.size[0], p.size[1]),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(p.color).multiplyScalar(p.power), side: THREE.DoubleSide })
    );
    m.position.set(...p.at);
    m.lookAt(0, 0, 0);
    s.add(m);
  }
  const gen = new THREE.PMREMGenerator(renderer);
  const tex = gen.fromScene(s, 0.012, 0.1, 60).texture;
  gen.dispose();
  s.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    }
  });
  return tex;
}

/** The red hall alone, for pages that need no other. */
export const redRoom = (renderer: THREE.WebGLRenderer) =>
  room(renderer, "#ffcf9e", "#8a5238", "#24120c", 0.66, [
    { at: [-7, 7, 8], size: [6, 7], color: "#fff0d8", power: 9 },
    { at: [9, 3, 5], size: [2.2, 10], color: "#ffd9a0", power: 6 },
    { at: [-10, -1, 1], size: [1.4, 11], color: "#ffb070", power: 4 },
    { at: [2, 11, -3], size: [10, 2.4], color: "#ffe9cc", power: 5 },
    { at: [4, -8, 6], size: [7, 2], color: "#e08a55", power: 1.5 },
    { at: [0, 1, -12], size: [16, 5], color: "#c2714a", power: 1.2 },
  ]);

export function rooms(renderer: THREE.WebGLRenderer) {
  return {
    red: redRoom(renderer),
    white: room(renderer, "#ffffff", "#e9e2d8", "#b9ad9c", 0.95, [
      { at: [-7, 8, 7], size: [7, 6], color: "#ffffff", power: 6 },
      { at: [9, 5, 4], size: [2.4, 9], color: "#fff6e6", power: 4 },
      { at: [-8, 0.6, 7], size: [1.6, 9], color: "#2b1a0e", power: 0.5 },
      { at: [6.5, -0.5, 8], size: [1.2, 9], color: "#2b1a0e", power: 0.5 },
      { at: [0, -2.4, 10], size: [22, 1.8], color: "#4a2c16", power: 0.5 },
      { at: [0, 3, -11], size: [20, 1.6], color: "#5b3a20", power: 0.5 },
    ]),
    black: room(renderer, "#1b2030", "#0b0b10", "#050304", 0.5, [
      { at: [8, 7, 3], size: [3.4, 7], color: "#dfe9ff", power: 7 },
      { at: [-9, 2, 2], size: [1.1, 12], color: "#b8c8ee", power: 5 },
      { at: [-3, 9, 7], size: [6, 1.6], color: "#eef2ff", power: 3.2 },
      { at: [5, -5, 8], size: [6, 1.4], color: "#ff6a3c", power: 1.5 },
      { at: [0, 2, -12], size: [2, 12], color: "#8da0d0", power: 1.6 },
    ]),
  };
}
