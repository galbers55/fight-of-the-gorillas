// The spawn mod: put a tank, helicopter, jet, truck or something to hide behind right in front of you.
import * as THREE from 'three';
import { placeAt, deep } from './places.js';
import { groundH, floorH, pushOut, dropSolid } from './world.js';
const S = Math.PI;
const sea = (name, far, x, z, deep = 1) => ({ name, far, deep, spots: [[-x, -z], [x, -z], [-x, z], [x, z], [0, 0]] }); // deep = how much water it needs
export const SPAWN = {
  boat: sea('Motorboat', 6, 1.1, 2.9), ski: sea('Jet ski', 4, .5, 1.4), sub: sea('Submarine', 6.5, 1.1, 2.9, 4), plane: sea('Seaplane', 9, 4.5, 3), whirl: sea('Water helicopter', 8, 1.6, 2.8), // far = how far in front of you, spots = places that must be free, most = how many can stand around at once
  tank: { name: 'Tank', far: 6.5, spots: [[-1.4, -2.5], [1.4, -2.5], [-1.4, 2.5], [1.4, 2.5], [0, 0]] }, heli: { name: 'Helicopter', far: 8, spots: [[0, -2.7], [0, 2], [0, 6.5], [-2.5, 0], [2.5, 0], [0, 0]] }, jet: { name: 'Jet', far: 10.5, spots: [[0, -6.5], [0, -3], [0, 0], [0, 6], [-4.5, 3], [4.5, 3]] },
  jeep: { name: 'Jeep', far: 4.5, spots: [[-.7, -1.6], [.7, -1.6], [-.7, 1.6], [.7, 1.6], [0, 0]] }, truck: { name: 'Truck', far: 6.5, spots: [[-1, -3], [1, -3], [-1, 2.8], [1, 2.8], [0, 0]] }, barricade: { name: 'Barricade', far: 3, spots: [[0, 0]] }, sandbags: { name: 'Sandbags', far: 2.6, spots: [[-1.2, 0], [0, 0], [1.2, 0]] }, crate: { name: 'Crate', far: 2.6, spots: [[0, 0]] }, barrel: { name: 'Barrel', far: 2.4, spots: [[0, 0]] },
};
export const spawnable = x => Object.keys(SPAWN).filter(k => deep(x) ? !['tank', 'heli', 'jet', 'truck'].includes(k) : !SPAWN[k].deep); // what the mod menu shows here
const CARS = ['boat', 'ski', 'sub', 'plane', 'whirl', 'tank', 'heli', 'jet', 'jeep', 'truck'], MOST = { car: 6, prop: 14 }, isCar = k => CARS.includes(k);

