// Outfits: a pattern for the fur (PAT in shop.js), a color for the vest and shorts, and extra pieces to wear. Everything is built from simple shapes.
// Sizes are in "ape units": the head is a ball around (0, .95, -.03), the body is a barrel about .33 wide, the front is -z.
import * as THREE from 'three';
import { mergeGeometries } from '../lib/BufferGeometryUtils.js';
import { prep } from './world.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
class Kit { constructor() { this.l = []; } add(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { this.l.push(prep(g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z), 0, color)); return this; }
  ball(r, c, x, y, z, sx = 1, sy = 1, sz = 1) { return this.add(new THREE.SphereGeometry(r, 14, 10).scale(sx, sy, sz), c, x, y, z); }
  tube(pts, r, c, n = 24, closed = false) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p)), closed), n, r, 7, closed), c); }
  // a fluffy band around the head or the body
  fluff(R, r, c, y, z = 0, sz = 1, n = 26) { for (let i = 0; i < n; i++) { const a = i / n * 6.283; this.add(new THREE.IcosahedronGeometry(r * (1 + .18 * Math.sin(i * 2.7)), 1).rotateX(i).rotateY(i * 1.7), c, Math.cos(a) * R, y + Math.sin(i * 1.9) * r * .16, z + Math.sin(a) * R * sz); } return this; }
  // white icing that waves up and down around the body
  icing(R, y, wave, n, r = .013, c = 0xfffaf0, sz = .92) { const p = []; for (let i = 0; i < n * 4; i++) { const a = i / (n * 4) * 6.283; p.push([Math.cos(a) * R, y + (i % 4 === 1 ? wave : i % 4 === 3 ? -wave : 0), Math.sin(a) * R * sz]); } return this.tube(p, r, c, n * 10, true); }
  mesh(mat) { if (!this.l.length) return null; const m = new THREE.Mesh(mergeGeometries(this.l.map(g => { g.deleteAttribute('uv'); return g; })), mat); m.frustumCulled = false; m.castShadow = true; m.matrixAutoUpdate = false; m.visible = false; return m; } }
