// The outer lands on both sides of the old map: how high the ground is, the roads, and where soldiers walk and hide there.
// East (+x): harbor on the beach, airfield on the hill. West (-x): fishing village with a lighthouse, jungle on the hill.
import { clamp, lerp, smooth, fbm } from './util.js';
import { placeAt } from './places.js';

export const EDGE = 208, PLATEAU = 24, QUAY = { x0: 104, x1: 182, z0: 30, z1: 81, y: 1.9 }, LIGHT = { x: -176, z: 58, y: 4.4 }, RUNWAY = { x: 150, z0: -132, z1: -292, w: 9 }, TEMPLE = { x: -178, z: -165 };
const ROADS = [[54, -158, 112, -158, 3], [54, -128, 84, -128, 3], [84, -128, 112, -140, 3], [112, -118, 112, -262, 3], [112, -158, 150, -158, 3], [112, -262, 150, -262, 3], [112, -118, 118, -40, 3], [118, -40, 118, 32, 3], [146, -200, 178, -200, 3], [-54, -28, -90, 28, 0], [-92, 28, -180, 28, 2.6], [-140, 28, -140, 50, 2.2]];
export function wildRoad(x, z) { let m = 0; for (const [a, b, c, d, w] of ROADS) { if (!w || x < Math.min(a, c) - 5 || x > Math.max(a, c) + 5 || z < Math.min(b, d) - 5 || z > Math.max(b, d) + 5) continue; const dx = c - a, dz = d - b, t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz), 0, 1); m = Math.max(m, smooth(w + .7, w - .5, Math.hypot(x - a - dx * t, z - b - dz * t))); } if (x > QUAY.x0 && x < QUAY.x1 && z > QUAY.z0 - 4 && z < QUAY.z1) m = Math.max(m, smooth(QUAY.z0 - 4, QUAY.z0, z)); return m; }
// h = what the old map's own formula says; changed only outside the old map
export function wildH(x, z, h) {
  const ax = Math.abs(x); if (ax < 80) return h;
  const top = smooth(82, 104, ax) * smooth(-100, -120, z); if (top > 0) { let y = PLATEAU + smooth(-304, -340, z) * 9; if (x < 0) { const calm = Math.max(smooth(15, 11, Math.hypot(x - TEMPLE.x, z - TEMPLE.z)), 0); y += (fbm(x * .035 + 3, z * .035 + 9, 3) - .5) * 5 * (1 - calm); } else y += (fbm(x * .06, z * .06, 3) - .5) * .8 * smooth(RUNWAY.w, RUNWAY.w + 8, Math.abs(x - RUNWAY.x)); h = lerp(h, y, top); }
  if (x > 0) { const q = smooth(QUAY.x0 - .8, QUAY.x0 + .8, x) * smooth(QUAY.x1 + .8, QUAY.x1 - .8, x) * smooth(QUAY.z0 - 14, QUAY.z0, z) * smooth(QUAY.z1 + .8, QUAY.z1 - .8, z); h = lerp(h, QUAY.y, q); }
  else { const d = Math.hypot(x - LIGHT.x, z - LIGHT.z); if (d < 20) h = lerp(h, LIGHT.y, smooth(17, 6, d)); }
  return h + smooth(EDGE - 12, EDGE + 18, ax) * 15 * smooth(100, 40, z);
}

// Where soldiers fight in each land. at: is this spot in the land? n = crossroads, l = which ones are joined, posts: x, z, nearest crossroads.
// gate: where each team comes in [x, z, first crossroads]: 0 = Gorillas, 1 = Orangutans.
const hill = s => ({ name: s > 0 ? 'the east hill' : 'the west hill', at: (x, z) => x * s > 84 && z > -108 && z <= -4, n: [[108, -18], [108, -48], [136, -34], [136, -70], [108, -84], [168, -52]].map(([x, z]) => [x * s, z]), l: [[1, 2], [0, 2, 4], [0, 1, 3, 5], [2, 4, 5], [1, 3], [2, 3]],
  posts: [[100, -44, 1], [118, -52, 1], [129, -40, 2], [146, -36, 2], [128, -74, 3], [145, -76, 3], [100, -88, 4], [117, -90, 4], [160, -58, 5], [177, -50, 5]].map(([x, z, k]) => [x * s, z, k]), gate: [[104 * s, 4, 0], [122 * s, -104, 4]] });
