// What makes the Empty Rooms eerie: scribbles on the walls, holes in the ceiling, far sounds, lamps that slowly go dim while something walks behind you,
// and a tall dark shape that stands far away and is gone when you come closer. Nothing here can hurt you, and nothing flashes: every change of light takes more than a second.
import * as THREE from 'three';
import { canvas, toTex, clamp, smooth, rng } from './util.js';
import { apeDoll } from './cheese.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), PI = Math.PI;
// eight scribbles in one picture, as if somebody wrote them with a thick marker
function scribbles() {
  const c = canvas(1024, 1024), g = c.getContext('2d'), r = rng(5), W = 512, H = 256; g.clearRect(0, 0, 1024, 1024); g.strokeStyle = g.fillStyle = 'rgba(22,15,8,.86)'; g.lineCap = g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const words = (x, y, s, size) => { const L = s.split(''), w = size * .62; L.forEach((ch, i) => { g.save(); g.translate(x + (i - (L.length - 1) / 2) * w, y + (r() - .5) * 16); g.rotate((r() - .5) * .26); g.font = `bold ${size * (.9 + r() * .25)}px "Comic Sans MS", "Segoe Print", cursive, sans-serif`; g.fillText(ch, 0, 0); g.lineWidth = 3; if (r() < .3) { g.beginPath(); g.moveTo(0, size * .3); g.lineTo((r() - .5) * 5, size * (.5 + r() * .7)); g.stroke(); } g.restore(); }); }, line = (w, ...p) => { g.lineWidth = w; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x + (r() - .5) * 5, y + (r() - .5) * 5) : g.moveTo(x, y)); g.stroke(); };
  words(256, 85, 'DON\'T', 80); words(256, 180, 'LOOK BACK', 62); words(768, 128, 'HELLO?', 96); words(256, 256 + 85, 'WRONG', 84); words(256, 256 + 180, 'WAY', 84); words(768, 256 + 128, 'shhh...', 84);
  for (let k = 0; k < 7; k++) { const x = 60 + k * 62; for (let i = 0; i < 4; i++) line(6, [x + i * 11, 512 + 70], [x + i * 11 + (r() - .5) * 8, 512 + 180]); line(6, [x - 9, 512 + 165], [x + 42, 512 + 84]); } // counting the days
  for (const [x, y, s] of [[640, 640, 1], [780, 600, .7], [900, 660, .9], [700, 700, .6]]) { g.lineWidth = 6; for (const d of [-1, 1]) { g.beginPath(); g.ellipse(x + d * 30 * s, y, 20 * s, 26 * s, 0, 0, 7); g.stroke(); g.beginPath(); g.arc(x + d * 30 * s, y + 4, 7 * s, 0, 7); g.fill(); } } // eyes
  line(13, [60, 900], [440, 890]); line(13, [350, 830], [445, 892], [356, 955]); g.lineWidth = 7; g.beginPath(); for (let a = 0; a < 34; a += .2) { const q = 4 + a * 3, x = 768 + Math.cos(a) * q * 1.5 + (r() - .5) * 5, y = 896 + Math.sin(a) * q + (r() - .5) * 5; a ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  return toTex(c, true, false); }
