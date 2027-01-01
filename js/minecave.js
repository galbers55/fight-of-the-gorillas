// The shape of the mine under the lobby: only numbers, no pictures. Counted from the middle of the lobby (x 600, z 0), in metres.
// The cave is a row of tunnels and halls. Change a tunnel here and the rock, the floor and the walls you bump into all follow.
import { noise, rng, clamp } from './util.js';
export const HALL = [2.5, 14.5, 8.9, 15], DOOR = [7.2, 9.6], MOUTH = [10.05, 12.55], CUT = 2.35; // the brick hall: x from, to, z from, to. door from the lobby: x. mouth of the mine: z
// path: [x, floor height, z] ..., r = half as wide, top = how high, k = which ores grow here
export const PATHS = {
  way: { r: 1.8, top: 2.9, p: [[6, 0, 11.3], [1, 0, 11.3], [-2.4, -.5, 13.2], [-4.6, -1.5, 18]] },
  down: { r: 1.75, top: 2.9, p: [[-4.6, -1.5, 18], [-4.2, -2, 22.5], [-1, -3.6, 28], [3, -5, 35]] },
  west: { r: 1.6, top: 2.7, p: [[1, -5, 38], [-6, -6, 42.5], [-13, -7, 44]] },
  deep: { r: 1.6, top: 2.7, p: [[3, -5, 40], [2.5, -6.6, 46.5], [5, -8.4, 52], [9, -10, 58]] },
  back: { r: 1.6, top: 2.7, p: [[9, -10, 58], [16, -9.4, 54.5], [18.6, -7.6, 46], [16.5, -5.6, 37], [12, -3.8, 29], [5, -2.6, 23.2], [-3, -2, 21.8]] },
};
export const CAVES = { lockers: { c: [-4.8, -1.5, 18], r: 3.7, top: 3.5 }, big: { c: [3, -5, 37], r: 7.6, top: 6.6 }, gold: { c: [-13, -7, 44.5], r: 4.9, top: 4.8 }, gem: { c: [9, -10, 58.5], r: 5.6, top: 5.6 } };
const parts = []; for (const k in PATHS) { const q = PATHS[k]; for (let i = 1; i < q.p.length; i++) parts.push({ a: q.p[i - 1], b: q.p[i], r: q.r, top: q.top, dome: 1.3 }); } for (const k in CAVES) { const q = CAVES[k]; parts.push({ a: q.c, b: q.c, r: q.r, top: q.top, dome: q.r * .62 }); }
// d = how far inside the rock (below 0 = free space), y = floor, top = how high the roof is above the floor
function field(x, z) { let d = 99, W = 0, y = 0, top = 0, dome = 0; for (const s of parts) { const dx = s.b[0] - s.a[0], dz = s.b[2] - s.a[2], L = dx * dx + dz * dz, t = L ? clamp(((x - s.a[0]) * dx + (z - s.a[2]) * dz) / L, 0, 1) : 0, q = Math.hypot(x - s.a[0] - dx * t, z - s.a[2] - dz * t) - s.r, w = Math.exp(-2.4 * Math.min(q, 12)); const h = clamp(.5 + (q - d) / 1.4, 0, 1); d = q + (d - q) * h - .7 * h * (1 - h); W += w; y += w * (s.a[1] + (s.b[1] - s.a[1]) * t); top += w * s.top; dome += w * s.dome; }
  const far = clamp((CUT - .6 - x) / 2, 0, 1); d += ((noise(x * .55 + 40, z * .55 + 40) - .5) * .9 + (noise(x * 1.7 + 9, z * 1.7 + 70) - .5) * .28) * (x > CUT ? 0 : 1) * (z < 14 ? far : 1); return [d, y / W, top / W, dome / W]; }
