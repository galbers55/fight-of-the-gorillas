// Makes everything you can see solid. The hand-made boxes in world.js cover most things; this reads the real shapes of the wrecks,
// boats, cars and roofs and remembers every top you could stand on and every side you could bump into that has no box yet.
import * as THREE from 'three';
import { placeAt } from './places.js';
import { groundH, floorH, nearSolids } from './world.js';

const S = .2, R = .25, tops = new Map(), sides = new Set(), OX = 1200, OZ = 2000, cell = (x, z) => (Math.floor(x / S) + OX) * 4096 + Math.floor(z / S) + OZ, row = y => Math.floor(y / R) + 32;
const covered = (x, y, z) => { for (const s of nearSolids(x, z)) { if (s.noWalk || s.off) continue; const dx = x - s.x, dz = z - s.z; if (Math.abs(y - s.y) < s.hy + .1 && Math.abs(dx * s.c - dz * s.s) < s.hx + .12 && Math.abs(dx * s.s + dz * s.c) < s.hz + .12) return true; } return false; };

export function scanShapes(roots, skip, add) { // add: a new place came in, keep what we already know
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), M = new THREE.Matrix4(), I = new THREE.Matrix4(), low = new Map(); if (!add) { tops.clear(); sides.clear(); }
  const ground = (k, x, z) => { let g = low.get(k); if (g === undefined) low.set(k, g = groundH(x, z)); return g; };
  const put = (x, y, z, flat) => {
    const k = cell(x, z), g = ground(k, x, z);
    if (y < g + .15) return;
    if (flat) { let l = tops.get(k); if (l) for (let i = 0; i < l.length; i++) if (Math.abs(l[i] - y) < .12) { if (y > l[i]) l[i] = y; return; } if (floorH(x, z, y - .38) > y - .15) return; if (!l) tops.set(k, l = []); l.push(y); }
    else { const q = k * 512 + row(y); if (sides.has(q) || covered(x, y, z)) return; sides.add(q); }
  };
  const inside = (s, p, flat) => { const dx = p.x - s.x, dz = p.z - s.z; return (flat ? s.y + s.hy > p.y - .15 && s.y + s.hy < p.y + .38 : Math.abs(p.y - s.y) < s.hy + .1) && Math.abs(dx * s.c - dz * s.s) < s.hx + (flat ? .02 : .12) && Math.abs(dx * s.s + dz * s.c) < s.hz + (flat ? .02 : .12); }, pb = new THREE.Vector3(), pc = new THREE.Vector3();
  const boxed = flat => { pb.copy(a).add(b); pc.copy(a).add(c); for (const s of nearSolids(a.x, a.z)) if (!s.off && !s.noWalk && inside(s, a, flat) && inside(s, pb, flat) && inside(s, pc, flat)) return true; return false; }; // a box already covers this whole piece
  const tri = () => {
    const P = placeAt(a.x); if (a.x < P.x0 || a.x > P.x1 || a.z > P.z1 + 1 || a.z < P.z0 - 2) return; b.sub(a); c.sub(a); n.crossVectors(b, c); const area = n.length() / 2; if (area < .0015) return; const up = n.y / (area * 2), flat = up > .5; if (up < -.6 || (!flat && area < .02)) return;
    if (boxed(flat)) return; const m = Math.min(160, Math.ceil(b.length() / .13)), w = Math.min(160, Math.ceil(c.length() / .13));
    for (let i = 0; i <= m; i++) for (let j = 0, e = Math.floor(w * (1 - i / m)); j <= e; j++) { const u = i / m, v = j / w; put(a.x + b.x * u + c.x * v, a.y + b.y * u + c.y * v, a.z + b.z * u + c.z * v, flat); }
  };
  for (const r of roots) r.updateMatrixWorld(true);
  const walk = o => { if (skip.has(o)) return; if (o.isMesh && o.name && !o.material.transparent && !o.material.alphaTest) { const p = o.geometry.attributes.position, ix = o.geometry.index, N = ix ? ix.count : p.count, C = o.isInstancedMesh ? o.count : 1; for (let q = 0; q < C; q++) { M.copy(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(q, I); M.multiply(I); } for (let t = 0; t < N; t += 3) { a.fromBufferAttribute(p, ix ? ix.getX(t) : t).applyMatrix4(M); b.fromBufferAttribute(p, ix ? ix.getX(t + 1) : t + 1).applyMatrix4(M); c.fromBufferAttribute(p, ix ? ix.getX(t + 2) : t + 2).applyMatrix4(M); tri(); } } } for (const k of o.children) walk(k); };
  for (const r of roots) walk(r); return [tops.size, sides.size];
}
// The height you stand on: the ground, the boxes and every real surface.
export function standH(x, z, feet) { let h = floorH(x, z, feet); const l = tops.get(cell(x, z)); if (l) for (const y of l) if (y > h && y <= feet + .5) h = y; return h; }
const bar = (x, z, lo, hi) => { const k = cell(x, z) * 512; for (let r = row(lo); r <= row(hi); r++) if (sides.has(k + r)) return true; return false; };
// Is something in the way of your body at this spot?
export function inTheWay(x, z, feet, rad, tall) { const lo = feet + .55, hi = feet + Math.max(.6, tall); return bar(x, z, lo, hi) || bar(x + rad, z, lo, hi) || bar(x - rad, z, lo, hi) || bar(x, z + rad, lo, hi) || bar(x, z - rad, lo, hi); }
// Can a hand hold on here?
export function holdH(x, y, z, slack) { const k = cell(x, z), l = tops.get(k); if (l) for (const t of l) if (y < t + slack && y > t - .22) return Math.max(t, y); return sides.has(k * 512 + row(y)) ? y : null; }
// The lowest ceiling above your chest, so your head can't go up through a floor.
export function ceilH(x, z, feet, tall) { let h = 1e9; for (const s of nearSolids(x, z)) { if (s.off || s.noWalk || s.board) continue; const lo = s.y - s.hy; if (lo >= h || lo < feet + tall * .55) continue; const dx = x - s.x, dz = z - s.z; if (Math.abs(dx * s.c - dz * s.s) <= s.hx && Math.abs(dx * s.s + dz * s.c) <= s.hz) h = lo; } return h; }
