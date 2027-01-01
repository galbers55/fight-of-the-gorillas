// The side rooms of the lobby: where they are, the smooth shapes of the skate park floor, and helpers to build walls, signs and lights.
// Everything here is counted from the middle of the lobby (x 600, z 0), in metres.
import { inMine, mineH } from './minecave.js';
export const LX = 600;
export const ROOM = { shop: [-23.5, -12.9, -10, -1.2], hang: [-26, -12.9, -.9, 12], park: [-62, -26.3, -10, 12], skate: [-38, -12.9, 12.3, 30] }; // x from, x to, z from, z to
export const DOORS = { shop: [-5.1, -2.9], hang: [-.6, 1.8], park: [2, 6], skate: [-22, -17], h: 2.5 }; // shop, hang and park: z from, to. skate: x from, to
export const LAVA = -30.5; // west of this line the parkour floor is lava
export const roomAt = (x, z) => { x -= LX; if (inMine(x, z)) return 'mine'; for (const k in ROOM) { const r = ROOM[k]; if (x > r[0] - .2 && x < r[1] + .2 && z > r[2] - .2 && z < r[3] + .2) return k; } return ''; };

// ---------- the skate park floor: how high it is at every spot ----------
export const QP = { r: 2.2, h: 1.6 }; const reach = Math.sqrt(QP.r ** 2 - (QP.r - QP.h) ** 2);
export const SK = { west: -36, east: -14.9, box: { x0: -30, x1: -27.8, x2: -25.4, x3: -23.2, z0: 19, z1: 23, h: .7 }, hump: { x: -20, z: 25, r: 2.3, h: .65 }, bank: { x0: -33.4, x1: -17.4, z0: 27.6, z1: 30, h: 1.3 }, reach };
export const curve = d => d <= 0 ? QP.h : d >= reach ? 0 : QP.r - Math.sqrt(QP.r ** 2 - (reach - d) ** 2); // d = how far from the top edge
export const skateH = (x, z) => { const r = ROOM.skate; if (x < r[0] - .3 || x > r[1] || z < r[2] || z > r[3] + .3) return 0; let h = Math.max(curve(x - SK.west), curve(SK.east - x)); const b = SK.box, u = SK.hump, k = SK.bank;
  if (z > b.z0 && z < b.z1 && x > b.x0 && x < b.x3) h = Math.max(h, b.h * Math.min(1, (x - b.x0) / (b.x1 - b.x0), (b.x3 - x) / (b.x3 - b.x2)));
  const q = Math.hypot(x - u.x, z - u.z) / u.r; if (q < 1) h = Math.max(h, u.h * (.5 + .5 * Math.cos(q * Math.PI))); if (z > k.z0 && x > k.x0 && x < k.x1) h = Math.max(h, (z - k.z0) / (k.z1 - k.z0) * k.h); return h; };
export const lobbyH = (x, z) => inMine(x - LX, z) ? mineH(x - LX, z) : z > 12.3 ? skateH(x - LX, z) : 0;
export const RAILS = [[[-30.5, .42, 26], [-23, .42, 26]], [[-32, .38, 15.6], [-25, .38, 15.6]], [[-27.9, 1.05, 21], [-21.6, .4, 21]]]; // from, to: the last one goes down over the box