export const LANDS = [
  { name: 'the harbor', at: (x, z) => x > 84 && z > -4, n: [[118, 14], [118, 36], [118, 70], [146, 36], [146, 70], [174, 36], [174, 70]], l: [[1], [0, 2, 3], [1, 4], [1, 4, 5], [2, 3, 6], [3, 6], [4, 5]],
    posts: [[111, 33, 1], [125, 39, 1], [111, 66, 2], [124, 73.5, 2], [139, 34, 3], [152, 39, 3], [139.5, 73, 4], [153, 67, 4], [178.5, 40, 5], [168, 33, 5], [178.5, 67, 6], [167.5, 73.5, 6]], gate: [[96, 24, 0], [184, 12, 5]] },
  { name: 'the fishing village', at: (x, z) => x < -84 && z > -4, n: [[-98, 28], [-119, 28], [-140, 28], [-162, 28], [-140, 49], [-116, 52], [-162, 49]], l: [[1], [0, 2, 5], [1, 3, 4], [2, 6], [2, 5, 6], [1, 4], [3, 4]],
    posts: [[-106, 24.5, 0], [-112, 31.5, 1], [-126, 24.5, 1], [-133, 31.5, 2], [-147, 24.6, 2], [-153, 31.4, 3], [-170, 25, 3], [-134, 53, 4], [-147, 52, 4], [-109, 55, 5], [-122, 49, 5], [-168, 45, 6]], gate: [[-90, 40, 0], [-172, 49, 6]], also: [-187, 27, 3] },
  { name: 'the airfield', at: (x, z) => x > 84 && z < -108, n: [[112, -158], [112, -200], [112, -240], [150, -158], [150, -200], [150, -240], [150, -276], [172, -200]], l: [[1, 3], [0, 2, 4], [1, 5], [0, 4], [1, 3, 5, 7], [2, 4, 6], [5], [4]],
    posts: [[105, -164, 0], [119, -152, 0], [118, -206, 1], [105, -195, 1], [106, -246, 2], [120, -236, 2], [142, -150, 3], [161, -164, 3], [140, -206, 4], [160, -192, 4], [139, -246, 5], [161, -236, 5], [141, -280, 6], [160, -272, 6], [174, -190.5, 7], [174, -209.5, 7]], gate: [[92, -134, 0], [168, -294, 6]] },
  { name: 'the jungle', at: (x, z) => x < -84 && z < -108, n: [[-102, -138], [-122, -160], [-145, -178], [-145, -214], [-118, -206], [-172, -212], [-150, -258], [-116, -250], [-170, -184]], l: [[1], [0, 2, 4], [1, 3, 8], [2, 4, 5, 6], [1, 3, 7], [3, 8], [3, 7], [4, 6], [2, 5]],
    posts: [[-96, -146, 0], [-112, -134, 0], [-129, -153, 1], [-115, -166, 1], [-152, -171, 2], [-138, -186, 2], [-152, -221, 3], [-138, -207, 3], [-111, -199, 4], [-125, -213, 4], [-179, -205, 5], [-166, -219, 5], [-157, -251, 6], [-143, -265, 6], [-109, -257, 7], [-123, -243, 7]], gate: [[-92, -128, 0], [-150, -294, 6]] },
  hill(1), hill(-1)];
export const landAt = (x, z) => x > 400 ? placeAt(x).land?.(x, z) || null : Math.abs(x) < 84 ? null : LANDS.find(L => L.at(x, z)) || null;
export function routeIn(L, a, b) { const from = { [a]: -1 }, q = [a]; while (q.length) { const n = q.shift(); if (n === b) break; for (const k of L.l[n]) if (!(k in from)) { from[k] = n; q.push(k); } } const r = []; for (let n = b; n !== -1 && n !== undefined; n = from[n]) r.unshift(n); return r; }
