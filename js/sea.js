// The Atlantis map: how deep the sea is, where the island and the sunken city are, and where soldiers swim and hide.
// The water is always at height 0, so everything below 0 is under water.
import { clamp, lerp, smooth, fbm, noise } from './util.js';
export const CX = 2100, HALF = 240, STEP = 3, DECK = 1.9, SHIP = 108; // the two ships: how high the deck is, how far from the middle
export const AREAS = [['the great temple', -80, 46], ['the coral garden', 80, 46], ['the sunken ships', 80, -46], ['the lost palace', -80, -46], ['the island', 0, 0]];
export const STATUES = [[0, 74], [0, -74]];
const ridge = (x, z, o) => { let s = 0, a = .56, w = 1; for (let i = 0; i < o; i++) { let r = 1 - Math.abs(noise(x + i * 17.3, z - i * 9.1) * 2 - 1); r *= r; s += r * a * w; w = clamp(r * 1.9, 0, 1); a *= .5; const t = x * 1.72 + z * 1.18; z = z * 1.72 - x * 1.18; x = t; } return s; };
function raw(u, v) {
  let h = -14 + (fbm(u * .02 + 3, v * .02 + 8, 4) - .5) * 11 + (fbm(u * .11, v * .11, 2) - .5) * 1.1;
  const d = Math.hypot(u, v), e = Math.cbrt(Math.abs(u) ** 3 + Math.abs(v) ** 3); h += smooth(105, 150, d) * smooth(235, 175, e) * 13 * ridge(u * .016 + 11, v * .016 + 4, 4) - smooth(150, 225, e) * 20; // reefs, and then it gets very deep
  for (const [, x, z] of AREAS.slice(0, 4)) { const k = smooth(52, 30, Math.hypot(u - x, v - z)); if (k) h = lerp(h, -13.2 + (h + 14) * .16, k); } for (const [x, z] of STATUES) { const k = smooth(16, 7, Math.hypot(u - x, v - z)); if (k) h = lerp(h, -15.6, k); } for (const s of [-1, 1]) { const k = smooth(30, 18, Math.hypot(u * 1.4, v - s * SHIP)); if (k) h = lerp(h, Math.min(h, -11), k); }
  const r = d + (noise(u * .045 + 20, v * .045 + 20) - .5) * 11 * smooth(20, 34, d), land = r < 33 ? lerp(2.1, 2.5, smooth(33, 24, r)) : r < 46 ? lerp(-1.1, 2.1, smooth(46, 33, r)) : -1.1 - (r - 46) * .1 - (r - 46) ** 2 * .012; // the island
  return Math.max(h, Math.min(land, h + 40)) ;
}
export const outer = raw; const N = HALF * 2 / STEP + 1; let G = null; const grid = () => { G = new Float32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) G[j * N + i] = raw(i * STEP - HALF, j * STEP - HALF); return G; };
export function seaH(x, z) { const g = G || grid(), a = clamp((x - CX + HALF) / STEP, 0, N - 1.001), b = clamp((z + HALF) / STEP, 0, N - 1.001), i = a | 0, j = b | 0, s = a - i, t = b - j, k = j * N + i, h0 = g[k], h1 = g[k + 1], h2 = g[k + N], h3 = g[k + N + 1]; return s + t < 1 ? h0 + (h1 - h0) * s + (h2 - h0) * t : h3 + (h2 - h3) * (1 - s) + (h1 - h3) * (1 - t); }

// 3 x 3 crossroads in every area, with two hiding spots next to each
const jig = (a, b) => { const s = Math.sin(a * 91.7 + b * 233.1) * 43758.5453; return (s - Math.floor(s) - .5) * 2; };
export const COVER = []; // u, v, kind (0 = broken wall, 1 = fallen column, 2 = coral rock, 3 = low wall on the island)
export const SEAS = AREAS.map(([name, cu, cv], q) => { const isle = q === 4, n = [], l = [], posts = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const w = isle ? 0 : 5, u = cu + (i - 1) * (isle ? 19 : 25) + jig(i + q * 9, j) * w, v = cv + (1 - j) * (isle ? 19 : 24) + jig(j + 5, i + q * 7) * w, k = j * 3 + i; n.push([CX + u, v]); const L = []; if (i) L.push(k - 1); if (i < 2) L.push(k + 1); if (j) L.push(k - 3); if (j < 2) L.push(k + 3); l.push(isle ? L.filter(m => !(k === 4 && (m === 3 || m === 5)) && !(m === 4 && (k === 3 || k === 5))) : L); /* the side walls of the house have no doors */
    if (isle && k === 4) continue; for (const s of [-1, 1]) { const pu = isle ? u + (i === 1 ? s * 6 : s * 3.4) : u + s * (6.5 + jig(k, s + q) * 1.5), pv = isle ? v + (i === 1 ? 0 : jig(k, s) * 2) + s * .6 : v - 3 + jig(k + 3, s * 2 + q) * 2; posts.push([CX + pu, pv, k]); COVER.push([pu, pv + 1.15, isle ? 3 : [0, 2, 2, 1][q] === 2 && k % 2 ? 2 : (k + (s > 0 ? 1 : 0)) % 2]); } }
  return { name, cu, cv, at: () => false, n, l, posts, gate: [[CX + cu, cv + (isle ? 50 : 42), 1], [CX + cu, cv - (isle ? 50 : 42), 7]] }; });
export const seaLand = (x, z) => SEAS.reduce((b, L) => { const d = Math.hypot(x - CX - L.cu, z - L.cv); return d < b[0] ? [d, L] : b; }, [1e9, null])[1];
