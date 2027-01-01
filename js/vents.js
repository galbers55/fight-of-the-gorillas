// The dark vents: a maze of giant air ducts without any light. Every match it is a new maze, with dead ends. Flashlight and tablet: see tablet.js. Only for Monster Mode.
import * as THREE from 'three';
import { makeInside, addTex } from './inside.js';
import { dropSolid } from './world.js';
import { navReset } from './nav.js';
import { mat4, turned } from './furnish.js';
import { rng, noise, fbm, smooth } from './util.js';
export const VX = 6400, N = 15, W = 2.3, GAP = 1, P = W + GAP, VHALF = N * P / 2, HI = 2.15; // N x N squares, each W wide, with GAP between them
const mid = i => (i - (N - 1) / 2) * P;
// the maze: open[a][b] between neighbours. right(i, k): open to the square at i + 1. down(i, k): open to k + 1
export function maze(seed) {
  const r = rng(seed), R = new Uint8Array(N * N), D = new Uint8Array(N * N), seen = new Uint8Array(N * N), at = (i, k) => k * N + i, st = [[N >> 1, N >> 1, 0]]; seen[at(N >> 1, N >> 1)] = 1;
  while (st.length) { const top = r() < .68 ? st.length - 1 : r() * st.length | 0, [i, k, d] = st[top], o = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([a, b], q) => [i + a, k + b, q]).filter(([a, b]) => a >= 0 && b >= 0 && a < N && b < N && !seen[at(a, b)]); if (!o.length) { st.splice(top, 1); continue; } const keep = o.find(q => q[2] === d), [a, b, q] = keep && r() < .45 ? keep : o[r() * o.length | 0]; if (q === 0) R[at(i, k)] = 1; if (q === 2) R[at(a, b)] = 1; if (q === 1) D[at(i, k)] = 1; if (q === 3) D[at(a, b)] = 1; seen[at(a, b)] = 1; st.push([a, b, q]); }
  const ways = (i, k) => R[at(i, k)] + D[at(i, k)] + (i ? R[at(i - 1, k)] : 0) + (k ? D[at(i, k - 1)] : 0); let more = N * N * .13 | 0, tries = 0; while (more && tries++ < 4000) { const i = r() * N | 0, k = r() * N | 0, h = r() < .5; if (h ? i === N - 1 || R[at(i, k)] : k === N - 1 || D[at(i, k)]) continue; if (ways(i, k) < 2 || (h ? ways(i + 1, k) : ways(i, k + 1)) < 2) continue; (h ? R : D)[at(i, k)] = 1; more--; } // some ways round, so you can escape
  return { right: (i, k) => i >= 0 && i < N - 1 && k >= 0 && k < N && !!R[at(i, k)], down: (i, k) => k >= 0 && k < N - 1 && i >= 0 && i < N && !!D[at(i, k)], ways, r };
}
addTex('duct', 512, (u, v, o) => { const s = (noise(u * 6, v * 300, 300) - .5) * 18 + (fbm(u * 4, v * 4, 4, 4) - .5) * 46, e = Math.min(u, 1 - u, v, 1 - v), k = e < .008 ? .35 : e < .03 ? 1.15 : e < .036 ? .7 : 1, near = e > .012 && e < .03, a = (Math.abs(u - .5) > Math.abs(v - .5) ? v : u) * 14 % 1, rv = near && Math.abs(a - .5) < .11 ? 1.3 : 1, rust = smooth(.56, .78, fbm(u * 3 + 1, v * 3, 5, 3) + (e < .06 ? .1 : 0)) * .8, x = Math.abs(u - v) < .004 || Math.abs(u + v - 1) < .004 ? .82 : 1, g = (150 + s) * k * rv * x; o[0] = g * (1 - rust) + 122 * rust * k; o[1] = g * (1 - rust) + 72 * rust * k; o[2] = g * 1.02 * (1 - rust) + 42 * rust * k; });