// I = the builder of the place (inside.js), walls = [[dir, from, at]] closed walls that are 4 metres long, holes = [[x, z]] places in the ceiling without a lamp
export function makeEerie(I, { walls, holes, high, far }) {
  const r = rng(31), pick = [], P = [], U = []; for (let t = 0; t < 300 && pick.length < 14 && walls.length; t++) { const w = walls[r() * walls.length | 0], [d, a, at] = w, x = d === 'z' ? at : a + 2, z = d === 'z' ? a + 2 : at; if (pick.some(q => Math.hypot(q.x - x, q.z - z) < 9)) continue; pick.push({ x, z, d, s: at <= -far + .1 ? 1 : at >= far - .1 ? -1 : r() < .5 ? 1 : -1, k: pick.length % 8 }); }
  for (const q of pick) { const w = .95 + r() * .5, h = w / 2, y = 1.25 + r() * .5, o = .118, c = q.d === 'z' ? [q.x + q.s * o, q.z] : [q.x, q.z + q.s * o], ux = q.d === 'z' ? 0 : q.s, uz = q.d === 'z' ? -q.s : 0, t = (r() - .5) * .14, e = (u, v) => [c[0] + ux * (u * Math.cos(t) - v * Math.sin(t)), y + u * Math.sin(t) + v * Math.cos(t), c[1] + uz * (u * Math.cos(t) - v * Math.sin(t))], A = e(-w, -h), B = e(w, -h), C = e(w, h), D = e(-w, h), u0 = (q.k % 2) / 2, v1 = 1 - (q.k >> 1) / 4, v0 = v1 - .25; P.push(...A, ...B, ...C, ...A, ...C, ...D); U.push(u0, v0, u0 + .5, v0, u0 + .5, v1, u0, v0, u0 + .5, v1, u0, v1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); const marks = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: scribbles(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); marks.name = 'scribbles'; marks.renderOrder = 1; marks.position.x = I.cx; I.G.add(marks);
  // tiles are missing in the ceiling: black holes with loose wires
  for (const [x, z] of holes) { const s = .6; I.face('plaster', [x - s, high - .012, z - s], [1, 0, 0], [0, 0, 1], s * 2, s * 2, [0, -1, 0], { tint: 0x040302, step: 9 }); for (let i = 0; i < 3; i++) { const L = .25 + r() * .75; I.add('plaster', new THREE.CylinderGeometry(.008, .008, L, 4), new THREE.Matrix4().makeRotationZ((r() - .5) * .3).setPosition(x + (r() - .5) * .8, high - L / 2, z + (r() - .5) * .8), 0x1a1612); } }
  // the tall shape
  const shape = new THREE.Group(), body = apeDoll(0, 0x050403), M = new THREE.MeshBasicMaterial({ color: 0x040302, transparent: true, opacity: 0 }), E = new THREE.MeshBasicMaterial({ color: 0xd8d0a8, transparent: true, opacity: 0 }); body.material = M; body.scale.set(1.15, 1.75, 1.15); shape.add(body); const eye = new THREE.SphereGeometry(.022, 8, 6); for (const s of [-1, 1]) { const m = new THREE.Mesh(eye, E); m.position.set(s * .075, 1.72, -.27); shape.add(m); } shape.visible = false; I.G.add(shape); let sT = rnd(14, 26), sAge = 0, sHold = 0, sK = 0;
  const a = V(), f = V(), p = V(), free = (x, z) => !I.blocked(x - .5, 1, z, x + .5, 1, z) && !I.blocked(x, 1, z - .5, x, 1, z + .5) && !I.blocked(x, .2, z, x, 2, z);
  // sounds from far away
  const SOUND = [
    (A, q) => A.spook(2, q), // old wood
    (A, q) => A.notes(q, [['sine', 0, 95, 38, .5, 1.3], ['n', 0, 420, 0, .5, .8], ['sine', .35, 70, 40, .6, .4]]), // a door falls shut
    (A, q) => A.notes(q, [0, 1, 2].map(i => ['sine', i * .42, 160, 90, .12, .8])), // knock, knock, knock
    (A, q) => A.notes(q, [659, 523, 587, 440, 494, 392, 415, 330].map((h, i) => ['triangle', i * (.5 + i * .05), h * 1.012, h * .985, 1.5, .2])), // a music box that runs down
    (A, q) => A.notes(q, Array.from({ length: 7 }, (_, i) => ['n', i * .3, 260 + 70 * (i % 3), 0, .34, .5])), // something heavy gets dragged
    (A, q) => A.notes(q, [0, .9].flatMap(u => Array.from({ length: 9 }, (_, i) => ['sine', u * 2 + i * .075, i % 2 ? 1180 : 930, i % 2 ? 1180 : 930, .09, .13]))), // a telephone
  ]; let nT = rnd(5, 9), last = -1;
  let dT = rnd(28, 45), dAge = -1, dLen = 0, k = 1, steps = 0;
  return { get light() { return k; }, shape, dim() { dT = 0; }, show() { sT = 0; },
    tick(dt, head, ctx) {
      const A = ctx.audio, hx = head.x - I.cx, hz = head.z; f.copy(a.copy(head).sub(p)); // f is only for the walking sounds
      // now and then all lamps go dim, the humming stops, and somebody walks behind you
      if (dAge < 0) { if ((dT -= dt) < 0) { dAge = 0; dLen = rnd(6.5, 9); steps = 0; } } else { dAge += dt; k = 1 - .86 * smooth(0, 1.8, dAge) * (1 - smooth(dLen, dLen + 1.6, dAge)); const n = Math.floor((dAge - 2.3) / .62); if (n >= steps && n < 6) { steps = n + 1; const w = this.yaw, R = 8.5 - n * .9; A.notes(V(head.x + Math.sin(w) * R, head.y - 1, head.z + Math.cos(w) * R), [['sine', 0, 78, 46, .16, 1.1], ['n', 0, 300, 0, .1, .4]]); } if (dAge > dLen + 1.7) { dAge = -1; k = 1; dT = rnd(40, 70); } }
      if ((nT -= dt) < 0) { nT = rnd(9, 19); let i = Math.random() * SOUND.length | 0; if (i === last) i = (i + 1) % SOUND.length; last = i; const w = Math.random() * 6.28, R = rnd(11, 22); SOUND[i](A, V(head.x + Math.cos(w) * R, 1.2, head.z + Math.sin(w) * R)); }
      // the shape: it stands in front of you, far away, where you can see it
      if (!shape.visible) { if ((sT -= dt) < 0) { sT = 1; for (let t = 0; t < 14; t++) { const w = this.yaw + PI + rnd(-.5, .5), R = rnd(9, 17), x = hx + Math.sin(w) * R, z = hz + Math.cos(w) * R; if (Math.abs(x) > far - 1 || Math.abs(z) > far - 1 || head.y > 2.4 || !free(x, z) || I.blocked(hx, head.y, hz, x, 1.5, z) || I.blocked(hx, head.y, hz, x, .5, z)) continue; shape.position.set(head.x + Math.sin(w) * R, 0, z); shape.visible = true; sAge = sK = 0; sHold = rnd(3.5, 7); break; } } }
      else { sAge += dt; const d = Math.hypot(shape.position.x - head.x, shape.position.z - head.z), on = sAge < sHold && d > 6.5; sK = clamp(sK + (on ? dt / 1.2 : -dt / .5), 0, 1); shape.rotation.y = Math.atan2(shape.position.x - head.x, shape.position.z - head.z); M.opacity = sK * .97; E.opacity = sK * .8; if (!on && sK <= 0) { shape.visible = false; sT = rnd(26, 52); } } } };
}
