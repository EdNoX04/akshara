import * as THREE from "three";

export const TAU = Math.PI * 2;
export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => t * t * (3 - 2 * t);
/** 0 before a, 1 after b, eased between. */
export const ramp = (x: number, a: number, b: number) => smooth(clamp((x - a) / (b - a)));
/** Frame-rate independent easing towards a target; `ms` is the time constant. */
export const follow = (dt: number, ms: number) => 1 - Math.exp(-dt / ms);

/** A damped spring, for things that hang, swing and twist. */
export class Spring {
  x = 0;
  v = 0;
  constructor(public k: number, public c: number) {}
  step(dt: number, target = 0) {
    // small fixed steps keep it stable at any frame rate
    let left = Math.min(dt, 0.05);
    while (left > 0) {
      const h = Math.min(left, 0.004);
      this.v += (-(this.x - target) * this.k - this.v * this.c) * h;
      this.x += this.v * h;
      left -= h;
    }
    return this.x;
  }
}

export type Frame = {
  /** Where the story is: the beat's number, with fractions between beats. */
  T: number;
  time: number;
  dt: number;
  /** Eased pointer, -1..1, y up. */
  px: number;
  py: number;
  /** Raw pointer speed this frame, in the same units per second. */
  pvx: number;
  pvy: number;
  /** Scroll speed in screens per second. */
  sv: number;
  aspect: number;
  mobile: boolean;
  still: boolean;
  /** The pointer has moved in the last few seconds. */
  held: boolean;
  camera: THREE.PerspectiveCamera;
  ray: THREE.Raycaster;
};
