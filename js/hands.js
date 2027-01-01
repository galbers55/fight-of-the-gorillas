// Your own hands: a palm, two jointed fingers and a thumb that bend one at a time.
// Every finger is drawn ahead of time in a few steps from straight to curled, so moving one only swaps a shape.
import * as THREE from 'three';
import { Batch, loft, ring } from './world.js';
import { snake } from './sculpt.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), mix = (a, b, t) => a + (b - a) * t, STEPS = 12, SIZE = .86;
// each joint: [how far toward the palm side, up, forward (minus)], straight and curled. y is a finger's place: +1 top, -1 bottom
const TOP = { a: [[-.004, .03, -.06], [-.012, .04, -.105], [-.008, .049, -.14], [.006, .055, -.178], [.014, .058, -.2]], b: [[0, .029, -.045], [.012, .031, -.088], [.05, .03, -.1], [.078, .028, -.078], [.074, .027, -.05]], ra: [.025, .0265, .0215, .0225, .0145], rb: [.025, .0265, .0225, .0225, .016] };
const THUMB = { a: [[-.004, .04, -.005], [-.008, .078, -.032], [.002, .1, -.066], [.01, .107, -.088]], b: [[.01, .045, .01], [.036, .066, -.022], [.05, .066, -.042], [.06, .062, -.058]], ra: [.025, .024, .0195, .0125], rb: [.022, .021, .018, .015] };
const PALM = { a: [[-.012, 0, .045], [-.01, 0, .005], [-.004, 0, -.045], [0, 0, -.075]], b: [[0, 0, .05], [0, 0, .01], [0, 0, -.04], [0, 0, -.065]], ra: [[.034, .04], [.036, .056], [.033, .064], [.027, .056]], rb: [[.036, .044], [.042, .056], [.038, .058], [.03, .05]] };
// bend joint by joint: every bone keeps its length and turns, like a real finger
function bones(F, t) { const ang = P => { let last = 0; return P.slice(1).map((p, i) => { const q = P[i], du = p[0] - q[0], dz = q[2] - p[2], dy = p[1] - q[1]; let a = Math.atan2(du, dz); while (a < last - Math.PI) a += Math.PI * 2; last = a; return [a, Math.hypot(du, dz), dy]; }); }, A = ang(F.a), B = ang(F.b), o = [F.a[0].map((v, i) => mix(v, F.b[0][i], t))]; A.forEach((s, i) => { const [a, l, y] = s.map((v, j) => mix(v, B[i][j], t)), p = o[i]; o.push([p[0] + Math.sin(a) * l, p[1] + y, p[2] - Math.cos(a) * l]); }); return o; }
const straight = (F, t) => F.a.map((p, i) => p.map((v, j) => mix(v, F.b[i][j], t))), thick = (F, t) => F.ra.map((r, i) => Array.isArray(r) ? r.map((v, j) => mix(v, F.rb[i][j], t) * SIZE) : mix(r, F.rb[i], t) * SIZE);
function shape(F, t, s, up, mats) { // one part at one step, as a finished shape
  const P = (F === TOP ? bones : straight)(F, t).map(p => V(p[0] * s * SIZE, p[1] * up * SIZE, p[2] * SIZE)), b = new Batch(1), g = new THREE.Group();
  b.add('fur', snake(P, thick(F, t), F === PALM ? 12 : 9, 1, F === TOP ? V(0, 1, 0) : V(1, 0, 0)), null, 7, 0xffffff); b.build(g, mats); return g.children[0].geometry;
}
const clawG = new THREE.ConeGeometry(.0135, .1, 8), clawM = new THREE.MeshStandardMaterial({ color: 0x17130f, roughness: .32, metalness: .1 });
const made = {}, set = (s, mats) => made[s] ||= [[TOP, -1], [TOP, 1], [THUMB, 1], [PALM, 1]].map(([F, up]) => Array.from({ length: STEPS + 1 }, (_, i) => shape(F, i / STEPS, s, up, mats)));
export function makeHand(mats, left) {
  const g = new THREE.Group(), S = set(left ? 1 : -1, mats), now = [1, 1, 1], b = new Batch(1);
  b.add('fur', loft([ring(.022, .034, .04, 0, 16), ring(.06, .044, .05, 0, 16), ring(.095, .047, .051, 0, 16), ring(.12, .036, .04, 0, 16), ring(.13, .012, .014, 0, 16)]), null, 5, 0xffffff); b.build(g, mats);
  const parts = S.map(l => { const m = new THREE.Mesh(l[STEPS], mats.fur); g.add(m); return m; }); g.traverse(m => { m.frustumCulled = false; m.castShadow = false; });
  const claws = [0, 1, 2].map(() => { const m = new THREE.Mesh(clawG, clawM); m.visible = false; m.frustumCulled = false; g.add(m); return m; }), Fs = [[TOP, -1], [TOP, 1], [THUMB, 1]], sd = left ? 1 : -1, d = V(0, 0, 0), up = V(0, 1, 0);
  const point = i => { const [F, u] = Fs[i], P = (F === TOP ? bones : straight)(F, Math.round(now[i] * STEPS) / STEPS).map(p => V(p[0] * sd * SIZE, p[1] * u * SIZE, p[2] * SIZE)), e = P[P.length - 1]; d.subVectors(e, P[P.length - 2]).normalize(); claws[i].position.copy(e).addScaledVector(d, .03); claws[i].quaternion.setFromUnitVectors(up, d); };
  g.userData.claws = on => { if (claws[0].visible !== on) { for (const m of claws) m.visible = on; show(); } }; // the monster's hands
  const show = () => { now.forEach((v, i) => { parts[i].geometry = S[i][Math.round(v * STEPS)]; }); parts[3].geometry = S[3][Math.round((now[0] + now[1]) / 2 * STEPS)]; if (claws[0].visible) for (let i = 0; i < 3; i++) point(i); };
  // 0 = straight, 1 = curled: bottom finger, top finger, thumb. dt = smooth, no dt = at once
  g.userData.fingers = (bottom, top, thumb, dt) => { const k = dt ? 1 - Math.exp(-dt * 28) : 1; [bottom, top, thumb].forEach((v, i) => { now[i] += (v - now[i]) * k; }); show(); };
  g.userData.close = on => g.userData.fingers(+on, +on, +on); g.userData.now = now; return g;
}
