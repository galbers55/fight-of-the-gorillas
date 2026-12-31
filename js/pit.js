// The arena: how high the ground is (flat sand, then the rows of seats), and where soldiers walk and hide.
import { clamp } from './util.js';
export const CX = 760, RX = 44, RZ = 56, WALL = 5, ROWS = 16, ROW = .032, RISE = .62; // half width and length of the sand, wall height, rows of seats
export const ell = (u, v) => Math.hypot(u / RX, v / RZ);
export const pitH = (x, z) => { const e = ell(x - CX, z); return e <= 1.008 ? 0 : WALL + clamp(Math.floor((e - 1.008) / ROW), 0, ROWS) * RISE; };
const N = [[-23, 28], [0, 29], [23, 28], [-27, 0], [27, 0], [-23, -28], [0, -29], [23, -28]], LINK = [[1, 3], [0, 2, 3, 4], [1, 4], [0, 5, 1, 6], [2, 7, 1, 6], [3, 6], [5, 7, 3, 4], [4, 6]];
export const COVER = []; // u, v, kind (0 = fallen column, 1 = stone block, 2 = wooden shield wall)
const posts = []; N.forEach(([u, v], k) => { for (const [s, w] of k === 3 || k === 4 ? [[-1, -9], [1, -2], [-1, 7]] : [[-1, -2.5], [1, -3]]) { const pu = u + s * (k === 3 || k === 4 ? 5 : 6.8), pv = v + w; posts.push([CX + pu, pv, k]); COVER.push([pu, pv + 1.2, (k + (s > 0 ? 1 : 0) + (w > 0 ? 1 : 0)) % 3]); } });
export const PIT = { name: 'the arena', aim: 'arena', at: () => false, n: N.map(([u, v]) => [CX + u, v]), l: LINK, posts, gate: [[CX, 51, 1], [CX, -51, 6]] };
export const pitLand = () => PIT;