const bell = (k, x, y, z) => k.ball(.028, 0xe9b43a, x, y, z).add(new THREE.TorusGeometry(.028, .005, 6, 14), 0xb98518, x, y - .004, z, 1.57);
const belt = k => { k.add(new THREE.CylinderGeometry(.338, .338, .06, 30, 1, true).scale(1, 1, .94), 0x15120f, 0, .3, 0); k.add(new THREE.BoxGeometry(.11, .085, .02), 0xe0a92e, 0, .3, -.322).add(new THREE.BoxGeometry(.065, .045, .024), 0x15120f, 0, .3, -.323); };
const cone = (k, c, tipX, tipY, tipZ, r = .152) => { const rows = [], N = 9, S = 14; for (let i = 0; i <= N; i++) { const t = i / N, bx = tipX * t * t, y = 1.0 + (tipY - 1.0) * Math.sin(t * 1.5) , z = -.02 + tipZ * t * t, R = r * (1 - t) ** .85 + .012; for (let j = 0; j <= S; j++) { const a = j / S * 6.283; rows.push(bx + Math.cos(a) * R, y + Math.sin(a) * R * .25 * t, z + Math.sin(a) * R * 1.06); } } const ix = []; for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const a = i * (S + 1) + j, b = a + S + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(rows, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(rows.length / 3 * 2).fill(0), 2)); g.setIndex(ix); g.computeVertexNormals(); k.add(g, c); };
const scarf = (k, c, c2) => { for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; k.ball(.05, i % 4 < 2 ? c : c2, Math.cos(a) * .185, .775 + Math.sin(a * 2) * .006, -.01 + Math.sin(a) * .175, 1, .8, 1); } for (let i = 0; i < 6; i++) k.add(new THREE.BoxGeometry(.085, .042, .03), i % 2 ? c2 : c, .11 + i * .006, .73 - i * .04, -.262 - Math.sin(i / 5 * 2) * .045, -.35 + i * .1); };
// armor: vest and shorts color; hat(k): pieces on the head; suit(k): pieces on the body
export const OUTFIT = {
  ginger: { armor: 0x7a3d14,
    hat(k) { k.add(new THREE.SphereGeometry(.176, 20, 12, 0, 6.283, 0, 1.75), 0xa85f24, 0, .945, .012); k.icing(.172, 1.005, .016, 9, .011, 0xfffaf0, 1); // a cookie hood with icing
      for (const [x, c] of [[-.085, 0xd8202a], [0, 0x2fa845], [.085, 0xf0c022]]) k.ball(.024, c, x, 1.075, -.115 + Math.abs(x) * .3, 1, .8, 1); for (const q of [-1, 1]) k.ball(.026, 0xf08aa8, q * .083, .905, -.142, 1, .8, .4); },
    suit(k) { k.icing(.352, .42, .03, 10).icing(.33, .62, .022, 10); [[.53, 0xd8202a], [.43, 0x2fa845], [.33, 0xf0c022]].forEach(([y, c]) => k.ball(.036, c, 0, y, -.332, 1, .9, .7)); // gumdrop buttons
      for (const q of [-1, 1]) k.tube([[q * .1, .72, -.25], [q * .15, .69, -.27], [q * .2, .71, -.23], [q * .25, .68, -.2]], .011, 0xfffaf0, 14); } },
  santa: { armor: 0x9e1218,
    hat(k) { cone(k, 0xb5161d, .17, 1.27, .1); k.fluff(.152, .036, 0xf6f4ef, 1.0, -.02, 1.06, 20); k.ball(.05, 0xf8f6f1, .18, 1.262, .085); // hat, and a big white beard
      for (let i = 0; i < 26; i++) { const a = (i % 9 - 4) / 4, r = i / 9 | 0; k.add(new THREE.IcosahedronGeometry(.036 - r * .004, 1).rotateX(i * 1.3), 0xf3f0ea, a * (.115 - r * .028), .868 - r * .038 - (1 - a * a) * .012, -.158 + a * a * .07 - r * .012); } for (const q of [-1, 1]) k.ball(.03, 0xfaf8f4, q * .032, .893, -.196, 1.25, .5, .6); },
    suit(k) { belt(k); k.fluff(.338, .036, 0xf6f4ef, .235, 0, .94, 34); for (let i = 0; i < 7; i++) k.add(new THREE.IcosahedronGeometry(.034, 1).rotateX(i), 0xf6f4ef, Math.sin(i * 2) * .004, .4 + i * .053, -.322 + Math.max(0, i - 3) * .021); } },
  elf: { armor: 0x1f7a34,
    hat(k) { cone(k, 0x238a3c, -.15, 1.3, .06); k.fluff(.152, .028, 0xc3242c, 1.0, -.02, 1.06, 24); bell(k, -.158, 1.282, .05); for (const q of [-1, 1]) k.add(new THREE.ConeGeometry(.04, .17, 8).scale(1, 1, .45), 0x7d5a4a, q * .2, .985, 0, 0, 0, -q * 1.15); },
    suit(k) { belt(k); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; k.add(new THREE.ConeGeometry(.062, .15, 4).scale(1, 1, .3), i % 2 ? 0xc3242c : 0xf1ece0, 0, 0, 0, Math.PI - .5); k.l[k.l.length - 1].rotateY(-a + Math.PI / 2).translate(Math.cos(a) * .24, .715, Math.sin(a) * .215); if (i % 2) bell(k, Math.cos(a) * .285, .645, Math.sin(a) * .25); } } },
  deer: { armor: 0x5b3a20,
    hat(k) { for (const q of [-1, 1]) { k.tube([[q * .07, 1.06, 0], [q * .13, 1.17, .01], [q * .2, 1.25, .0], [q * .2, 1.36, -.02]], .017, 0x6a4a2c, 16); k.tube([[q * .13, 1.17, .01], [q * .1, 1.25, -.04], [q * .09, 1.31, -.06]], .013, 0x7a5834, 10); k.tube([[q * .2, 1.25, 0], [q * .27, 1.29, -.02], [q * .3, 1.35, -.03]], .013, 0x7a5834, 10); k.ball(.055, 0x7a5230, q * .175, 1.03, .02, 1.35, .5, .7).ball(.035, 0xc09a78, q * .185, 1.03, -.005, 1.3, .45, .5); }
      k.ball(.158, 0x6e4826, 0, 1.0, .015, .97, .7, 1); k.ball(.036, 0xff1c10, 0, .915, -.196); }, // the red nose
    suit(k) { k.add(new THREE.TorusGeometry(.2, .026, 8, 30).scale(1, 1, 1), 0xb01c22, 0, .765, -.005, 1.5708); for (let i = 0; i < 9; i++) { const a = -1.5708 + (i - 4) * .5; bell(k, Math.cos(a) * .228, .74, Math.sin(a) * .228); } k.ball(.2, 0xd8bd98, 0, .42, -.18, 1, 1.05, .85); } },
  snowman: { armor: 0xe9eef2,
    hat(k) { k.add(new THREE.CylinderGeometry(.25, .25, .018, 28), 0x17171a, 0, 1.045, 0).add(new THREE.CylinderGeometry(.155, .145, .21, 26), 0x1b1b1f, 0, 1.15, 0).add(new THREE.CylinderGeometry(.151, .151, .045, 26, 1, true), 0xb3202a, 0, 1.075, 0); k.add(new THREE.ConeGeometry(.026, .17, 9), 0xe8731c, 0, .918, -.26, -1.5708); for (const q of [-1, 1]) k.add(new THREE.SphereGeometry(.035, 8, 6).scale(1.5, .35, .7), 0x2c7a37, q * .04 + .1, 1.09, -.125, 0, .6, q * .5); k.ball(.018, 0xd0202a, .1, 1.09, -.14); },
    suit(k) { scarf(k, 0xb3202a, 0x23703a); for (const y of [.58, .47, .36]) k.add(new THREE.IcosahedronGeometry(.034, 0), 0x121214, 0, y, -.335); } },
  candy: { armor: 0xd01f2c,
    hat(k) { k.add(new THREE.SphereGeometry(.163, 20, 10, 0, 6.283, 0, 1.5), 0xc21d29, 0, .99, 0).fluff(.158, .024, 0xf8f5f0, 1.0, 0, 1.04, 26); const P = t => { const s = t * .52; return s < .3 ? [0, 1.12 + s, 0] : [.075 - Math.cos((s - .3) / .07) * .075, 1.42 + Math.sin((s - .3) / .07) * .075, 0]; }; // a candy cane on top
      for (let i = 0; i < 16; i++) k.tube([P(i / 16), P((i + .5) / 16), P((i + 1.04) / 16)], .026, i % 2 ? 0xfbf8f4 : 0xd01f2c, 4); },
    suit(k) { scarf(k, 0x2b8a40, 0xf6f2ea); for (const q of [-1, 1]) k.add(new THREE.TorusGeometry(.055, .02, 8, 16).scale(1.2, .8, 1), 0x2b8a40, q * .065, .6, -.325, 0, 0, q * .3); k.ball(.026, 0x1f6e32, 0, .6, -.335); } },
};
let mat; const made = {};
export function fit(key, who) { const id = key + who; if (made[id]) return made[id]; mat ||= new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); const O = OUTFIT[key], h = new Kit(), s = new Kit(); O.hat(h); O.suit(s); return made[id] = { hat: h.mesh(mat), suit: s.mesh(mat), armor: O.armor }; }
export function outfitPic(g, k) { // a small doodle on top of the ape in the shop
  const el = (x, y, a, b, f, r = 0) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fill(); }, ln = (c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }, tri = (c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.fill(); };
  ({ ginger() { ln('#fffaf0', 6, ...Array.from({ length: 11 }, (_, i) => [146 + i * 10.8, i % 2 ? 36 : 46])); [['#d8202a', 174], ['#2fa845', 200], ['#f0c022', 226]].forEach(([c, x]) => el(x, 24, 8, 7, c)); },
    santa() { tri('#b5161d', [142, 40], [258, 40], [290, 6], [200, 0]); el(200, 42, 64, 11, '#f6f4ef'); el(290, 12, 12, 12, '#f6f4ef'); el(200, 126, 46, 18, '#f3f0ea'); },
    elf() { tri('#238a3c', [144, 40], [256, 40], [112, 2]); el(200, 42, 62, 8, '#c3242c'); el(112, 7, 8, 8, '#e9b43a'); },
    deer() { for (const s of [-1, 1]) { ln('#6a4a2c', 8, [200 + s * 34, 26], [200 + s * 70, 14], [200 + s * 92, 2]); ln('#7a5834', 6, [200 + s * 70, 14], [200 + s * 104, 22]); } el(200, 92, 11, 10, '#ff1c10'); },
    snowman() { g.fillStyle = '#1b1b1f'; g.fillRect(156, 0, 88, 30); g.fillRect(130, 28, 140, 9); g.fillStyle = '#b3202a'; g.fillRect(156, 19, 88, 9); tri('#e8731c', [196, 84], [196, 96], [250, 92]); },
    candy() { el(200, 30, 58, 20, '#c21d29'); el(200, 42, 62, 8, '#f8f5f0'); for (let i = 0; i < 6; i++) ln(i % 2 ? '#fbf8f4' : '#d01f2c', 9, [214 + i * 8, 14 - Math.sin(i) * 6], [221 + i * 8, 12 - Math.sin(i + 1) * 6]); } })[k]?.();
}
