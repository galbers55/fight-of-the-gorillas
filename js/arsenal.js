// More weapons, built piece by piece like the first ones, and the rack in the boat where you pick one.
// -Z is forward; the origin is the grip. mag = the part you swap when you reload.
import * as THREE from 'three';
import { Batch, box, xform } from './world.js';
import { canvas, toTex } from './util.js';
import { cyl, slab, finish, BLUE, DARK, WORN, makeTommy, makeRifle } from './guns.js';
export const V = (x, y, z) => new THREE.Vector3(x, y, z), POLY = 0x25272a, HOLE = 0x050505;
export const trigger = (b, y, z) => b.add('steel', new THREE.TorusGeometry(.024, .003, 6, 18).rotateY(Math.PI / 2).scale(1, .8, 1.2).translate(0, y, z), null, 5, BLUE).add('steel', box(.005, .024, .006, 0, y + .003, z + .006), null, 5, WORN);
export const grip = (b, y, mat = 'black', c = POLY) => b.add(mat, slab([[-.024, y], [.02, y], [.004, -.055], [-.01, -.068], [-.046, -.06]], .034, .007), null, 4, c);
export const bananas = (mats, n, w, d, step, turn, c) => { const b = new Batch(1), g = new THREE.Group(); let y = 0, z = 0, a = 0; for (let i = 0; i < n; i++) { b.add('steel', box(w, step * 1.25, d), xform(0, y - Math.cos(a) * step / 2, z - Math.sin(a) * step / 2, a), 6, c); if (i % 2) b.add('steel', box(w + .003, .004, d * .9), xform(0, y - Math.cos(a) * step / 2, z - Math.sin(a) * step / 2, a), 6, DARK); y -= Math.cos(a) * step; z -= Math.sin(a) * step; a += turn; } b.build(g, mats); return g; };