export function buildVents() {
  const G = new THREE.Group(), o = { G, scan: [], inside: true, dark: true, roofed: () => true, spots: [], net: [], seed: 0, map: null }; let I = null, old = null, fans = [], t = 0;
  // a new maze. The same seed gives friends the same maze
  o.renew = seed => { if (seed === o.seed) return; o.seed = seed; navReset(); if (I) { for (const s of I.solids) dropSolid(s); old.traverse(m => m.geometry?.dispose()); for (const k in I.mats) I.mats[k].dispose(); G.remove(old); }
    const M = o.map = maze(seed), r = M.r; I = makeInside(VX, { colors: [0xffffff, 0xffffff, 0xffffff, 0xffffff], ambient: 0x040506, chunk: 14, step: 6 }); I.mat('duct', 'duct', { size: [W, W] }).mat('bar', 'plaster', { size: [1, 1] }); fans = [];
    const face = (p, u, v, w, h, n) => I.face('duct', p, u, v, w, h, n, { tint: 0xc4ccd0 }), e = W / 2, lo = (a, b) => [Math.min(a, b), Math.max(a, b)];
    const X = (x, z0, z1, n) => face([x, 0, n > 0 ? z1 : z0], [0, 0, n > 0 ? -1 : 1], [0, 1, 0], z1 - z0, HI, [n, 0, 0]), Z = (z, x0, x1, n) => face([n > 0 ? x0 : x1, 0, z], [n > 0 ? 1 : -1, 0, 0], [0, 1, 0], x1 - x0, HI, [0, 0, n]), flat = (x0, x1, z0, z1) => { face([x0, 0, z1], [1, 0, 0], [0, 0, -1], x1 - x0, z1 - z0, [0, 1, 0]); face([x0, HI, z0], [1, 0, 0], [0, 0, 1], x1 - x0, z1 - z0, [0, -1, 0]); };
    const ring = (x, z, dir) => { const T = .07, Dp = .09; for (const s of [-1, 1]) { const a = s * (e - T / 2); I.add('bar', new THREE.BoxGeometry(dir ? T : Dp, HI, dir ? Dp : T), mat4(x + (dir ? a : 0), HI / 2, z + (dir ? 0 : a)), 0x6a7074); I.add('bar', new THREE.BoxGeometry(dir ? W : Dp, T, dir ? Dp : W), mat4(x, s > 0 ? HI - T / 2 : .012 - T / 2, z), 0x6a7074); } };
    for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) { const x = mid(i), z = mid(k); flat(x - e, x + e, z - e, z + e); if (!M.right(i, k)) X(x + e, z - e, z + e, -1); if (!M.right(i - 1, k)) X(x - e, z - e, z + e, 1); if (!M.down(i, k)) Z(z + e, x - e, x + e, -1); if (!M.down(i, k - 1)) Z(z - e, x - e, x + e, 1);
      if (M.right(i, k)) { flat(x + e, x + e + GAP, z - e, z + e); Z(z - e, x + e, x + e + GAP, 1); Z(z + e, x + e, x + e + GAP, -1); ring(x + P / 2, z, 0); } if (M.down(i, k)) { flat(x - e, x + e, z + e, z + e + GAP); X(x - e, z + e, z + e + GAP, 1); X(x + e, z + e, z + e + GAP, -1); ring(x, z + P / 2, 1); }
      if (M.ways(i, k) === 1 && r() < .7) { // a dead end: a big fan or a grille that is screwed shut
        const yaw = M.right(i, k) ? PI2 : M.right(i - 1, k) ? -PI2 : M.down(i, k) ? 0 : Math.PI, m = mat4(x, HI / 2, z, yaw), put = (g, q, c) => I.add('bar', g, m.clone().multiply(q), c); if (r() < .5) { for (let b = 0; b < 11; b++) put(new THREE.BoxGeometry(W - .3, .05, .05), mat4(0, -.85 + b * .17, -e + .06, 0, .5), 0x7a8084); for (const q of [-1, 1]) put(new THREE.BoxGeometry(.09, HI - .25, .07), mat4(q * (e - .15), 0, -e + .05), 0x8a9094); }
        else { put(new THREE.TorusGeometry(.86, .06, 6, 24), mat4(0, 0, -e + .12), 0x7a8084); for (let b = 0; b < 3; b++) put(new THREE.TorusGeometry(.24 + b * .2, .012, 4, 20), mat4(0, 0, -e + .3), 0x9aa0a4); for (let b = 0; b < 4; b++) put(new THREE.BoxGeometry(1.7, .03, .03), mat4(0, 0, -e + .3, 0, 0, b * .785), 0x9aa0a4); fans.push({ m: mat4(VX + x, HI / 2, z, yaw).multiply(mat4(0, 0, -e + .17)), s: (r() < .5 ? -1 : 1) * (.5 + r() * 1.4) }); } } }
    // solid walls: long boxes along the lines between the squares
    const H = HI / 2, line = (closed, put) => { let a = null; for (let q = 0; q <= N; q++) { const c = q < N && closed(q); if (c && a === null) a = q; if (!c && a !== null) { put(a, q - 1); a = null; } } };
    for (let j = 0; j <= N; j++) { const c = (j - N / 2) * P; line(i => !M.down(i, j - 1), (a, b) => I.solid((mid(a) + mid(b)) / 2, H, c, (mid(b) - mid(a) + P + GAP) / 2, H, GAP / 2, 0, 'metal')); line(k => !M.right(j - 1, k), (a, b) => I.solid(c, H, (mid(a) + mid(b)) / 2, GAP / 2, H, (mid(b) - mid(a) + P + GAP) / 2, 0, 'metal')); } for (let i = 1; i < N; i++) for (let k = 1; k < N; k++) I.solid((i - N / 2) * P, H, (k - N / 2) * P, GAP / 2, H, GAP / 2, 0, 'metal'); I.solid(0, HI + .3, 0, VHALF, .3, VHALF, 0, 'metal');
    const d = I.done(); old = d.G; const blade = new THREE.InstancedMesh(fanG(), fanM, Math.max(1, fans.length)); blade.frustumCulled = false; blade.count = fans.length; old.add(blade); o.blade = blade; G.add(old);
    o.spots = []; o.net = []; for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) { o.spots.push([mid(i), 0, mid(k)]); o.net.push([mid(i), 0, mid(k)]); } };
  const m4 = new THREE.Matrix4(); let acc = 0; o.tick = dt => { t += dt; if ((acc += dt) < .03 || !o.blade) return; acc = 0; fans.forEach((f, i) => o.blade.setMatrixAt(i, m4.makeRotationZ(t * f.s).premultiply(f.m))); o.blade.instanceMatrix.needsUpdate = true; };
  return o;
}
const PI2 = Math.PI / 2, fanM = new THREE.MeshStandardMaterial({ color: 0x8a8f92, roughness: .5, metalness: .3, side: THREE.DoubleSide }); let fg = null;
function fanG() { if (fg) return fg; const p = [], n = []; for (let b = 0; b < 5; b++) { const a = b * 1.2566, c = Math.cos, s = Math.sin, q = (r, w, z) => [c(a + w) * r, s(a + w) * r, z], A = q(.1, -.5, .05), B = q(.1, .5, -.05), C = q(.8, .32, -.07), D = q(.8, -.24, .07); p.push(...A, ...B, ...C, ...A, ...C, ...D); } fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); fg.computeVertexNormals(); return fg; }
