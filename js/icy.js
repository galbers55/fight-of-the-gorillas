// The arctic: how high the snow is, where the frozen lake and the big mountain are, and where soldiers walk and hide.
import { clamp, lerp, smooth, fbm, noise } from './util.js';
export const CX = 1300, HALF = 360, STEP = 3, LAKE = { x: 0, z: 10, r: 44 }, PEAK = { x: 122, z: -108, r: 92, y: 74 }, CAMP = { x: 0, z: 98 };
export const AREAS = [['the frozen lake', 0, 8], ['the igloo village', -108, 78], ['the ice field', 108, 76], ['the snow station', -96, -104],
  ['the crashed plane', 222, 26], ['the hot springs', 0, -212], ['the ice castle', 0, 214], ['the lumber camp', -222, -14]];
export const POOLS = [[-12.5, -224, 5.2], [12.5, -223, 4.4], [-13, -200, 4.2], [12, -200, 5.6]]; // hot water: place, size
// igloos: place and turn; huts too, so that their floors are level
export const IGLOOS = [[-84, 100, .6], [-134, 98, -.5], [-120, 60, 2.2], [-92, 50, 3.6], [-140, 70, -1.4], [-70, 74, 1.7], [-104, 104, 0], [28, 40, 1.2], [-30, 34, -.9], [-26, -22, 3.9], [31, -18, 2.4], [80, 96, .4], [136, 62, -1.2], [92, 52, 2.7], [-60, -92, 1.6], [-124, -84, -1.7], [40, 112, .9], [-42, 116, -.7], [196, 176, 2.4], [178, 196, 1.2], [210, 196, 3.4], [-190, 186, .7], [-206, 168, 2], [-186, -186, -.6], [-206, -170, -1.8], [-172, 92, 1.5], [84, -226, .4], [168, 84, -.9]];
const LEVEL = [...IGLOOS.map(q => [q[0] + Math.sin(q[2]) * 1.2, q[1] + Math.cos(q[2]) * 1.2, 5.5, 9.5]), [-96, -121, 5, 10], [-118, -108, 4.5, 9], [-74, -112, 4.5, 9], ...POOLS.map(([u, v, r]) => [u, v, r + 1, r + 5]), [-234.5, -26, 5, 9.5], [-209.5, -26, 4.5, 9], [-234.5, -2, 4.5, 9], [234.5, 14, 8, 11], [209.5, 38, 6, 10]];
const FLAT = [[CAMP.x, CAMP.z, 9], [-4, -96, 9], ...AREAS.slice(1).map(a => [a[1], a[2], 34])];
const ridge = (x, z, o) => { let s = 0, a = .56, w = 1; for (let i = 0; i < o; i++) { let r = 1 - Math.abs(noise(x + i * 17.3, z - i * 9.1) * 2 - 1); r *= r; s += r * a * w; w = clamp(r * 1.9, 0, 1); a *= .5; const t = x * 1.72 + z * 1.18; z = z * 1.72 - x * 1.18; x = t; } return s; };
function raw(u, v) {
  let h = 2.6 + (fbm(u * .017 + 5, v * .017 + 5, 4) - .5) * 9 + (fbm(u * .085, v * .085, 2) - .5) * .7;
  for (const [x, z, r] of FLAT) { const k = smooth(r * 1.6, r * .7, Math.hypot(u - x, v - z)); if (k) h = lerp(h, 2.4 + (h - 2.4) * .3, k); }
  const pk = Math.hypot(u - PEAK.x, v - PEAK.z) / PEAK.r + (noise(u * .03 + 3, v * .03) - .5) * .3; if (pk < 1) { const k = 1 - pk; h += PEAK.y * k * k * (1.5 - .5 * k) * (.5 + .75 * ridge(u * .02 + 7, v * .02, 5)); }
  const e = Math.cbrt(Math.abs(u) ** 3 + Math.abs(v) ** 3) + (noise(u * .017 + 9, v * .017) - .5) * 56, m = smooth(272, 470, e); if (m > 0) { const q = ridge(u * .0085 + 40, v * .0085 + 40, 5); h += m * (30 + 165 * q) + smooth(274, 324, e) * 7 * noise(u * .06, v * .06); }
  const q = Math.hypot(u - LAKE.x, v - LAKE.z) + (noise(u * .05, v * .05 + 7) - .5) * 9; return lerp(h, 0, smooth(LAKE.r + 12, LAKE.r - 3, q));
}
export const outer = raw; // the far mountains, only to look at
// The ground is stored once, so what you see and what you stand on are exactly the same.
const N = HALF * 2 / STEP + 1; let G = null;
function grid() { G = new Float32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) G[j * N + i] = raw(i * STEP - HALF, j * STEP - HALF); for (const [u, v, a, b] of LEVEL) { const at = (i, j) => G[j * N + i], ci = Math.round((u + HALF) / STEP), cj = Math.round((v + HALF) / STEP), y = at(ci, cj); for (let j = cj - 4; j <= cj + 4; j++) for (let i = ci - 4; i <= ci + 4; i++) { const k = j * N + i; G[k] = lerp(G[k], y, smooth(b, a, Math.hypot(i * STEP - HALF - u, j * STEP - HALF - v))); } } return G; }
export function icyH(x, z) { const g = G || grid(), a = clamp((x - CX + HALF) / STEP, 0, N - 1.001), b = clamp((z + HALF) / STEP, 0, N - 1.001), i = a | 0, j = b | 0, s = a - i, t = b - j, k = j * N + i, h0 = g[k], h1 = g[k + 1], h2 = g[k + N], h3 = g[k + N + 1]; return s + t < 1 ? h0 + (h1 - h0) * s + (h2 - h0) * t : h3 + (h2 - h3) * (1 - s) + (h1 - h3) * (1 - t); }
export const iceAt = (u, v) => smooth(LAKE.r - 1, LAKE.r - 6, Math.hypot(u - LAKE.x, v - LAKE.z) + (noise(u * .05, v * .05 + 7) - .5) * 9);

// 3 x 3 crossroads in every area, with two hiding spots next to each. Orangutans hide there, Gorillas come from the south.
const jig = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return (s - Math.floor(s) - .5) * 2; };
export const COVER = []; // u, v, kind (0 = snow wall, 1 = ice block, 2 = igloo)
export const ICY = AREAS.map(([name, cu, cv], q) => { const n = [], l = [], posts = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const u = cu + (i - 1) * 25 + jig(i + q * 9, j) * 5, v = cv + (1 - j) * 24 + jig(j + 5, i + q * 7) * 5, k = j * 3 + i; n.push([CX + u, v]); l.push([i && k - 1, i < 2 && k + 1, j && k - 3, j < 2 && k + 3].filter(w => w !== false && w !== 0 || (w === 0 && ((i === 1 && j === 0) || (i === 0 && j === 1)))));
    for (const s of [-1, 1]) { const pu = u + s * (6.5 + jig(k, s + q) * 1.5), pv = v - 3 + jig(k + 3, s * 2 + q) * 2; posts.push([CX + pu, pv, k]); COVER.push([pu, pv + 1.15, (k + (s > 0 ? 1 : 0) + q) % 3 === 0 ? 1 : 0]); } }
  return { name, cu, cv, at: () => false, n, l, posts, gate: [[CX + cu, cv + 40, 1], [CX + cu, cv - 40, 7]] }; });
export const icyLand = (x, z) => ICY.reduce((b, L) => { const d = Math.hypot(x - CX - L.cu, z - L.cv); return d < b[0] ? [d, L] : b; }, [1e9, null])[1];