export function makeSpawner(scene, W, drive, fx, audio) {
  const { Batch, box, xform, addSolid, mats } = W.kit, cyl = (r0, r1, h, n = 10) => new THREE.CylinderGeometry(r0, r1, h, n), made = {}, out = new Map(), next = { car: 0, prop: 0 };
  // how the things you cannot drive look, and the boxes that make them solid
  const LOOK = {
    barricade(a, hard) { for (const [x, y, z] of [[.75, .5, 0], [-.75, .5, 0], [.62, 1.5707, 0]]) for (const g of [box(.2, .035, 2.5, 0, .1, 0), box(.2, .035, 2.5, 0, -.1, 0), box(.035, .2, 2.5)]) a('rust', g, xform(0, .7, 0, x, y, z), 0xffffff); hard(0, .7, 0, .62, .72, .62); },
    sandbags(a, hard) { for (let r = 0; r < 4; r++) for (let i = 0; i < 5; i++) a('cloth', new THREE.SphereGeometry(.5, 9, 6).scale(.64, .27, .42), xform((i - 2) * .56 + (r % 2 ? .24 : -.04), .12 + r * .21, (i % 2) * .03, 0, (i * 7 + r * 3) % 5 * .05 - .1, 0), 0xc2ab7c); hard(0, .42, 0, 1.45, .44, .22); },
    crate(a, hard) { a('boards', box(1.1, 1.1, 1.1, 0, .55, 0), null, 0xb08a58); for (const q of [-1, 1]) for (const p of [-1, 1]) { a('wood', box(.1, 1.14, .1, q * .52, .57, p * .52), null, 0x8a6a42); a('wood', box(1.14, .1, .1, 0, q > 0 ? 1.08 : .06, p * .53), null, 0x8a6a42); } hard(0, .55, 0, .55, .55, .55); },
    barrel(a, hard) { a('rust', cyl(.34, .34, .95, 14), xform(0, .48, 0), 0x9fb08a); hard(0, .48, 0, .32, .48, .32); },
  };
  function prop(kind, x, y, z, yaw) { const M = made[kind] ||= (() => { const g = new THREE.Group(), b = new Batch(), hard = []; LOOK[kind]((mt, geo, t, col) => b.add(mt, geo, t, .4, col), (...h) => hard.push(h)); b.build(g, mats); g.traverse(m => { m.castShadow = false; }); return { g, hard }; })();
    const g = M.g.clone(), c = Math.cos(yaw), s = Math.sin(yaw); g.position.set(x, y, z); g.rotation.y = yaw; scene.add(g); const solids = M.hard.map(([px, py, pz, hx, hy, hz]) => addSolid(x + px * c + pz * s, y + py, z - px * s + pz * c, hx, hy, hz, yaw, kind === 'sandbags' ? 'dirt' : kind === 'crate' ? 'wood' : 'metal')); return { g, solids }; }
  function gone(id) { const t = out.get(id); if (!t || t.v && (t.v === drive.ride || t.v.far)) return; out.delete(id); if (t.v) drive.remove(t.v); else { scene.remove(t.g); for (const s of t.solids) { s.off = true; dropSolid(s); } } }
  function put(kind, x, z, yaw, id) { gone(id); const y = SPAWN[kind].deep ? 0 : groundH(x, z), t = isCar(kind) ? { v: drive.add(kind, x, z, yaw, id) } : prop(kind, x, y, z, yaw); t.x = x; t.z = z; out.set(id, t); for (let i = 0; i < 10; i++) { const r = i * .63; fx.puff(x + Math.cos(r) * 1.5, y + .4, z + Math.sin(r) * 1.5, Math.cos(r) * 3, 1, Math.sin(r) * 3, .5, 2, 1, .62, .57, .47, .45); } audio.boom({ x, y, z }, .25); }
  // is there room? flat enough, dry enough and nothing in the way
  function free(K, x, z, yaw, py) { const c = Math.cos(yaw), s = Math.sin(yaw); if (K.deep) return K.spots.every(([a, b]) => { const p = { x: x + a * c + b * s, z: z - a * s + b * c }, q = { ...p }; if (!(p.x > 1870) || p.x > 2330 || Math.abs(p.z) > 228 || groundH(p.x, p.z) > -K.deep) return false; pushOut(q, K.deep > 2 ? -2.4 : 0, .45, 1.8); return Math.hypot(q.x - p.x, q.z - p.z) < .02; }); const y0 = groundH(x, z); if (Math.abs(floorH(x, z, y0 + 1.2) - y0) > .3 || Math.abs(y0 - py) > 5) return false; for (const [a, b] of K.spots) { const p = { x: x + a * c + b * s, z: z - a * s + b * c }, q = { ...p }; const P = placeAt(p.x); if (p.x < P.x0 + 8 || p.x > P.x1 - 8 || p.z < P.z0 + 10 || p.z > Math.min(P.z1 - 10, p.x > 400 ? 999 : 70)) return false; const h = groundH(p.x, p.z); if (h < -.35 || Math.abs(h - y0) > 1.3) return false; pushOut(q, y0, .45, 2.4); if (Math.hypot(q.x - p.x, q.z - p.z) > .02) return false; } return true; }
  return { count: () => out.size, put, gone, clear() { for (const id of [...out.keys()]) gone(id); next.car = next.prop = 0; },
    valid: (kind, id, mine) => Object.hasOwn(SPAWN, kind) && Number.isInteger(id) && id >= mine && id < mine + (isCar(kind) ? 10 : 100) && (isCar(kind) || id >= mine + 10),
    // look for a free spot in front of you, first straight ahead and then more and more to the side; returns null if there is none
    find(kind, p, yaw, size) { const K = SPAWN[kind]; for (const d of [0, 2, 4, 7]) for (const t of [0, .35, -.35, .7, -.7, 1.1, -1.1]) { const f = (K.far + d) * (size > 1 ? 1.25 : 1), x = p.x - Math.sin(yaw + t) * f, z = p.z - Math.cos(yaw + t) * f; if (free(K, x, z, yaw, p.y)) return { x, z, yaw }; } return null; },
    id(kind, base) { const k = isCar(kind) ? 'car' : 'prop'; let id; for (let i = 0; i < MOST[k]; i++) { id = base + (k === 'car' ? 0 : 10) + next[k]; next[k] = (next[k] + 1) % MOST[k]; const v = out.get(id)?.v; if (!(v && (v === drive.ride || v.far))) break; } return id; } }; // the oldest one makes room, but never one that somebody sits in
}
