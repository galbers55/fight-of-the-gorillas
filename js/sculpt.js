// Hand-shaped ape parts: heads with a brow, eye sockets, cheekbones and a jaw, bodies with chest muscles, arms with elbows, and jointed fingers.
// Everything here is our own design, made by numbers. Sizes are in "ape units": the front is -z, the eyes are at height .97.
import * as THREE from 'three';
import { loft } from './world.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), B = (u, v, a, b) => Math.exp(-(u * u / (a * a) + v * v / (b * b)));
const mesh = (pos, idx) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
const HY = .96;
// how strong the apes are built: 0 = slim, 1 = a tiny bit chunky, 2 = a bit chunkier
const BUILD = globalThis.__build ?? 1, by = (a, b, c) => [a, b, c][BUILD];

// how far each spot of the face stands out: x, y from the middle of the face
const FACE = [
  (x, y) => { const a = Math.abs(x); return .030 * B(a - .040, y - .066, .062, .016) + .014 * B(x, y - .060, .03, .016) - .012 * B(a - .052, y - .012, .036, .032) + .010 * B(a - .100, y + .012, .03, .035) + .022 * B(x, y + .040, .036, .020) + .052 * B(x, y + .085, .085, .050) - .006 * B(x, y + .104, .06, .006); }, // gorilla: one strong brow, a soft wide muzzle
  (x, y) => { const a = Math.abs(x); return .006 * B(a - .045, y - .062, .05, .014) - .008 * B(a - .05, y - .010, .034, .032) + .009 * B(a - .090, y + .025, .035, .035) + .012 * B(x, y + .036, .020, .014) + .036 * B(x, y + .076, .060, .040) - .005 * B(x, y + .088, .05, .005); }, // capuchin: a smooth little face with round cheeks
];
// the outline of the bare face, as an angle from straight ahead, for each direction around (0 = right, up is positive)
const EDGE = [t => { const s = Math.sin(t), c = Math.abs(Math.cos(t)); return s > 0 ? .56 + .24 * c - .07 * B(c, 0, .2, 1) * s : .74 + .26 * -s; }, t => { const s = Math.sin(t), c = Math.abs(Math.cos(t)); return s > 0 ? .60 + .20 * c - .16 * B(c, 0, .3, 1) * s : .62 + .27 * -s + .14 * c * (1 + s); }];
// a point of the head: a = angle away from straight ahead, t = direction around
function headPoint(team, a, t, fur) {
  let x = Math.sin(a) * Math.cos(t), y = Math.sin(a) * Math.sin(t), z = -Math.cos(a); const back = Math.max(0, z), low = Math.max(0, -y), up = Math.max(0, y);
  let X = x * (team ? .163 : .160) * (1 - .24 * low * low) * (1 - .06 * up * up), Y = y * (y > 0 ? team ? .166 : .176 : .168), Z = z * (z < 0 ? .150 : .172 - .02 * low);
  if (!team) { Y += .020 * up ** 3 * (.6 + back) + .060 * up ** 7 * (.75 + .5 * back); /* the crest */ X *= 1 - .22 * up ** 5; X *= 1 - .10 * B(y - .45, 0, .16, 1); Z += .012 * back * low; } else Y -= .004 * up ** 6;
  if (z < 0) Z -= FACE[team](X, Y) * Math.min(1, -z * 2.2);
  if (fur) { const k = 1 + .055 * fur; X *= k; Y = Y * k; Z = Z * (z < 0 ? 1 + .02 * fur : k); }
  return V(X, HY + Y, Z);
}
const faceZ = (team, x, y) => { let a = 0, t = Math.atan2(y - HY, x), lo = 0, hi = 1.45; const want = Math.hypot(x, y - HY); for (let i = 0; i < 18; i++) { a = (lo + hi) / 2; const p = headPoint(team, a, t); if (Math.hypot(p.x, p.y - HY) < want) lo = a; else hi = a; } return headPoint(team, a, t).z; };
export function head(team, lite) {
  const F = lite ? 4 : 15, H = lite ? 5 : 8, grid = (rows, f, N = lite ? 14 : 28) => { const pos = [], idx = []; for (let j = 0; j <= rows; j++) for (let i = 0; i < N; i++) pos.push(...f(j / rows, i / N * Math.PI * 2)); for (let j = 0; j < rows; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + (i + 1) % N, c = a + N, d = b + N; idx.push(a, c, b, b, c, d); } return mesh(pos, idx); };
  const face = grid(F, (k, t) => headPoint(team, .001 + EDGE[team](t) * k * 1.02, t), lite ? 14 : 38), fur = grid(H, (k, t) => { const e = EDGE[team](t); return headPoint(team, k === 0 ? e : e + .05 + (Math.PI - e - .052) * ((k - 1 / H) / (1 - 1 / H)) ** .9, t, k === 0 ? 0 : 1); });
  { const g = fur, P = g.attributes.position, ix = [], N = lite ? 14 : 28, M = N + 1, pos = [], uv = []; for (let j = 0; j <= H; j++) for (let i = 0; i <= N; i++) { const k = j * N + i % N; pos.push(P.getX(k), P.getY(k), P.getZ(k)); uv.push(i / N * 7, j / H * 2.2); } for (let j = 0; j < H; j++) for (let i = 0; i < N; i++) { const a = j * M + i; ix.push(a, a + M, a + 1, a + 1, a + M, a + M + 1); } const nm = g.attributes.normal, no = []; for (let j = 0; j <= H; j++) for (let i = 0; i <= N; i++) { const k = j * N + i % N; no.push(nm.getX(k), nm.getY(k), nm.getZ(k)); } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.userData.uv = uv; } // the hair runs from the face to the back of the head
  return { face, fur, shade: (x, y) => { y -= HY; const a = Math.abs(x); return team ? 1 + .12 * B(x, y + .07, .06, .045) - .22 * B(a - .05, y - .010, .042, .040) + .1 * B(a - .085, y + .035, .025, .02) : .9 + .30 * B(x, y + .085, .085, .046) - .38 * B(a - .052, y - .012, .042, .040) + .26 * B(a - .042, y - .070, .055, .013); }, cap: (x, y, z) => team ? 1 - .62 * Math.min(1, Math.max(0, (y - HY - .085 - Math.abs(x) * .25) / .035)) : 1 + .25 * B(x, y - HY - .17, .07, .05) };
}
// a flat shape laid on the face: pts = outline [x, y] around (cx, cy), up = how far it stands off, dome = how round it is
export function decal(team, cx, cy, pts, up, dome = 0) { const pos = [cx, cy, faceZ(team, cx, cy) - up - dome], idx = [], n = pts.length; for (const k of [.55, 1]) for (const [x, y] of pts) pos.push(cx + x * k, cy + y * k, faceZ(team, cx + x * k, cy + y * k) - up - (k < 1 ? dome * .75 : 0)); for (let i = 0; i < n; i++) { const a = 1 + i, b = 1 + (i + 1) % n; idx.push(0, b, a, a, b, a + n, b, b + n, a + n); } return mesh(pos, idx); }
const almond = (q, w, h, tilt, n = 12) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832, c = Math.cos(a), s = Math.sin(a), y = (s > 0 ? h : h * .8) * Math.abs(s) ** 1.25 * Math.sign(s); return [q * c * w, y + c * tilt]; }); // pointed at both corners
const oval = (w, h, n = 10) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * 6.2832) * w, Math.sin(i / n * 6.2832) * h]);
const wind = (q, p) => q > 0 ? p : p.slice().reverse();
export function details(team, lite) { // [geometry, color, how light each spot is, what kind] for eyes, lids, nostrils and mouth
  const L = [], ey = HY + (team ? .010 : .012), n = lite ? 7 : 20;
  for (const q of [-1, 1]) { const ex = q * (team ? .052 : .053), w = team ? .0300 : .0260, h = team ? .0310 : .0235, r = team ? .0245 : .0195, far = (x, y) => Math.hypot(x - ex, y - ey);
    L.push([decal(team, ex, ey, oval(w * 1.14, h * 1.14, n), .001), team ? 0x7a4f38 : 0x1b1818]); // rim
    L.push([decal(team, ex, ey, oval(w, h, n), .003, .006), team ? 0xe9dfd2 : 0xd9cfc2, (x, y) => 1 - .45 * Math.min(1, (far(x, y) / w) ** 3)]);
    L.push([decal(team, ex - q * .002, ey, oval(r, Math.min(r, h * .97), n), .0085, .002), team ? 0x5a3216 : 0xa8641c, (x, y) => far(x, y) > r * .8 ? .3 : 1.2 - (y - ey) / r * .5, .15]); // iris
    if (!lite) L.push([decal(team, ex - q * .002, ey, oval(r * .60, r * .62, 14), .0108, .0008), 0x050303], [decal(team, ex + r * .26, ey + r * .40, oval(r * .21, r * .24, 8), .0126, .0004), 0xffffff]);
    { const P = [-1, -.5, 0, .5, 1].map(k => { const x = ex + k * w * 1.12, y = ey + h * (team ? 1.0 : .80) * (1 - k * k * .8) + (team ? 0 : -k * q * -.004); return V(x, y, faceZ(team, x, y) - .0062); }); L.push([snake(P, team ? [.002, .0042, .005, .0042, .002] : [.004, .0085, .0098, .0085, .004], lite ? 3 : 6, .85), team ? 0xb4805f : 0x4c4644]); } // upper lid
    L.push([decal(team, q * (team ? .0095 : .0165), HY - (team ? .040 : .046), wind(q, [[-.6, -.3], [0, -.8], [.9, -.6], [1.1, .2], [.4, .8], [-.4, .6]].map(([a, b]) => [q * a * (team ? .0050 : .0105), b * (team ? .0040 : .0080)])), .0042), 0x0a0606]); } // nostril
  { const w = team ? .042 : .056, y0 = HY - (team ? .090 : .106), P = [-1, -.6, -.2, .2, .6, 1].map(k => { const x = k * w, y = y0 + x * x * (team ? 5 : 1.6); return V(x, y, faceZ(team, x, y) - .0024); }); L.push([snake(P, [.0012, .0028, .0034, .0034, .0028, .0012], 4, .7), team ? 0x3a1c16 : 0x0d0909]); } // mouth
  return L;
}
export function ear(q, team) { // a real ear: a rim that curls around a hollow
  const R = team ? .031 : .026, C = [], n = 8; for (let i = 0; i <= n; i++) { const a = -1.9 + i / n * 4.0; C.push(V(q * (.168 + .014 * Math.sin(i / n * 3.14)), HY + .004 + Math.sin(a) * R * 1.2, .012 + Math.cos(a) * R * .85)); } const rim = snake(C, C.map((_, i) => .0055 + .003 * Math.sin(i / n * 3.14)), 5, 1);
  const pos = [q * .164, HY + .002, .01], idx = []; C.forEach(p => pos.push(p.x - q * .003, p.y, p.z)); for (let i = 1; i <= n; i++) idx.push(0, i, i + 1, 0, i + 1, i); return [rim, mesh(pos, idx)];
}
// a tube through points that gets thicker and thinner: fingers, arms, lips. flat = how flat it is
export function snake(P, r, n = 7, flat = 1, side = null) {
  const rings = [], X = V(), Y = V(), T = V(); P.forEach((p, i) => { T.copy(P[Math.min(P.length - 1, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize(); X.copy(side || (Math.abs(T.y) > .8 ? V(1, 0, 0) : V(0, 1, 0).cross(T))); X.addScaledVector(T, -X.dot(T)).normalize(); Y.crossVectors(T, X); const R = r[i], a0 = Array.isArray(R) ? R[0] : R, b0 = Array.isArray(R) ? R[1] : R * flat; rings.push(Array.from({ length: n }, (_, k) => { const a = k / n * 6.2832; return [p.x + X.x * Math.cos(a) * a0 + Y.x * Math.sin(a) * b0, p.y + X.y * Math.cos(a) * a0 + Y.y * Math.sin(a) * b0, p.z + X.z * Math.cos(a) * a0 + Y.z * Math.sin(a) * b0]; })); });
  const e = P[P.length - 1], T1 = V().subVectors(e, P[P.length - 2]).normalize(), rl = r[r.length - 1], k = (Array.isArray(rl) ? Math.min(...rl) : rl) * .55; rings.push(Array.from({ length: n }, (_, i) => { const q = rings[rings.length - 1][i]; return [e.x + (q[0] - e.x) * .55 + T1.x * k, e.y + (q[1] - e.y) * .55 + T1.y * k, e.z + (q[2] - e.z) * .55 + T1.z * k]; })); rings.push(Array.from({ length: n }, () => [e.x + T1.x * k * 1.25, e.y + T1.y * k * 1.25, e.z + T1.z * k * 1.25])); return loft(rings);
}

// ---------- body ----------
// a small body: everything on it (fur, vest, bags, air tank) goes through this
export const SHO = .21; // how far the shoulders are from the middle
export const slim = g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setXYZ(i, p.getX(i) * (.70 + .22 * Math.min(1, Math.max(0, (y - .3) / .38))), y < .87 ? .87 - (.87 - y) * .88 : y, p.getZ(i) * .84); } return g; };
const lerpT = (T, y) => { if (y <= T[0][0]) return T[0]; for (let i = 1; i < T.length; i++) if (y <= T[i][0]) { let k = (y - T[i - 1][0]) / (T[i][0] - T[i - 1][0]); return T[i].map((v, j) => T[i - 1][j] + (v - T[i - 1][j]) * k); } return T[T.length - 1]; };
const BODY = [[.275, .05, .045, .04], [.295, .098, .08, .075], [.33, .135, .108, .1], [.39, .158, .125, .116], [.46, .176, .138, .13], [.53, .2, .152, .15], [.6, .234, .166, .17], [.67, .262, .17, .18], [.73, .262, .154, .17], [.78, .222, .13, .15], [.82, .155, .11, .13], [.87, .1, .095, .108]].map(([y, w, f, b]) => [y, w * by(.84, 1, 1.16), f * by(.84, 1, 1.2), b * by(.86, 1, 1.14)]), THICK = by(.74, 1, 1.24); export const WIDE = by(.84, 1, 1.16); export const widthAt = y => lerpT(BODY, y); // height, half width, front, back
const N0 = 2.5, relief = (x, y) => { const a = Math.abs(x); return .016 * B(a - .085, y - .655, .07, .05) - .008 * B(x, y - .66, .016, .07) + .010 * B(x, y - .45, .1, .07) - .006 * B(a - .13, y - .56, .05, .02); }; // chest muscles, the line between them, the belly
const frontZ = (x, y) => { const [, w, f] = lerpT(BODY, y); return -f * Math.max(0, 1 - Math.min(1, Math.abs(x) / w) ** N0) ** (1 / N0) - relief(x, y); };
export function torso(lite) { const n = lite ? 12 : 22; return loft((lite ? BODY.filter((_, i) => i % 2 === 0 || i === 11) : BODY).map(([y, w, f, b]) => Array.from({ length: n }, (_, i) => { const t = i / n * 6.2832, c = Math.cos(t), s = Math.sin(t), x = Math.sign(c) * Math.abs(c) ** (2 / N0) * w; let z = Math.sign(s) * Math.abs(s) ** (2 / N0) * (s > 0 ? f : b); if (s > 0) z += relief(x, y) * Math.min(1, s * 2); else z += .012 * B(x, y - .62, .02, .16) - .010 * B(Math.abs(x) - .1, y - .68, .07, .07); return [x, y, -z]; }))); }
// chest patch: broad over the chest, narrower at the belly, with a dip under the neck
export function chest(lite) { const n = lite ? 12 : 22, R = lite ? 2 : 5, cy = .55, pos = [0, cy, frontZ(0, cy) - .014], idx = []; for (let j = 1; j <= R; j++) for (let i = 0; i < n; i++) { const t = i / n * 6.2832, c = Math.cos(t), s = Math.sin(t), k = j / R, h = s > 0 ? .185 : .205, w = .150 * by(.86, 1, 1.14) * (1 + .22 * s) * (1 - .22 * Math.max(0, -s)), sq = 1 / Math.max(Math.abs(c) ** 2.6 + Math.abs(s) ** 2.6, .01) ** (1 / 2.6), x = c * sq * w * k, y = cy + (s * sq * h - .03 * B(c, 0, .25, 1) * Math.max(0, s)) * k; pos.push(x, y, frontZ(x, y) - (j === R ? .004 : .013)); }
  for (let i = 0; i < n; i++) idx.push(0, 1 + (i + 1) % n, 1 + i); for (let j = 0; j < R - 1; j++) for (let i = 0; i < n; i++) { const a = 1 + j * n + i, b = 1 + j * n + (i + 1) % n; idx.push(a, b, a + n, b, b + n, a + n); } return mesh(pos, idx); }

// ---------- arms and hands ----------
const along = (a, b, L) => { const A = V(...a), D = V(...b).sub(A); return [L.map(q => A.clone().addScaledVector(D, q[0]).add(V(0, 0, q[3] || 0))), L.map(q => [q[1] * THICK, q[2] * THICK])]; };
export const upper = (a, b, lite) => { const A = V(...a), sd = b[0] > 0 ? 1 : -1, [P, r] = along(a, b, lite ? [[.05, .092, .096], [.45, .077, .082], [1, .067, .067]] : [[.05, .092, .097], [.24, .087, .092], [.45, .078, .083], [.68, .071, .074], [.88, .068, .069], [1.02, .067, .067]]); return snake([A.clone().add(V(-sd * .15, .05, 0)), A.clone().add(V(-sd * .07, .038, 0)), A.clone().add(V(-sd * .012, .02, 0)), ...P], [[.05, .06], [.076, .086], [.094, .102]].map(q => q.map(v => v * (.5 + THICK / 2))).concat(r), lite ? 6 : 10, 1, V(0, 0, 1).cross(V(0, 1, 0))); }; // round shoulder, upper arm muscle, elbow
// the whole arm in one soft piece, for apes close to you: from the shoulder over a round elbow to the wrist, wide at the top and slim at the end
export const arm = (a, e, b) => { const A = V(...a), E = V(...e), W = V(...b), sd = e[0] > 0 ? 1 : -1, n = 11, P = [], r = []; for (let i = 0; i <= n; i++) { const t = i / n, c = V().addScaledVector(A, (1 - t) ** 2).addScaledVector(E.clone().multiplyScalar(2).addScaledVector(A, -.5).addScaledVector(W, -.5), 2 * t * (1 - t)).addScaledVector(W, t * t); P.push(c); const m = .5 - .5 * Math.cos(t * Math.PI), k = THICK * (.101 - .052 * m + .012 * B(t - .62, 0, .16, 1) + .006 * B(t - .22, 0, .12, 1)); r.push([k, k * (1 - .14 * t)]); } return snake([A.clone().add(V(-sd * .15, .05, 0)), A.clone().add(V(-sd * .07, .042, 0)), ...P], [[.05 * THICK, .06 * THICK], [.082 * THICK, .092 * THICK], ...r], 14, 1, V(1, 0, 0)); };
export const lower = (a, b, lite) => snake(...along(a, b, lite ? [[-.1, .056, .056], [.25, .074, .071], [1, .047, .04]] : [[-.14, .05, .05], [.0, .067, .067], [.16, .074, .072], [.34, .076, .073], [.58, .07, .065], [.8, .059, .052], [1.02, .052, .042]]), lite ? 6 : 10); // thick forearm, thin wrist
// a hand with two long fingers and a thumb. s = which side the thumb is on, grip = closed around something
export function hand(p, s, grip, lite, k = 1) { const at = (x, y, z) => V(p[0] + x * k, p[1] + y * k, p[2] + z * k), n = lite ? 4 : 7, m = lite ? 5 : 8, S = r => r.map(v => Array.isArray(v) ? v.map(q => q * k) : v * k), O = [];
  if (grip) { O.push(snake([at(0, 0, .05), at(0, 0, .01), at(0, 0, -.04), at(0, 0, -.065)], S([[.036, .044], [.042, .056], [.038, .058], [.03, .05]]), m, 1, V(1, 0, 0)));
    for (const q of [-1, 1]) O.push(snake([at(0, q * .029, -.045), at(s * .012, q * .031, -.088), at(s * .05, q * .03, -.1), at(s * .078, q * .028, -.078), at(s * .074, q * .027, -.05)], S([.025, .0265, .0225, .0225, .016]), n)); O.push(snake([at(s * .01, .045, .01), at(s * .036, .066, -.022), at(s * .06, .062, -.058)], S([.022, .021, .015]), n)); return O; }
  O.push(snake([at(0, .012, .045), at(0, .01, .005), at(0, .004, -.045), at(0, 0, -.075)], S([[.04, .034], [.056, .036], [.064, .033], [.056, .027]]), m, 1, V(1, 0, 0))); // palm
  for (const q of [-1, 1]) O.push(snake([at(q * .03, .004, -.06), at(q * .04, .012, -.105), at(q * .049, .008, -.14), at(q * .055, -.006, -.178), at(q * .058, -.014, -.2)], S([.025, .0265, .0215, .0225, .0145]), n, .86)); // finger: knuckle, bend, tip
  O.push(snake([at(s * .04, .004, -.005), at(s * .078, .008, -.032), at(s * .1, -.002, -.066), at(s * .107, -.01, -.088)], S([.025, .024, .0195, .0125]), n, .88)); return O; }