function makeSmg(mats) {
  const b = new Batch(1), g = new THREE.Group(), y = .075;
  b.add('steel', box(.04, .05, .25, 0, y, -.09), null, 6, BLUE).add('steel', cyl(.019, .019, .27, -.09, y + .026), null, 6, BLUE).add('black', slab([[.215, y - .024], [.345, y - .02], [.35, y + .018], [.215, y + .022]], .044, .008), null, 4, POLY);
  for (let i = 0; i < 5; i++) b.add('black', box(.046, .004, .012, 0, y + .004 - (i % 2) * .012, -.235 - i * .022), null, 0, HOLE);
  b.add('steel', cyl(.0095, .009, .09, -.39, y + .008), null, 6, BLUE).add('steel', cyl(.0125, .0125, .03, -.42, y + .008), null, 6, DARK).add('black', cyl(.006, .006, .003, -.4365, y + .008, 12), null, 0, HOLE);
  b.add('steel', box(.004, .04, .01, 0, y + .038, -.335), null, 6, DARK).add('steel', new THREE.TorusGeometry(.014, .0025, 6, 18).translate(0, y + .054, -.335), null, 6, DARK).add('steel', cyl(.011, .011, .022, .015, y + .052, 12), null, 6, DARK).add('black', cyl(.004, .004, .024, .015, y + .052, 8), null, 0, HOLE);
  for (const q of [-1, 1]) b.add('steel', box(.006, .012, .2, q * .021, y + .006, .13), null, 6, DARK); b.add('black', slab([[-.225, y + .024], [-.245, y + .024], [-.25, y - .085], [-.232, y - .085]], .04, .006), null, 4, POLY);
  b.add('black', box(.002, .015, .055, .0205, y + .014, -.09), null, 0, 0x101010); grip(b, y - .02); trigger(b, y - .04, -.05); b.build(g, mats);
  const mag = bananas(mats, 6, .02, .034, .032, .07, BLUE); mag.position.set(0, y - .02, -.145); g.add(mag); const bolt = new THREE.Group(), bb = new Batch(1); bb.add('steel', box(.026, .009, .011, -.03, y + .028, -.2), null, 6, WORN); bb.build(bolt, mats); g.add(bolt);
  return finish(g, { mag, bolt, muzzle: V(0, y + .008, -.45), fore: V(0, y - .02, -.28), eject: V(.03, y + .02, -.09), sight: V(0, y + .054, .1) });
}
function makeAk(mats) {
  const b = new Batch(1), g = new THREE.Group(), y = .08;
  b.add('steel', box(.036, .056, .27, 0, y - .004, -.085), null, 6, BLUE).add('steel', cyl(.018, .018, .25, -.08, y + .026), null, 6, DARK); for (let i = 0; i < 6; i++) b.add('steel', cyl(.0192, .0192, .005, .02 - i * .034, y + .026), null, 6, BLUE);
  b.add('wood', slab([[.222, y - .028], [.40, y - .02], [.405, y + .006], [.222, y + .008]], .046, .009), null, 3).add('wood', cyl(.017, .0155, .17, -.31, y + .03), null, 4); for (let i = 0; i < 2; i++) for (const q of [-1, 1]) b.add('black', box(.004, .008, .045, q * .0235, y - .008, -.28 - i * .065), null, 0, HOLE);
  b.add('steel', cyl(.0095, .0085, .36, -.52, y + .004), null, 6, BLUE).add('steel', cyl(.0085, .0085, .1, -.44, y + .031), null, 6, BLUE).add('steel', box(.02, .044, .02, 0, y + .018, -.485), null, 6, DARK).add('steel', box(.012, .05, .018, 0, y + .028, -.645), null, 6, DARK); for (const q of [-1, 1]) b.add('steel', box(.003, .026, .012, q * .01, y + .062, -.645), null, 6, DARK); b.add('steel', box(.003, .02, .003, 0, y + .06, -.645), null, 6, WORN);
  b.add('steel', cyl(.012, .013, .045, -.70, y + .004), null, 6, DARK).add('black', cyl(.006, .006, .003, -.7235, y + .004, 12), null, 0, HOLE).add('steel', box(.02, .014, .05, 0, y + .046, -.21), null, 6, DARK).add('steel', box(.018, .008, .012, 0, y + .056, -.19), null, 6, BLUE);
  b.add('wood', slab([[-.05, y + .016], [-.05, y - .03], [-.16, y - .05], [-.31, y - .1], [-.32, y - .0], [-.2, y + .012]], .04, .008), null, 3).add('steel', box(.042, .1, .006, 0, y - .05, .322), null, 5, DARK);
  b.add('black', box(.002, .014, .075, .0185, y + .016, -.09), null, 0, 0x101010).add('steel', box(.004, .008, .08, .021, y - .002, -.02), null, 6, WORN); grip(b, y - .03, 'wood', 0xd8b48a); trigger(b, y - .05, -.052); b.build(g, mats);
  const mag = bananas(mats, 7, .026, .058, .033, .115, 0x54504a); mag.position.set(0, y - .024, -.155); g.add(mag); const bolt = new THREE.Group(), bb = new Batch(1); bb.add('steel', cyl(.005, .005, .03, 0, 0, 10).rotateY(Math.PI / 2).translate(.034, y + .018, -.115), null, 6, WORN); bb.build(bolt, mats); g.add(bolt);
  return finish(g, { mag, bolt, muzzle: V(0, y + .004, -.735), fore: V(0, y - .02, -.31), eject: V(.034, y + .02, -.1), sight: V(0, y + .066, .12) });
}
function makeLmg(mats) {
  const b = new Batch(1), g = new THREE.Group(), y = .085, G = 0x4b5038;
  b.add('steel', box(.056, .075, .34, 0, y, -.1), null, 6, BLUE).add('steel', box(.06, .02, .2, 0, y + .047, -.12), null, 6, DARK).add('steel', box(.02, .05, .012, 0, y + .062, -.275), null, 6, DARK);
  b.add('steel', new THREE.CylinderGeometry(.024, .024, .3, 14, 1, true).rotateX(1.5708).translate(0, y + .012, -.42), null, 6, DARK); for (let i = 0; i < 7; i++) for (const a of [0, 1.05, 2.1, 3.14, 4.19, 5.24]) b.add('black', box(.012, .004, .022), xform(Math.sin(a) * .0238, y + .012 + Math.cos(a) * .0238, -.3 - i * .04, 0, 0, -a), 0, HOLE);
  b.add('steel', cyl(.011, .01, .4, -.55, y + .012), null, 6, BLUE).add('steel', cyl(.0165, .02, .06, -.775, y + .012), null, 6, DARK).add('black', cyl(.009, .009, .003, -.8065, y + .012, 12), null, 0, HOLE).add('steel', box(.004, .035, .01, 0, y + .048, -.56), null, 6, DARK);
  for (const q of [-1, 1]) { b.add('steel', new THREE.CylinderGeometry(.006, .006, .26, 8), xform(q * .05, y - .11, -.56, .12, 0, q * .32), 6, DARK).add('steel', box(.03, .008, .03, q * .092, y - .235, -.545), null, 6, DARK).add('steel', box(.003, .022, .012, q * .011, y + .068, .03), null, 6, DARK); }
  b.add('steel', new THREE.TorusGeometry(.04, .006, 8, 16, Math.PI).rotateY(Math.PI / 2).scale(1, 1, 1.2).translate(0, y + .055, -.17), null, 6, BLUE).add('black', box(.045, .04, .1, 0, y - .05, -.33), null, 0, POLY);
  for (let i = 0; i < 9; i++) b.add('steel', cyl(.0055, .0045, .055, -.14, 0, 8), xform(-.036 - i * .008, y + .02 - i * i * .0016, 0, 0, 0, 0), 4, 0xd8a850);
  b.add('black', slab([[-.07, y + .03], [-.07, y - .03], [-.16, y - .035], [-.34, y - .09], [-.35, y + .02], [-.2, y + .03]], .05, .01), null, 3, G); grip(b, y - .03, 'black', G); trigger(b, y - .055, -.054); b.build(g, mats);
  const mag = new THREE.Group(), mb = new Batch(1); mb.add('steel', box(.11, .12, .13, -.03, -.07, 0), null, 4, 0x6f7550).add('steel', box(.114, .012, .134, -.03, -.018, 0), null, 4, 0x4d523a).add('steel', box(.05, .02, .004, -.03, -.05, .068), null, 4, WORN); mb.build(mag, mats); mag.position.set(0, y - .03, -.14); g.add(mag);
  const bolt = new THREE.Group(), bb = new Batch(1); bb.add('steel', cyl(.006, .006, .035, 0, 0, 10).rotateY(Math.PI / 2).translate(.045, y + .01, -.08), null, 6, WORN); bb.build(bolt, mats); g.add(bolt);
  return finish(g, { mag, bolt, muzzle: V(0, y + .012, -.82), fore: V(0, y - .055, -.33), eject: V(.045, y + .01, -.07), sight: V(0, y + .07, .16) });
}
function makeRocket(mats) {
  const b = new Batch(1), g = new THREE.Group(), y = .125, G = 0x5a6240;
  const tube = (r, len, z) => new THREE.CylinderGeometry(r, r, len, 20, 1, true).rotateX(1.5708).translate(0, y, z); b.add('steel', tube(.044, .95, -.02), null, 4, G).add('black', tube(.04, .95, -.02), null, 0, 0x0b0c09); for (const z of [-.49, -.3, .2]) b.add('steel', cyl(.048, .048, .022, z, y, 20), null, 5, DARK);
  b.add('black', new THREE.CylinderGeometry(.044, .078, .15, 20, 1, true).rotateX(-1.5708).translate(0, y, .52), null, 0, 0x33382a).add('wood', tube(.0475, .2, -.03), null, 3).add('steel', box(.012, .05, .02, 0, y - .06, -.0), null, 6, DARK);
  b.add('steel', box(.012, .07, .012, -.03, y + .065, -.24), null, 6, DARK).add('steel', new THREE.TorusGeometry(.018, .003, 6, 18).translate(-.03, y + .112, -.24), null, 6, DARK).add('steel', box(.012, .06, .012, -.03, y + .065, .02), null, 6, DARK).add('steel', box(.024, .004, .006, -.03, y + .098, .02), null, 6, DARK);
  grip(b, y - .045); trigger(b, y - .065, -.05); b.add('black', slab([[.222, y - .04], [.262, y - .04], [.25, y - .135], [.215, y - .135]], .03, .006), null, 4, POLY); b.build(g, mats);
  const mag = new THREE.Group(), mb = new Batch(1); mb.add('steel', new THREE.CylinderGeometry(.0, .052, .15, 18).rotateX(-1.5708).translate(0, 0, -.175), null, 4, 0x76804e).add('steel', new THREE.CylinderGeometry(.052, .03, .09, 18).rotateX(-1.5708).translate(0, 0, -.055), null, 4, 0x76804e).add('steel', cyl(.053, .053, .012, -.1, 0, 18), null, 4, 0xd0a030).add('steel', cyl(.026, .026, .2, .07, 0, 12), null, 4, DARK); mb.build(mag, mats); mag.position.set(0, y, -.5); g.add(mag);
  return finish(g, { mag, bolt: new THREE.Group(), muzzle: V(0, y, -.72), fore: V(0, y - .09, -.24), eject: V(.05, y, 0), sight: V(-.03, y + .112, .1) });
}
function makeLaser(mats) {
  const b = new Batch(1), g = new THREE.Group(), y = .085, W = 0xb9bec4, GR = 0x35ff66;
  b.add('steel', slab([[-.07, y - .03], [.2, y - .035], [.3, y - .018], [.3, y + .02], [.2, y + .045], [-.02, y + .045], [-.09, y + .015]], .054, .01), null, 4, W).add('black', slab([[-.09, y + .012], [-.08, y - .028], [-.22, y - .07], [-.25, y - .07], [-.25, y + .005], [-.2, y + .012]], .036, .008), null, 4, POLY);
  b.add('steel', cyl(.011, .009, .3, -.44, y + .002, 14), null, 6, DARK); for (let i = 0; i < 5; i++) b.add('glow', new THREE.TorusGeometry(.021 - i * .0015, .0042, 8, 20).translate(0, y + .002, -.33 - i * .045), null, 0, GR).add('steel', cyl(.0165, .0165, .012, -.352 - i * .045, y + .002, 14), null, 6, W);
  b.add('steel', cyl(.017, .012, .035, -.585, y + .002, 14), null, 6, W).add('glow', cyl(.0075, .0075, .004, -.6035, y + .002, 12), null, 0, 0xe0ffe6); for (const q of [-1, 1]) b.add('glow', box(.003, .007, .17, q * .0275, y + .018, -.1), null, 0, GR).add('black', box(.004, .02, .05, q * .027, y - .012, -.23), null, 0, POLY);
  b.add('black', box(.012, .016, .12, 0, y + .055, -.08), null, 0, POLY).add('black', new THREE.CylinderGeometry(.02, .02, .05, 18, 1, true).rotateX(1.5708).translate(0, y + .084, -.08), null, 0, POLY).add('glow', new THREE.SphereGeometry(.0018, 8, 6).translate(0, y + .084, -.08), null, 0, 0xff4030); b.add('black', slab([[.2, y - .034], [.29, y - .02], [.275, y - .05], [.215, y - .055]], .036, .006), null, 4, POLY); grip(b, y - .025); trigger(b, y - .045, -.05); b.build(g, mats);
  const mag = new THREE.Group(), mb = new Batch(1); mb.add('black', box(.034, .075, .06, 0, -.035, 0), null, 0, POLY); for (let i = 0; i < 3; i++) mb.add('glow', box(.036, .009, .045, 0, -.02 - i * .018, 0), null, 0, GR); mb.build(mag, mats); mag.position.set(0, y - .03, -.14); g.add(mag);
  return finish(g, { mag, bolt: new THREE.Group(), muzzle: V(0, y + .002, -.61), fore: V(0, y - .045, -.245), eject: V(.03, y + .03, -.09), sight: V(0, y + .084, .14) });
}
function makeMinigun(mats) { // six barrels that really spin, a motor behind them and a big ammo box
  const b = new Batch(1), g = new THREE.Group(), y = .1;
  b.add('steel', cyl(.058, .058, .16, -.05, y, 24), null, 5, BLUE).add('steel', cyl(.062, .062, .014, -.125, y, 24), null, 5, DARK).add('steel', cyl(.05, .036, .05, .055, y, 20), null, 5, DARK).add('black', cyl(.036, .036, .08, .11, y, 18), null, 0, POLY);
  for (let i = 0; i < 6; i++) b.add('steel', cyl(.006, .006, .012, -.135, y, 8).translate(Math.sin(i * 1.047) * .054, Math.cos(i * 1.047) * .054, 0), null, 5, WORN); for (let i = 0; i < 5; i++) b.add('black', cyl(.0365, .0365, .005, .085 + i * .013, y, 18), null, 0, HOLE);
  for (const q of [-1, 1]) b.add('steel', box(.01, .012, .15, q * .04, y + .06, -.05), null, 6, DARK).add('steel', cyl(.006, .006, .04, -.12, 0, 8).rotateX(1.5708).translate(q * .04, y - .06, -.17), null, 6, DARK);
  b.add('steel', box(.09, .012, .02, 0, y + .06, -.12), null, 6, DARK).add('steel', box(.09, .012, .02, 0, y + .06, .02), null, 6, DARK).add('black', cyl(.014, .014, .12, -.05, y + .102, 14), null, 0, POLY); for (const z of [-.105, .005]) b.add('steel', box(.014, .045, .014, 0, y + .082, z), null, 6, DARK);
  b.add('black', slab([[.21, y - .055], [.235, y - .055], [.225, y - .15], [.2, y - .15]], .03, .006), null, 4, POLY).add('steel', box(.024, .016, .16, 0, y - .06, -.165), null, 6, DARK);
  for (let i = 0; i < 9; i++) b.add('steel', cyl(.0055, .0045, .05, -.05, 0, 8), xform(-.06 - Math.sin(i * .35) * .012, y - .005 - i * .013, 0, 0, 0, 0), 4, 0xd8a850);
  b.add('steel', box(.03, .06, .06, 0, y - .06, -.01), null, 6, BLUE); grip(b, y - .05); trigger(b, y - .075, -.05); b.build(g, mats);
  const spin = new THREE.Group(), s = new Batch(1); s.add('steel', cyl(.012, .012, .5, -.38), null, 6, DARK);
  for (let i = 0; i < 6; i++) { const a = i * 1.0472, x = Math.sin(a) * .031, h = Math.cos(a) * .031; s.add('steel', cyl(.0098, .0092, .52, -.4, h, 12, x), null, 6, BLUE).add('black', cyl(.0055, .0055, .003, -.661, h, 10, x), null, 0, HOLE); }
  for (const z of [-.2, -.42, -.6]) s.add('steel', cyl(.045, .045, .014, z, 0, 24), null, 6, z === -.6 ? WORN : DARK); s.build(spin, mats); spin.position.set(0, y, 0); g.add(spin);
  const mag = new THREE.Group(), mb = new Batch(1); mb.add('steel', box(.1, .11, .15, -.075, -.06, 0), null, 4, 0x5b6240).add('steel', box(.105, .012, .155, -.075, -.008, 0), null, 4, 0x43492f).add('steel', box(.04, .018, .004, -.075, -.04, .078), null, 4, WORN); mb.build(mag, mats); mag.position.set(0, y - .065, -.05); g.add(mag);
  return finish(g, { mag, spin, bolt: new THREE.Group(), muzzle: V(0, y + .031, -.69), fore: V(0, y - .1, -.22), eject: V(.06, y, -.05), sight: V(0, y + .14, .16) });
}
function makeKnife(mats) {
  const b = new Batch(1), g = new THREE.Group(), y = .012;
  b.add('steel', slab([[.045, y - .017], [.045, y + .017], [.2, y + .016], [.275, y - .004], [.23, y - .017]], .007, .003), null, 6, 0xc4c8cc).add('steel', box(.003, .006, .12, 0, y + .006, -.12), null, 6, DARK).add('steel', box(.018, .062, .01, 0, y, -.042), null, 6, DARK);
  b.add('wood', slab([[.037, y - .013], [.037, y + .013], [-.02, y + .017], [-.075, y + .013], [-.08, y - .015], [-.02, y - .012]], .026, .008), null, 5).add('steel', box(.024, .034, .008, 0, y, .082), null, 6, WORN); for (const z of [-.015, .045]) b.add('steel', cyl(.004, .004, .029, 0, 0, 8).rotateY(Math.PI / 2).translate(0, y, z), null, 6, WORN); b.build(g, mats);
  return finish(g, { mag: new THREE.Group(), bolt: new THREE.Group(), muzzle: V(0, y, -.275), fore: V(0, 0, -99), eject: V(0, 0, 0), sight: V(-.12, .16, 0) });
}
export const KEYS = ['tommy', 'smg', 'ak47', 'lmg', 'marksman', 'sniper', 'rocket', 'laser', 'knife', 'minigun'];
export function makeGuns(mats) { return { tommy: makeTommy(mats), smg: makeSmg(mats), ak47: makeAk(mats), lmg: makeLmg(mats), marksman: makeRifle(mats), sniper: makeRifle(mats, true), rocket: makeRocket(mats), laser: makeLaser(mats), knife: makeKnife(mats), minigun: makeMinigun(mats) }; }

