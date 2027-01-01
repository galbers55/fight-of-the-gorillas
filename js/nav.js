// Finds a way around walls for the robot rat (and for apes that run away inside buildings): a grid that is only looked at where somebody walks.
import { pushOut } from './world.js';
import { standH, inTheWay, ceilH } from './shape.js';
const S = .6; let seen = new Map();
export const navReset = () => { seen = new Map(); };
// can something stand in this square, coming from height y? gives the floor height or null
function cell(i, k, y, rad) { const key = i + ',' + k + ',' + Math.round(y * 2.5); let h = seen.get(key); if (h !== undefined) return h; const x = i * S, z = k * S, f = standH(x, z, y + .15); h = f; if (Math.abs(f - y) > .62) h = null; else { const q = { x, z }; pushOut(q, f, rad, 1.3, true); if (Math.hypot(q.x - x, q.z - z) > .12 || inTheWay(x, z, f, .2, 1.2) || ceilH(x, z, f, 1.1) - f < 1.05) h = null; } if (seen.size > 60000) seen.clear(); seen.set(key, h); return h; }
export function findPath(a, b, rad = .34, max = 1400) { // a, b: { x, y, z }. gives a list of points, maybe only part of the way
  const k0 = [Math.round(a.x / S), Math.round(a.z / S)], k1 = [Math.round(b.x / S), Math.round(b.z / S)], H = (i, k, y) => Math.hypot(i - k1[0], k - k1[1]) + Math.abs(y - b.y) * 3, open = [], got = new Map(), id = (i, k, y) => i + ',' + k + ',' + Math.round(y / 1.5);
  const push = n => { let i = open.push(n) - 1; while (i) { const p = i - 1 >> 1; if (open[p].f <= n.f) break; open[i] = open[p]; i = p; } open[i] = n; }, pop = () => { const r = open[0], n = open.pop(); if (open.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= open.length) break; if (c + 1 < open.length && open[c + 1].f < open[c].f) c++; if (open[c].f >= n.f) break; open[i] = open[c]; i = c; } open[i] = n; } return r; };
  const s = { i: k0[0], k: k0[1], y: a.y, g: 0, f: 0, h: H(...k0, a.y), up: null }; push(s); got.set(id(s.i, s.k, s.y), 0); let best = s, n = 0;
  while (open.length && n++ < max) { const c = pop(); if (c.old) continue; if (c.h < best.h) best = c; if (c.h < 1.5) break; for (let q = 0; q < 8; q++) { const dx = [1, -1, 0, 0, 1, 1, -1, -1][q], dz = [0, 0, 1, -1, 1, -1, 1, -1][q], i = c.i + dx, k = c.k + dz, y = cell(i, k, c.y, rad); if (y === null || q > 3 && (cell(c.i + dx, c.k, c.y, rad) === null || cell(c.i, c.k + dz, c.y, rad) === null)) continue; const g = c.g + (q > 3 ? 1.414 : 1) + Math.abs(y - c.y) * 1.5, key = id(i, k, y); if (got.has(key) && got.get(key) <= g) continue; got.set(key, g); const h = H(i, k, y); push({ i, k, y, g, h, f: g + h * 1.25, up: c }); } }
  const P = []; for (let c = best; c.up; c = c.up) P.push({ x: c.i * S, y: c.y, z: c.k * S }); return P.reverse();
}
export function straight(a, b, rad = .34) { const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(L / .4); let y = a.y; for (let i = 1; i <= n; i++) { const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n, h = cell(Math.round(x / S), Math.round(z / S), y, rad); if (h === null) return false; y = h; } return Math.abs(y - b.y) < 1; }
