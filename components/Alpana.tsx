/*
 * The same drawing as the wall on the first page: rings of petals in rice paste,
 * each line a little unsure of itself. Drawn from the middle outward when it
 * comes into view (globals.css, .alpana).
 */
const TAU = Math.PI * 2;
const wob = (i: number) => Math.sin(i * 12.9898) * 0.5 + Math.sin(i * 4.1414) * 0.5;
const at = (r: number, a: number) => `${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`;

function petals(n: number, r0: number, r1: number, turn = 0) {
  let d = "";
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + turn, w = TAU / n / 2, tip = r1 + wob(i + n) * 2.4;
    d += `M${at(r0, a - w)}C${at(r0 + (r1 - r0) * 0.62, a - w * 1.08)} ${at(tip - 5, a - w * 0.5)} ${at(tip, a)}C${at(tip - 5, a + w * 0.5)} ${at(r0 + (r1 - r0) * 0.62, a + w * 1.08)} ${at(r0, a + w)}`;
  }
  return d;
}
function ring(r: number) {
  let d = "";
  for (let i = 0; i <= 90; i++) d += `${i ? "L" : "M"}${at(r + wob(i % 90) * 0.7, (i / 90) * TAU)}`;
  return d + "Z";
}
export const RINGS = [ring(150), petals(16, 156, 232), petals(16, 156, 210, TAU / 32), ring(262), petals(32, 268, 330), ring(352), petals(48, 360, 428), ring(442), petals(64, 448, 500)];
export const DOTS = [[32, 246, 3.4], [64, 341, 2.7]] as const;

export default function Alpana({ className = "" }: { className?: string }) {
  return (
    <svg className={`alpana ${className}`} viewBox="-505 -505 1010 1010" aria-hidden focusable="false">
      {RINGS.map((d, i) => <path key={i} d={d} pathLength={1} style={{ "--i": i } as React.CSSProperties} />)}
      {DOTS.map(([n, r, s], k) => (
        <g key={k} style={{ "--i": 3 + k * 2 } as React.CSSProperties}>
          {Array.from({ length: n }, (_, i) => <circle key={i} cx={(r * Math.cos(((i + 0.5) / n) * TAU)).toFixed(1)} cy={(r * Math.sin(((i + 0.5) / n) * TAU)).toFixed(1)} r={s + wob(i) * 0.5} />)}
        </g>
      ))}
    </svg>
  );
}
