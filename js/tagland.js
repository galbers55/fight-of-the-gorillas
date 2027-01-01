// The three small maps of Infection Tag: where they are and how high the ground is. They are only used in this mode.
// Everything is measured from the middle of its map: u = east, v = south.
import { clamp, lerp, smooth, fbm } from './util.js';
export const WOODS = 4200, METRO = 4500, ROOMS = 4800, LOW = -1.05, RISE = 1.2; // LOW = how deep the train tracks are, RISE = the whole station is lifted this much (the game thinks that ground below 0 is under water)
export const TAGMAPS = ['tagwoods', 'tagmetro', 'tagrooms'];

// ---------- the old camp in the woods ----------
export const CAMP = { half: 24, fire: [3, 4], cabin: [-13, -11, .35], path: [[3, 4, -9, -6], [3, 4, 21, 9], [3, 4, -6, 21], [3, 4, 12, -17]] };
const near = (u, v, [a, b, c, d]) => { const dx = c - a, dz = d - b, t = clamp(((u - a) * dx + (v - b) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(u - a - dx * t, v - b - dz * t); };
export const pathAt = (u, v) => { let m = smooth(4.6, 3, Math.hypot(u - CAMP.fire[0], v - CAMP.fire[1]) + (fbm(u * .5, v * .5, 2) - .5) * 1.6); for (const p of CAMP.path) m = Math.max(m, smooth(1.5, .7, near(u, v, p) + (fbm(u * .35 + 9, v * .35, 2) - .5) * 1.5)); return m; };
export function woodsRaw(u, v) { let h = 2 + (fbm(u * .06 + 3, v * .06 + 8, 3) - .5) * 3.4 + (fbm(u * .3, v * .3 + 4, 2) - .5) * .35; h = lerp(h, 2, smooth(7.5, 4, Math.hypot(u - CAMP.fire[0], v - CAMP.fire[1]))); h = lerp(h, 2.15, smooth(8, 5.2, Math.hypot(u - CAMP.cabin[0], v - CAMP.cabin[1]))); h -= pathAt(u, v) * .09; const e = Math.max(Math.abs(u), Math.abs(v)) - 27; return h + smooth(0, 30, e) * 9; }
let WG = null; const N = 133, ST = .5, W0 = 33; // worked out once per spot, so what you see and what you stand on are the same
export function woodsH(x, z) { WG ||= new Float32Array(N * N).fill(NaN); const at = (i, j) => { const k = j * N + i; let h = WG[k]; if (h !== h) h = WG[k] = woodsRaw(i * ST - W0, j * ST - W0); return h; }, a = clamp((x - WOODS + W0) / ST, 0, N - 1.001), b = clamp((z + W0) / ST, 0, N - 1.001), i = a | 0, j = b | 0, s = a - i, t = b - j, h0 = at(i, j), h1 = at(i + 1, j), h2 = at(i, j + 1), h3 = at(i + 1, j + 1); return s + t < 1 ? h0 + (h1 - h0) * s + (h2 - h0) * t : h3 + (h2 - h3) * (1 - s) + (h1 - h3) * (1 - t); }

// ---------- the subway station: two platforms, two tracks, a parked train you can run through, and a hallway behind it ----------
export const SUB = { edge: 4.3, end: 24, wall: 12, hall: 18, far: 32, train: [1.3, 4.22, 15] };
export const metroH = (x, z) => metroRaw(x, z) + RISE;
export function metroRaw(x, z) { const u = x - METRO, v = Math.abs(z), [t0, t1, tl] = SUB.train; if (u > t0 && u <= SUB.edge && v < tl) return 0; if (u > -SUB.edge && u < SUB.edge) return LOW;
  if (u <= -SUB.edge) return v > 26.9 && v < 31.1 && u > -12 ? lerp(LOW, 0, smooth(-5, -8.6, u)) : 0; // a slope from the tracks up to the hallway
  return v > SUB.end ? lerp(0, LOW, clamp((v - SUB.end) / 3.4, 0, 1)) : 0; } // platform 2 slopes down to the tracks at both ends

const flat = () => 0, none = () => false;
export const TAGPLACES = {
  tagwoods: { cx: WOODS, x0: WOODS - 27.6, x1: WOODS + 27.6, z0: -23.6, z1: 23.6, top: 5.6, h: woodsH, wet: none },
  tagmetro: { cx: METRO, x0: METRO - 22, x1: METRO + 16, z0: -33, z1: 33, top: 3 + RISE, h: metroH, wet: none, inside: true },
  tagrooms: { cx: ROOMS, x0: ROOMS - 18, x1: ROOMS + 18, z0: -14, z1: 14, top: 2, h: flat, wet: none, inside: true },
};
