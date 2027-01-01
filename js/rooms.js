// The empty rooms: a huge maze of yellow rooms with buzzing lamps, and nobody there. Almost nobody. Only for Monster Mode.
import * as THREE from 'three';
import { makeInside, flicker } from './inside.js';
import { rng } from './util.js';
export const RX0 = 5200, HALF = 38, C = 4, N = 19, HIGH = 2.8;
export function buildRooms() {
  const r = rng(77), I = makeInside(RX0, { colors: [0xffefbe, 0xffefbe, 0xffe6a8, 0xff4020], ambient: 0x120e06 }), pos = i => -HALF + i * C, spots = [];
  I.mat('paper', 'paper', { size: [1.3, HIGH] }).mat('carpet', 'carpet', { size: [3.1, 3.1] }).mat('tiles', 'tiles', { size: [1.2, 1.2] }).mat('glow', 'white').mat('plaster', 'plaster', { size: [2, 2] });
  // zones: what the maze feels like here
  const zone = (i, k) => { if (i > 10 && i < 17 && k > 2 && k < 8) return 'pillars'; if (i < 6 && k < 7) return 'dark'; if (i > 12 && k > 11) return 'narrow'; if (i < 5 && k > 9 && k < 15) return 'low'; return 'rooms'; }, P = { rooms: .46, pillars: .03, dark: .42, narrow: .62, low: .3 }, start = (i, k) => i >= 8 && i <= 10 && k >= 15 && k <= 17, mid = (i, k) => i >= 8 && i <= 10 && k >= 8 && k <= 9;
  // walls on the lines between the squares: 0 open, 1 wall, 2 wall with a door, 3 half a wall
  const A = [], B = []; for (let i = 0; i <= N; i++) for (let k = 0; k <= N; k++) { const kind = () => { const q = r(); return q < .6 ? 1 : q < .82 ? 2 : 3; }, free = (a, b, c, d) => start(a, b) && start(c, d) || mid(a, b) && mid(c, d); (A[i] ||= [])[k] = k < N ? i === 0 || i === N ? 1 : free(i - 1, k, i, k) ? 0 : r() < P[zone(i, k)] ? kind() : 0 : 0; (B[i] ||= [])[k] = i < N ? k === 0 || k === N ? 1 : free(i, k - 1, i, k) ? 0 : r() < P[zone(i, k)] ? kind() : 0 : 0; } // A: wall along z on the line x = i. B: along x on the line z = k
  // every room can be reached: open a wall where a part is closed off
  const id = Array.from({ length: N * N }, (_, i) => i), f = a => id[a] === a ? a : id[a] = f(id[a]), edges = []; for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) { if (i) edges.push([A, i, k, (i - 1) * N + k, i * N + k]); if (k) edges.push([B, i, k, i * N + k - 1, i * N + k]); } for (const [L, i, k, a, b] of edges) if (L[i][k] !== 1) id[f(a)] = f(b); edges.sort(() => r() - .5); for (const [L, i, k, a, b] of edges) if (f(a) !== f(b)) { L[i][k] = r() < .5 ? 2 : 3; id[f(a)] = f(b); }
  const put = (dir, kind, a, at) => { if (!kind) return; const o = { t: .22 }; if (kind === 3) { const left = r() < .5; I.wall(dir, left ? a - .11 : a + C / 2, left ? a + C / 2 : a + C + .11, at, 0, HIGH, 'paper', o); return; } if (kind === 2) o.holes = [[a + 1.2 + r() * 1.6, 1.5, 0, 2.15]]; I.wall(dir, a - .11, a + C + .11, at, 0, HIGH, 'paper', o); };
  for (let i = 0; i <= N; i++) for (let k = 0; k <= N; k++) { put('z', A[i][k], pos(k), pos(i)); put('x', B[i][k], pos(i), pos(k)); }
  // thick square pillars in the big hall
  for (let i = 11; i < 17; i++) for (let k = 3; k < 8; k++) if ((i + k) % 2) I.block(pos(i) + C / 2 - .35, 0, pos(k) + C / 2 - .35, pos(i) + C / 2 + .35, HIGH, pos(k) + C / 2 + .35, 'paper');
  // the corner with the low ceiling: a lowered part with dark edges
  for (const [i, k] of [[1, 11], [3, 12], [2, 13]]) I.block(pos(i), 2.25, pos(k), pos(i) + C, HIGH, pos(k) + C, { side: 'plaster', bottom: 'tiles' }, { tint: 0xc8b070 });
  I.block(-HALF, -.3, -HALF, HALF, 0, HALF, { top: 'carpet' }, { solid: false }); I.block(-HALF, HIGH, -HALF, HALF, HIGH + .3, HALF, { bottom: 'tiles' }, { solid: 'concrete' });
  // lamps in the ceiling. Some are broken, some dip now and then
  for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) { const z = zone(i, k), x = pos(i) + C / 2, v = pos(k) + C / 2, q = r(), on = z === 'dark' ? q < .07 : z === 'pillars' ? (i + k) % 2 === 0 : z === 'narrow' ? q < .5 : q < .64, low = [[1, 11], [3, 12], [2, 13]].some(s => s[0] === i && s[1] === k), y = low ? 2.25 : HIGH, g = on ? r() < .1 ? 1 : r() < .1 ? 2 : 0 : -1; if (!on && (r() < .35 || z === 'pillars') && !low) continue; const bulb = [0, 0, 0, 0]; if (g >= 0) bulb[g] = 1.75; else bulb[0] = .28; I.block(x - .66, y - .05, v - .36, x + .66, y + .01, v + .36, 'plaster', { solid: false, shade: false, tint: 0x8f8a78 }); I.face('glow', [x - .58, y - .055, v - .28], [1, 0, 0], [0, 0, 1], 1.16, .56, [0, -1, 0], { lit: bulb, step: 9 }); if (on) I.lamp(x, y - .2, v, 1.25, 9.5, g); if (z !== 'start' && !start(i, k)) spots.push([x + .9, 0, v + .7]); }
  // a few things that make no sense: a lone chair, a phone on the floor, a door that goes nowhere, power sockets
  const bx = (x, y, z, sx, sy, sz, t, yaw = 0, m = 'plaster') => I.add(m, new THREE.BoxGeometry(sx, sy, sz), new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z), t);
  const chair = (x, z, w) => { const c = Math.cos(w), s = Math.sin(w), at = (a, b) => [x + a * c + b * s, z - a * s + b * c]; for (const a of [-.19, .19]) for (const b of [-.19, .19]) { const p = at(a, b); bx(p[0], .22, p[1], .04, .44, .04, 0x3a3530, w); } bx(x, .46, z, .46, .05, .46, 0x7a4a2a, w); const p = at(0, .21); bx(p[0], .76, p[1], .44, .42, .04, 0x7a4a2a, w); I.solid(x, .3, z, .22, .3, .22, w); };
  chair(pos(13) + 2.9, pos(5) + 1.2, .6); chair(pos(3) + 2, pos(3) + 2.6, 2.2); chair(pos(6) + 1, pos(12) + 2.4, 4); for (let i = 0; i < 5; i++) chair(pos(15) + .8 + i * .58, pos(9) + 1 + (i % 2) * .1, 3.14 + (r() - .5) * .3);
  const o = I.done(), fl = [flicker(), flicker()]; return Object.assign(o, { spots, net: spots.concat(I.nodes), high: HIGH, tick(dt) { I.set(1, fl[0](dt)); I.set(2, fl[1](dt)); } });
}