// The rack: every weapon hangs on the inside walls of the landing boat, joined into one mesh per material so it stays quick to draw.
export const SPOT = { tommy: [-1, .5, 1.02], smg: [-1, -.8, 1.02], ak47: [-1, .5, .56], lmg: [-1, -.8, .56], marksman: [1, .5, 1.02], sniper: [1, -.8, 1.02], rocket: [1, .5, .56], laser: [1, -.8, .56], knife: [-1, -1.85, .8], minigun: [1, -1.95, .8] };
export function buildRack(guns, mats, names, keys = KEYS, boards = true, places = SPOT) {
  const g = new THREE.Group(), b = new Batch(1), spots = [], joined = {}, I = new THREE.Matrix4(), H = Math.round(512 / 10 * keys.length), c = canvas(512, H), x = c.getContext('2d'), P = [], U = []; x.fillStyle = '#2b2f20'; x.fillRect(0, 0, 512, H); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 40px Saira, Arial, sans-serif';
  keys.forEach((k, i) => { const [s, z, y] = places[k], G = guns[k]; G.position.set(0, 0, 0); G.quaternion.identity(); G.updateMatrixWorld(true); const B = new THREE.Box3(); G.traverse(m => { if (m.isMesh && !m.material.isShaderMaterial) B.expandByObject(m); }); const cz = (B.min.z + B.max.z) / 2, at = new THREE.Matrix4().makeTranslation(s * 1.36, y - .06, z - cz);
    G.traverse(m => { if (!m.isMesh || m.material.isShaderMaterial) return; const n = Object.keys(mats).find(q => mats[q] === m.material); (joined[n] ||= []).push(m.geometry.clone().applyMatrix4(I.multiplyMatrices(at, m.matrixWorld))); });
    const L = Math.min(.8, B.max.z - B.min.z); for (const e of [-.3, .3]) b.add('steel', box(.17, .02, .025, s * 1.405, y - .075 + (k === 'knife' ? .04 : 0), z + e * L), null, 4, DARK).add('steel', box(.012, .06, .025, s * 1.325, y - .055 + (k === 'knife' ? .04 : 0), z + e * L), null, 4, DARK);
    spots.push({ k, p: V(s * 1.36, y, z), len: B.max.z - B.min.z }); const N = keys.length, r = i / N, r1 = (i + 1) / N, X = s * 1.31, w = .27, h = .042, Y = y - .135; x.fillStyle = i % 2 ? '#2b2f20' : '#30341f'; x.fillRect(0, i * H / N, 512, H / N + 1); x.fillStyle = '#f2ead6'; x.fillText(names[k], 256, (i + .5) * H / N, 490);
    const a = [X, Y - h, z + s * w], d = [X, Y - h, z - s * w], u = [X, Y + h, z + s * w], v = [X, Y + h, z - s * w], f = s > 0 ? [[d, 0, 0], [a, 1, 0], [u, 1, 1], [d, 0, 0], [u, 1, 1], [v, 0, 1]] : [[d, 0, 0], [a, 1, 0], [u, 1, 1], [d, 0, 0], [u, 1, 1], [v, 0, 1]]; for (const [q, m, n] of f) { P.push(...q); U.push(m, 1 - (n ? r : r1)); } });
  if (boards) for (const s of [-1, 1]) for (const y of [.5, .96]) b.add('wood', box(.03, .14, 2.9, s * 1.455, y - .04, -.15), null, 1.2, 0xa39782); if (boards) for (const s of [-1, 1]) b.add('wood', box(.03, .14, s > 0 ? .9 : .7, s * 1.455, .78, s > 0 ? -1.95 : -1.85), null, 1.2, 0xa39782); b.m = Object.fromEntries(Object.entries(b.m)); for (const n in joined) for (const q of joined[n]) (b.m[n] ||= []).push(q); b.build(g, mats);
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.add(new THREE.Mesh(G, new THREE.MeshBasicMaterial({ map: toTex(c, true, false), side: THREE.DoubleSide, toneMapped: false }))); g.traverse(m => { m.castShadow = false; }); g.userData.spots = spots; return g;
}