// ---------- the grid: worked out once ----------
export const STEP = .5, GX = CUT - 23 * 1, NX = 88, NZ = 118, GZ = 8.35; // the line x = CUT lies on the grid
const D = new Float32Array(NX * NZ), Y = new Float32Array(NX * NZ), T = new Float32Array(NX * NZ); { for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = GX + i * STEP, z = GZ + j * STEP, [d, y, top, dome] = field(x, z), k = j * NX + i, q = clamp(-d / dome, 0, 1); D[k] = d; Y[k] = y + (noise(x * 1.3, z * 1.3) - .5) * .12 * clamp((CUT - 1 - x) / 2 + (z > 16 ? 1 : 0), 0, 1); T[k] = top * (.66 + .34 * (1 - (1 - q) ** 2.4)) + (noise(x * .8 + 5, z * .8) - .5) * .5 * clamp((CUT - x) / 2 + (z > 16 ? 1 : 0), 0, 1); } }
const at = (A, x, z) => { const u = clamp((x - GX) / STEP, 0, NX - 1.001), v = clamp((z - GZ) / STEP, 0, NZ - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * NX + i; return (A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + NX] * (1 - a) + A[k + NX + 1] * a) * b; };
export const caveD = (x, z) => at(D, x, z), caveH = (x, z) => at(Y, x, z), caveT = (x, z) => at(T, x, z);
// is this spot in the mine or its hall? (the skate park lies next to it)
export const inMine = (x, z) => z > 8.72 && (x > -12.6 || z > 30.7);
export const mineH = (x, z) => x > CUT && z < HALL[3] + .3 ? 0 : caveH(x, z);
// the floor, the walls and the roof as a net of corners. Corners in the rock are pulled back to the edge, so the walls run smooth
export function net() {
  const pos = [], id = new Map(), cells = [], edge = new Map(), g = (x, z) => { const e = .2, a = (caveD(x + e, z) - caveD(x - e, z)) / (2 * e), b = (caveD(x, z + e) - caveD(x, z - e)) / (2 * e), L = Math.hypot(a, b) || 1; return [a / L, b / L]; };
  const v = (i, j) => { const k = j * NX + i; if (id.has(k)) return id.get(k); let x = GX + i * STEP, z = GZ + j * STEP; const cut = z < 19, on = cut && Math.abs(x - CUT) < .01, bad = D[k] >= 0; if (bad) for (let t = 0; t < 4; t++) { const [a, b] = g(x, z), d = caveD(x, z); if (!on) x = cut ? Math.min(CUT, x - a * d) : x - a * d; z -= b * d; } const n = pos.length; pos.push({ x, z, edge: bad }); id.set(k, n); return n; };
  // the cut only counts in the hall: further back the tunnels may run east of it
  const ok = (i, j) => { const x = GX + (i + .5) * STEP, z = GZ + (j + .5) * STEP; return !(x > CUT && z < 19) && [0, 1, NX, NX + 1].some(q => D[j * NX + i + q] < 0); };
  for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) if (ok(i, j)) { const a = v(i, j), b = v(i + 1, j), c = v(i + 1, j + 1), d = v(i, j + 1); cells.push([a, b, c, d]); for (const [p, q] of [[a, b], [b, c], [c, d], [d, a]]) { const r = q * 1e5 + p; if (edge.has(r)) edge.delete(r); else edge.set(p * 1e5 + q, [p, q]); } }
  // walk along the edges, so every wall is one long band
  const next = new Map(); for (const [p, q] of edge.values()) if (!(pos[p].z < 19 && Math.abs(pos[p].x - CUT) < .02 && Math.abs(pos[q].x - CUT) < .02)) { if (!next.has(p)) next.set(p, []); next.get(p).push(q); } const bands = [], starts = new Set([...next.keys()]); for (const l of next.values()) for (const q of l) starts.delete(q);
  const run = s => { const o = [s]; let p = s; while (next.get(p)?.length) { p = next.get(p).pop(); o.push(p); if (p === s) break; } if (o.length > 2) bands.push(o); }; for (const s of starts) run(s); for (const s of next.keys()) while (next.get(s).length) run(s);
  return { pos, cells, bands, out: g };
}
// ---------- where the ores grow ----------
const MIX = { top: { iron: 52, silver: 36, gold: 12 }, gold: { silver: 15, gold: 52, ruby: 33 }, gem: { gold: 22, ruby: 40, diamond: 38 } };
export function oreSpots(rails) { const r = rng(4711), out = [], roll = m => { let w = r() * Object.values(m).reduce((a, b) => a + b, 0); for (const k in m) if ((w -= m[k]) < 0) return k; return Object.keys(m)[0]; };
  const grow = (n, mix, x, z, R) => { for (let i = 0, t = 0; i < n && t < 3000; t++) { const a = r() * 6.283, q = Math.sqrt(r()) * R, px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q, d = caveD(px, pz), wall = false; if (wall ? d > .06 || d < -.1 : d > -.5 || d < -1.5) continue; if (out.some(o => Math.hypot(o.x - px, o.z - pz) < 1.7) || rails(px, pz) < 1.1) continue; out.push({ x: px, y: Math.min(...[[0, 0], [.25, 0], [-.25, 0], [0, .25], [0, -.25]].map(([a, b]) => caveH(px + a, pz + b))), z: pz, k: roll(MIX[mix]), s: 1.05 + r() * .4, wall, yaw: r() * 6.28 }); i++; } };
  grow(3, 'top', -2.5, 25.5, 3.5); grow(14, 'top', 3, 37, 8.5); grow(10, 'gold', -13, 44.5, 5.6); grow(11, 'gem', 9, 58.5, 6.2); grow(3, 'gold', 18, 48, 4); grow(3, 'top', 14, 33, 4); return out; }
